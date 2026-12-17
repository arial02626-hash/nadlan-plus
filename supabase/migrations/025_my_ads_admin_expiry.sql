-- חבילה 6 (17.12.2026): "המודעות שלי", לוח מנהל (admin.html), מחיקה אוטומטית אחרי 30 יום.
-- לא מוחק שום נתון קיים בהרצה עצמה. המחיקה האוטומטית מתחילה רק בהרצה הלילית הראשונה,
-- ורק מודעות נכס/רכב שנוצרו לפני יותר מ-30 יום (פרויקטים של יזמים לא נמחקים).

-- ===== 1. תור קבצים למחיקה מהאחסון =====
-- מחיקה ישירה מטבלאות האחסון חסומה ב-Supabase (צריך את Storage API), לכן מסד הנתונים
-- רושם כאן את הקבצים, ופונקציית השרת storage-gc מוחקת אותם בלילה.
create table if not exists public.storage_trash (
  id bigserial primary key,
  bucket text not null,
  path text not null,
  queued_at timestamptz not null default now()
);
alter table public.storage_trash enable row level security;   -- בלי חוקי גישה: רק השרת
revoke all on public.storage_trash from anon, authenticated;

create or replace function public.queue_files(p_urls text[])
returns void language plpgsql security definer set search_path = '' as $$
declare u text; m text[];
begin
  foreach u in array coalesce(p_urls, '{}') loop
    m := regexp_match(u, '/storage/v1/object/public/(listing-photos|listing-videos)/([^?#]+)');
    continue when m is null;
    insert into public.storage_trash (bucket, path) values (m[1], m[2]);
    if m[2] ~ '_h\.(webp|jpg)$' then   -- חבילה 4: גם הגדלים הקטנים
      insert into public.storage_trash (bucket, path)
      select m[1], regexp_replace(m[2], '_h\.(webp|jpg)$', v)
      from unnest(array['_h-800.webp', '_h-400.webp', '_h-800.jpg', '_h-400.jpg']) v;
    end if;
  end loop;
end $$;
revoke execute on function public.queue_files(text[]) from public, anon, authenticated;

-- כשמודעה נמחקת (בידי המפרסם, המנהל או ההרצה הלילית): הקבצים לתור, הנתונים וההצעות נמחקים
create or replace function public.after_item_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
declare k text := case when tg_table_name = 'car_listings' then 'car' else 'home' end;
begin
  if tg_table_name = 'listings' then
    perform public.queue_files(coalesce(old.photos, '{}') || array[old.video, old.plan]);
  else
    perform public.queue_files(coalesce(old.photos, '{}') || array[old.video]);
  end if;
  delete from public.listing_stats where kind = k and item_id = old.id;
  delete from public.offers where kind = k and item_id = old.id;
  return old;
end $$;
revoke execute on function public.after_item_delete() from public, anon, authenticated;
drop trigger if exists listings_after_delete on public.listings;
create trigger listings_after_delete after delete on public.listings for each row execute function public.after_item_delete();
drop trigger if exists car_listings_after_delete on public.car_listings;
create trigger car_listings_after_delete after delete on public.car_listings for each row execute function public.after_item_delete();

-- ===== 2. מחיקה אוטומטית אחרי 30 יום =====
create or replace function public.expire_old_listings()
returns json language plpgsql security definer set search_path = '' as $$
declare n1 int; n2 int;
begin
  delete from public.listings where created_at < now() - interval '30 days'; get diagnostics n1 = row_count;
  delete from public.car_listings where created_at < now() - interval '30 days'; get diagnostics n2 = row_count;
  return json_build_object('homes', n1, 'cars', n2);
end $$;
revoke execute on function public.expire_old_listings() from public, anon, authenticated;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('nexil-expire') where exists (select 1 from cron.job where jobname = 'nexil-expire');
select cron.schedule('nexil-expire', '0 1 * * *', $job$
  select public.expire_old_listings();
  select net.http_post(url := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/functions/v1/storage-gc',
                       headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb);
$job$);   -- כל לילה 01:00 UTC (03:00 בחורף בישראל)

-- ===== 3. "המודעות שלי": צפיות ופניות לכל מודעה, גרף 30 יום =====
create or replace function public.my_items_summary()
returns table (kind text, item_id bigint, views bigint, leads bigint)
language sql stable security definer set search_path = '' as $$
  select s.kind, s.item_id,
         coalesce(sum(s.n) filter (where s.ev = 'view'), 0)::bigint,
         coalesce(sum(s.n) filter (where s.ev in ('phone', 'msg')), 0)::bigint
  from public.listing_stats s
  where (s.kind = 'home' and s.item_id in (select id from public.listings where owner_id = (select auth.uid())))
     or (s.kind = 'car' and s.item_id in (select id from public.car_listings where owner_id = (select auth.uid())))
  group by s.kind, s.item_id
$$;
revoke execute on function public.my_items_summary() from public, anon;
grant execute on function public.my_items_summary() to authenticated;

