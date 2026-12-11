-- 020: הקפצת מודעות + סטטיסטיקות למוכר (אריאל, 11.12.2026)
-- כללים: חינם — הקפצה ידנית כל 4 שעות ב-30 הימים הראשונים מההרשמה. אחר כך: מנוי (premium_until) — ידנית כל 4 שעות
-- או אוטומטית כל 4 שעות; או חבילת הקפצות (bump_credits, כל הקפצה מורידה 1). חבילה ומנוי ניתנים בינתיים בידי המנהל.
alter table public.listings add column if not exists bumped_at timestamptz, add column if not exists auto_bump_until timestamptz;
alter table public.car_listings add column if not exists bumped_at timestamptz, add column if not exists auto_bump_until timestamptz;
alter table public.profiles add column if not exists bump_credits int not null default 0 check (bump_credits >= 0);

create or replace function public.guard_listing() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('app.bump', true), '') = 'on' then return new; end if;  -- הקפצה מתוך bump_listing / set_auto_bump בלבד
  new.updated_at := now();
  if auth.uid() is null or public.is_admin() then
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then new.approved_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending'; new.approved_at := null; new.reject_reason := null;
    new.bumped_at := null; new.auto_bump_until := null;
  else
    new.bumped_at := old.bumped_at; new.auto_bump_until := old.auto_bump_until;
    if new.status <> 'removed' then
      new.status := 'pending'; new.approved_at := null; new.reject_reason := null; new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end $$;

create or replace function public.guard_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() and coalesce(current_setting('app.billing', true), '') <> 'on' then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    new.premium_until := old.premium_until;
    new.bump_credits := old.bump_credits;
  end if;
  return new;
end $$;

-- מצב ההקפצות של המשתמש המחובר
create or replace function public.bump_status() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('free_until', p.created_at + interval '30 days', 'premium', p.premium_until is not null and p.premium_until >= current_date,
    'premium_until', p.premium_until, 'credits', p.bump_credits)
  from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.bump_listing(p_kind text, p_id bigint) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_owner uuid; v_status text; v_last timestamptz; pr record; how text;
begin
  if uid is null then raise exception 'not allowed'; end if;
  if p_kind = 'car' then select owner_id, status, coalesce(bumped_at, approved_at, updated_at) into v_owner, v_status, v_last from public.car_listings where id = p_id;
  elsif p_kind = 'home' then select owner_id, status, coalesce(bumped_at, approved_at, updated_at) into v_owner, v_status, v_last from public.listings where id = p_id;
  else raise exception 'not allowed'; end if;
  if v_owner is distinct from uid or v_status <> 'approved' then raise exception 'not allowed'; end if;
  if v_last > now() - interval '4 hours' then raise exception 'too_soon'; end if;
  select created_at, premium_until, bump_credits into pr from public.profiles where id = uid;
  if pr.premium_until is not null and pr.premium_until >= current_date then how := 'premium';
  elsif pr.created_at > now() - interval '30 days' then how := 'free';
  elsif pr.bump_credits > 0 then
    perform set_config('app.billing', 'on', true);
    update public.profiles set bump_credits = bump_credits - 1 where id = uid;
    perform set_config('app.billing', 'off', true);
    how := 'credit';
  else raise exception 'no_bumps'; end if;
  perform set_config('app.bump', 'on', true);
  if p_kind = 'car' then update public.car_listings set bumped_at = now() where id = p_id; else update public.listings set bumped_at = now() where id = p_id; end if;
  perform set_config('app.bump', 'off', true);
  return json_build_object('how', how, 'credits', (select bump_credits from public.profiles where id = uid));
end $$;

-- הקפצה אוטומטית כל 4 שעות: רק במנוי, עד סוף המנוי (המיון באתר מחשב את ההקפצה האחרונה לפי auto_bump_until)
create or replace function public.set_auto_bump(p_kind text, p_id bigint, p_on boolean) returns timestamptz language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_owner uuid; v_status text; v_until date; v_res timestamptz;
begin
  if uid is null then raise exception 'not allowed'; end if;
  if p_kind = 'car' then select owner_id, status into v_owner, v_status from public.car_listings where id = p_id;
  elsif p_kind = 'home' then select owner_id, status into v_owner, v_status from public.listings where id = p_id;
  else raise exception 'not allowed'; end if;
  if v_owner is distinct from uid or v_status <> 'approved' then raise exception 'not allowed'; end if;
  select premium_until into v_until from public.profiles where id = uid;
  if p_on and (v_until is null or v_until < current_date) then raise exception 'premium_only'; end if;
  v_res := case when p_on then (v_until + 1)::timestamptz else null end;
  perform set_config('app.bump', 'on', true);
  if p_kind = 'car' then update public.car_listings set auto_bump_until = v_res where id = p_id; else update public.listings set auto_bump_until = v_res where id = p_id; end if;
  perform set_config('app.bump', 'off', true);
  return v_res;
end $$;