create or replace function public.my_listing_stats(p_kind text, p_id bigint)
returns json language plpgsql stable security definer set search_path = 'public' as $function$
declare v_owner uuid;
begin
  if p_kind = 'car' then select owner_id into v_owner from public.car_listings where id = p_id; else select owner_id into v_owner from public.listings where id = p_id; end if;
  if v_owner is distinct from auth.uid() and not public.is_admin() then raise exception 'not allowed'; end if;
  return json_build_object(
    'totals', (select coalesce(json_object_agg(ev, s), '{}'::json) from (select ev, sum(n) s from public.listing_stats where kind = p_kind and item_id = p_id group by ev) x),
    'days', (select coalesce(json_object_agg(day, s), '{}'::json) from (select day, sum(n) s from public.listing_stats where kind = p_kind and item_id = p_id and ev = 'view' and day > current_date - 30 group by day) x),
    'hours', (select coalesce(json_object_agg(hour, s), '{}'::json) from (select hour, sum(n) s from public.listing_stats where kind = p_kind and item_id = p_id and ev = 'view' and day > current_date - 30 group by hour) x));
end $function$;

-- ===== 4. חסימת משתמש =====
alter table public.profiles add column if not exists blocked_at timestamptz;

create or replace function public.guard_profile()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if auth.uid() is not null and not public.is_admin() and coalesce(current_setting('app.billing', true), '') <> 'on' then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    new.premium_until := old.premium_until;
    new.bump_credits := old.bump_credits;
    new.blocked_at := old.blocked_at;   -- משתמש לא מבטל לעצמו חסימה
  end if;
  return new;
end $function$;

create or replace function public.deny_blocked()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and exists (select 1 from public.profiles where id = (select auth.uid()) and blocked_at is not null) then
    raise exception 'blocked' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.deny_blocked() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['listings', 'car_listings', 'projects', 'messages', 'offers', 'conversations'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_deny_blocked', t);
    execute format('create trigger %I before insert %s on public.%I for each row execute function public.deny_blocked()',
      t || '_deny_blocked', case when t in ('listings', 'car_listings', 'projects') then 'or update' else '' end, t);
  end loop;
end $$;

-- חסימה מורידה את המודעות של המשתמש (status = removed, לא מחיקה); ביטול חסימה לא מחזיר אותן
create or replace function public.admin_set_block(p_user uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.profiles where id = p_user and role = 'admin') then raise exception 'cannot block admin'; end if;
  update public.profiles set blocked_at = case when p_on then now() end where id = p_user;
  if p_on then
    update public.listings set status = 'removed' where owner_id = p_user and status in ('approved', 'pending');
    update public.car_listings set status = 'removed' where owner_id = p_user and status in ('approved', 'pending');
    update public.projects set status = 'removed' where owner_id = p_user and status in ('approved', 'pending');
  end if;
end $$;
revoke execute on function public.admin_set_block(uuid, boolean) from public, anon;
grant execute on function public.admin_set_block(uuid, boolean) to authenticated;

-- ===== 5. מספרים ללוח המנהל =====
create or replace function public.admin_dashboard()
returns json language plpgsql stable security definer set search_path = '' as $$
declare t date := (now() at time zone 'Asia/Jerusalem')::date;
        tz timestamptz := t::timestamp at time zone 'Asia/Jerusalem';
        wz timestamptz := (t - 6)::timestamp at time zone 'Asia/Jerusalem';
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return json_build_object(
    'listings', json_build_object(
      'today', (select count(*) from public.listings where created_at >= tz) + (select count(*) from public.car_listings where created_at >= tz),
      'week', (select count(*) from public.listings where created_at >= wz) + (select count(*) from public.car_listings where created_at >= wz),
      'active', (select count(*) from public.listings where status = 'approved') + (select count(*) from public.car_listings where status = 'approved')),
    'users', json_build_object(
      'today', (select count(*) from public.profiles where created_at >= tz),
      'week', (select count(*) from public.profiles where created_at >= wz),
      'total', (select count(*) from public.profiles)),
    'views', json_build_object(
      'today', (select coalesce(sum(n), 0) from public.listing_stats where ev = 'view' and day >= t),
      'week', (select coalesce(sum(n), 0) from public.listing_stats where ev = 'view' and day >= t - 6)),
    'leads', json_build_object(
      'today', (select coalesce(sum(n), 0) from public.listing_stats where ev in ('phone', 'msg') and day >= t) + (select count(*) from public.leads where created_at >= tz),
      'week', (select coalesce(sum(n), 0) from public.listing_stats where ev in ('phone', 'msg') and day >= t - 6) + (select count(*) from public.leads where created_at >= wz)),
    'queue', json_build_object(
      'homes', (select count(*) from public.listings where status = 'pending'),
      'cars', (select count(*) from public.car_listings where status = 'pending'),
      'projects', (select count(*) from public.projects where status = 'pending'),
      'ads', (select count(*) from public.ads where not approved)),
    'reports', (select count(*) from public.chat_reports where status = 'open'),
    'blocked', (select count(*) from public.profiles where blocked_at is not null),
    'db_bytes', pg_database_size(current_database()),
    'storage_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'trash', (select count(*) from public.storage_trash),
    'last_cleanup', (select max(end_time) from cron.job_run_details d join cron.job j on j.jobid = d.jobid where j.jobname = 'nexil-expire' and d.status = 'succeeded'));
end $$;
revoke execute on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;