-- התצוגות הציבוריות: מוסיפים את זמן ההקפצה בסוף (create or replace מאפשר רק הוספה בסוף)
create or replace view public.public_listings as
 SELECT l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags, l.description, l.photos, l.approved_at, l.updated_at,
    ((p.premium_until IS NOT NULL) AND (p.premium_until >= CURRENT_DATE)) AS premium, p.role AS owner_role,
    CASE WHEN (p.role = ANY (ARRAY['broker'::user_role, 'developer'::user_role])) THEN p.company ELSE NULL::text END AS company,
    CASE WHEN (p.role = 'broker'::user_role) THEN p.license_no ELSE NULL::text END AS broker_license,
    l.video, l.plan, l.lat, l.lng, l.loc_exact, l.bumped_at, l.auto_bump_until
   FROM (listings l JOIN profiles p ON ((p.id = l.owner_id))) WHERE (l.status = 'approved'::text);
create or replace view public.public_car_listings as
 SELECT c.id, c.make, c.model, c.year, c.hand, c.km, c.price, c.city, c.body, c.fuel, c.gear, c.plate, c.description, c.photos, c.video, c.approved_at, c.updated_at,
    ((p.premium_until IS NOT NULL) AND (p.premium_until >= CURRENT_DATE)) AS premium, p.role AS owner_role,
    CASE WHEN ((p.role)::text = ANY (ARRAY['dealer'::text, 'broker'::text, 'developer'::text])) THEN p.company ELSE NULL::text END AS company,
    c.lat, c.lng, c.loc_exact, c.bumped_at, c.auto_bump_until
   FROM (car_listings c JOIN profiles p ON ((p.id = c.owner_id))) WHERE (c.status = 'approved'::text);

-- סטטיסטיקות: ספירות מצטברות לפי שעה בלבד, בלי פרטים מזהים של הגולש
create table if not exists public.listing_stats (
  kind text not null check (kind in ('home', 'car')), item_id bigint not null, day date not null, hour smallint not null check (hour between 0 and 23),
  ev text not null check (ev in ('view', 'phone', 'msg', 'share')), n int not null default 0,
  primary key (kind, item_id, day, hour, ev));
alter table public.listing_stats enable row level security;  -- בלי מדיניות: רק דרך הפונקציות

create or replace function public.log_listing_event(p_kind text, p_id bigint, p_ev text) returns void language plpgsql security definer set search_path = public as $$
declare t timestamp := now() at time zone 'Asia/Jerusalem';
begin
  if p_ev not in ('view', 'phone', 'msg', 'share') then return; end if;
  if p_kind = 'home' then if not exists (select 1 from public.listings where id = p_id and status = 'approved') then return; end if;
  elsif p_kind = 'car' then if not exists (select 1 from public.car_listings where id = p_id and status = 'approved') then return; end if;
  else return; end if;
  insert into public.listing_stats (kind, item_id, day, hour, ev, n) values (p_kind, p_id, t::date, extract(hour from t)::smallint, p_ev, 1)
  on conflict (kind, item_id, day, hour, ev) do update set n = public.listing_stats.n + 1;
end $$;

create or replace function public.my_listing_stats(p_kind text, p_id bigint) returns json language plpgsql stable security definer set search_path = public as $$
declare v_owner uuid;
begin
  if p_kind = 'car' then select owner_id into v_owner from public.car_listings where id = p_id; else select owner_id into v_owner from public.listings where id = p_id; end if;
  if v_owner is distinct from auth.uid() and not public.is_admin() then raise exception 'not allowed'; end if;
  return json_build_object(
    'totals', (select coalesce(json_object_agg(ev, s), '{}'::json) from (select ev, sum(n) s from public.listing_stats where kind = p_kind and item_id = p_id group by ev) x),
    'days', (select coalesce(json_object_agg(day, s), '{}'::json) from (select day, sum(n) s from public.listing_stats where kind = p_kind and item_id = p_id and ev = 'view' and day > current_date - 14 group by day) x),
    'hours', (select coalesce(json_object_agg(hour, s), '{}'::json) from (select hour, sum(n) s from public.listing_stats where kind = p_kind and item_id = p_id and ev = 'view' and day > current_date - 30 group by hour) x));
end $$;

revoke all on function public.bump_status(), public.bump_listing(text, bigint), public.set_auto_bump(text, bigint, boolean), public.my_listing_stats(text, bigint) from public, anon;
grant execute on function public.bump_status(), public.bump_listing(text, bigint), public.set_auto_bump(text, bigint, boolean), public.my_listing_stats(text, bigint) to authenticated;
grant execute on function public.log_listing_event(text, bigint, text) to anon, authenticated;

-- (021 על השרת) הצפיות של בעל המודעה לא נספרות
create or replace function public.log_listing_event(p_kind text, p_id bigint, p_ev text) returns void language plpgsql security definer set search_path = public as $$
declare t timestamp := now() at time zone 'Asia/Jerusalem'; v_owner uuid;
begin
  if p_ev not in ('view', 'phone', 'msg', 'share') then return; end if;
  if p_kind = 'home' then select owner_id into v_owner from public.listings where id = p_id and status = 'approved';
  elsif p_kind = 'car' then select owner_id into v_owner from public.car_listings where id = p_id and status = 'approved';
  else return; end if;
  if v_owner is null or v_owner = auth.uid() then return; end if;
  insert into public.listing_stats (kind, item_id, day, hour, ev, n) values (p_kind, p_id, t::date, extract(hour from t)::smallint, p_ev, 1)
  on conflict (kind, item_id, day, hour, ev) do update set n = public.listing_stats.n + 1;
end $$;
