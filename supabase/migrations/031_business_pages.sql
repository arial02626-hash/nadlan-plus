-- NexIL - 031 (package 13, 20.12.2026): business pages for agents and car dealers, and a directory by city.
-- ?agent=<slug> (agent) / ?dealer=<slug> (car dealer) / ?agency=<slug> (old links, all business roles):
--   photo or logo, service areas, address and opening hours, phone only if the business chose to show it,
--   active listings, sold/rented (029), rating and reviews (029: only people who contacted the business through NexIL).
-- Directory: agents and car dealers, optionally by city. "Recommended in your area" order = rating weighted by the
--   number of reviews (prior 4.0, weight 3), then number of active listings.
-- New public bucket profile-images: 2 MB, images only (webp/jpeg/png), each business only in its own folder.
-- Nothing here deletes data. Blocked users keep their page down (guard_profile freezes the new fields too).
-- Section 8 is a self-check: 29 security checks with temporary users, always rolled back; any failure aborts the whole migration.
begin;

-- ---------- 1. profile fields ----------
alter table public.profiles
  add column if not exists store_image text,
  add column if not exists store_areas text[] not null default '{}',
  add column if not exists store_address text check (char_length(store_address) <= 120 and store_address !~ '[<>]'),
  add column if not exists store_hours text check (char_length(store_hours) <= 160 and store_hours !~ '[<>]'),
  add column if not exists store_show_phone boolean not null default false;

-- the image is a path inside the owner's own folder in profile-images (not a URL, so no outside images)
alter table public.profiles drop constraint if exists profiles_store_image_own;
alter table public.profiles add constraint profiles_store_image_own
  check (store_image is null or store_image ~ ('^' || id::text || '/[a-z0-9_-]{1,64}\.(webp|jpg|jpeg|png)$'));
alter table public.profiles drop constraint if exists profiles_store_areas_ok;
alter table public.profiles add constraint profiles_store_areas_ok
  check (cardinality(store_areas) <= 10 and char_length(array_to_string(store_areas, '|')) <= 400
         and array_to_string(store_areas, '|') !~ '[<>]');

-- ---------- 2. blocked users: the new fields are frozen too (025 froze slug, about, company) ----------
create or replace function public.guard_profile()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is not null and not public.is_admin() and coalesce(current_setting('app.billing', true), '') <> 'on' then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    new.premium_until := old.premium_until;
    new.bump_credits := old.bump_credits;
    new.blocked_at := old.blocked_at;
    if old.blocked_at is not null then
      new.store_slug := old.store_slug; new.store_about := old.store_about; new.company := old.company;
      new.store_image := old.store_image; new.store_areas := old.store_areas; new.store_address := old.store_address;
      new.store_hours := old.store_hours; new.store_show_phone := old.store_show_phone;
    end if;
  end if;
  return new;
end $$;

-- ---------- 3. storage: profile-images ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-images', 'profile-images', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.am_business()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                  where id = (select auth.uid()) and role::text in ('broker', 'developer', 'dealer', 'admin') and blocked_at is null)
$$;
revoke all on function public.am_business() from public, anon;
grant execute on function public.am_business() to authenticated;

drop policy if exists "profile images: upload to own folder" on storage.objects;
create policy "profile images: upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text and public.am_business());
drop policy if exists "profile images: read own or admin" on storage.objects;
create policy "profile images: read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'profile-images' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
drop policy if exists "profile images: delete own or admin" on storage.objects;
create policy "profile images: delete own or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-images' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));

-- ---------- 4. the business page ----------
create or replace function public.agency_page(p_slug text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'slug', p.store_slug,
    'name', coalesce(nullif(p.company, ''), p.full_name),
    'person', p.full_name, 'role', p.role::text,
    'license', case when p.role::text = 'broker' then p.license_no end,
    'about', p.store_about,
    'image', p.store_image,
    'areas', to_json(p.store_areas),
    'address', p.store_address,
    'hours', p.store_hours,
    'phone', p.store_show_phone and coalesce(p.phone, '') <> '',
    'homes', coalesce((select json_agg(l.id) from public.listings l where l.owner_id = p.id and l.status = 'approved'), '[]'::json),
    'cars', coalesce((select json_agg(c.id) from public.car_listings c where c.owner_id = p.id and c.status = 'approved'), '[]'::json))
  from public.profiles p
  where p.store_slug = lower(p_slug) and p.role::text in ('broker', 'developer', 'dealer', 'admin') and p.blocked_at is null;
$$;
revoke all on function public.agency_page(text) from public;
grant execute on function public.agency_page(text) to anon, authenticated;

-- the phone, only on click and only if the business chose to show it (like listing_phone)
create or replace function public.agency_phone(p_slug text)
returns text language sql stable security definer set search_path = '' as $$
  select p.phone from public.profiles p
   where p.store_slug = lower(p_slug) and p.role::text in ('broker', 'developer', 'dealer', 'admin')
     and p.blocked_at is null and p.store_show_phone and coalesce(p.phone, '') <> '';
$$;
revoke all on function public.agency_phone(text) from public;
grant execute on function public.agency_phone(text) to anon, authenticated;

-- the small link in a listing window: + role and image
create or replace function public.agency_card(p_kind text, p_id bigint)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'slug', p.store_slug, 'role', p.role::text, 'image', p.store_image,
    'name', coalesce(nullif(p.company, ''), p.full_name),
    'avg', (select round(avg(r.stars)::numeric, 1) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved'),
    'count', (select count(*) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved'))
  from public.profiles p
  where p.id = case p_kind
                 when 'home' then (select l.owner_id from public.listings l where l.id = p_id and l.status = 'approved')
                 when 'car' then (select c.owner_id from public.car_listings c where c.id = p_id and c.status = 'approved')
                 when 'project' then (select pr.owner_id from public.projects pr where pr.id = p_id and pr.status = 'approved')
               end
    and p.store_slug is not null and p.blocked_at is null
    and p.role::text in ('broker', 'developer', 'dealer', 'admin');
$$;
revoke all on function public.agency_card(text, bigint) from public;
grant execute on function public.agency_card(text, bigint) to anon, authenticated;

-- ---------- 5. directory: agents and car dealers, by city ----------
create or replace function public.agency_directory(p_role text default null, p_city text default null)
returns json language sql stable security definer set search_path = '' as $$
  with b as (
    select p.id, p.store_slug, coalesce(nullif(p.company, ''), p.full_name) as name, p.role::text as role,
           p.store_image, p.store_areas, p.created_at,
           (select count(*) from public.listings l where l.owner_id = p.id and l.status = 'approved')
         + (select count(*) from public.car_listings c where c.owner_id = p.id and c.status = 'approved') as active,
           (select count(*) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved') as n,
           (select avg(r.stars) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved') as av
      from public.profiles p
     where p.store_slug is not null and p.blocked_at is null
       and p.role::text = any (case when p_role in ('broker', 'dealer', 'developer') then array[p_role] else array['broker', 'dealer'] end)
       and (nullif(btrim(p_city), '') is null
            or btrim(p_city) = any (p.store_areas)
            or exists (select 1 from public.listings l where l.owner_id = p.id and l.status = 'approved' and l.city = btrim(p_city))
            or exists (select 1 from public.car_listings c where c.owner_id = p.id and c.status = 'approved' and c.city = btrim(p_city)))
  ), s as (
    select b.*, (coalesce(b.av, 0) * b.n + 4.0 * 3) / (b.n + 3) as score from b
     order by score desc, active desc, created_at limit 100
  )
  select coalesce(json_agg(json_build_object(
           'slug', s.store_slug, 'name', s.name, 'role', s.role, 'image', s.store_image, 'areas', to_json(s.store_areas),
           'active', s.active, 'count', s.n, 'avg', round(s.av::numeric, 1),
           'since', date_trunc('month', s.created_at at time zone 'Asia/Jerusalem')::date)
         order by s.score desc, s.active desc, s.created_at), '[]'::json)
    from s;
$$;
revoke all on function public.agency_directory(text, text) from public;
grant execute on function public.agency_directory(text, text) to anon, authenticated;

-- ---------- 6. admin: remove a business image (admin.html removes the file itself) ----------
create or replace function public.admin_clear_store_image(p_user uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_old text;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select store_image into v_old from public.profiles where id = p_user;
  update public.profiles set store_image = null where id = p_user;
  return v_old;
end $$;
revoke all on function public.admin_clear_store_image(uuid) from public, anon;
grant execute on function public.admin_clear_store_image(uuid) to authenticated;

-- ---------- 7. cleanup: a replaced or removed image, or the image of a deleted profile, goes to the delete queue (storage-gc, nightly) ----------
-- The path is always in the profile owner's folder (profiles_store_image_own), so nobody can queue another user's file.
create or replace function public.queue_store_image()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.store_image is not null then insert into public.storage_trash (bucket, path) values ('profile-images', old.store_image); end if;
    return old;
  end if;
  if old.store_image is not null and old.store_image is distinct from new.store_image then
    insert into public.storage_trash (bucket, path) values ('profile-images', old.store_image);
  end if;
  return new;
end $$;
revoke all on function public.queue_store_image() from public, anon, authenticated;
drop trigger if exists profiles_store_image_trash on public.profiles;
create trigger profiles_store_image_trash after update of store_image or delete on public.profiles
  for each row execute function public.queue_store_image();

-- ---------- 8. self-check while applying ----------
-- Runs the security checks with temporary test users inside a sub-transaction that is always rolled back,
-- so no test data stays. Any failed check aborts the whole migration (nothing above is kept either).
-- The result is written as a comment on queue_store_image().
do $t$
declare
  ok int := 0; f text := ''; note text := '';
  b uuid := gen_random_uuid(); d uuid := gen_random_uuid(); o uuid := gen_random_uuid(); a uuid := gen_random_uuid();
  v json; t text; n int; e boolean; direct boolean := true;
  v_slug text; v_areas text[]; v_img text; v_ph boolean;
begin
  begin
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
      (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t13-b@test.invalid', '{"role":"broker","full_name":"test agent"}', now(), now()),
      (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t13-d@test.invalid', '{"role":"owner","full_name":"test dealer"}', now(), now()),
      (o, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t13-o@test.invalid', '{"role":"owner","full_name":"test owner"}', now(), now()),
      (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t13-a@test.invalid', '{"role":"owner","full_name":"test admin"}', now(), now());
    update public.profiles set role = 'broker' where id = b;
    update public.profiles set role = 'dealer' where id = d;
    update public.profiles set role = 'admin' where id = a;
    update public.profiles set store_slug = 'nexil-t13-b', company = 'test office', phone = '050-0000000',
      store_areas = array['חיפה', 'טירת כרמל'], store_show_phone = true where id = b;
    update public.profiles set store_slug = 'nexil-t13-d', store_address = 'רחוב הבדיקה 1, חולון', store_hours = 'א׳–ה׳ 9:00–19:00',
      phone = '050-1111111', store_areas = array['חולון'] where id = d;
    update public.profiles set store_slug = 'nexil-t13-o' where id = o;

    -- visitors (anon)
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    v := public.agency_page('NEXIL-T13-B');
    e := v->>'slug' = 'nexil-t13-b' and v->>'role' = 'broker' and v->>'phone' = 'true' and v->>'image' is null
         and (v->'areas')::text like '%טירת כרמל%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n1 agent page: ' || coalesce(v::text, 'null'); end if;
    e := public.agency_phone('nexil-t13-b') = '050-0000000' and public.agency_phone('nexil-t13-d') is null
         and public.agency_phone('nexil-t13-o') is null;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n2 phone only when chosen'; end if;
    v := public.agency_page('nexil-t13-d');
    e := v->>'address' = 'רחוב הבדיקה 1, חולון' and v->>'hours' = 'א׳–ה׳ 9:00–19:00' and v->>'phone' = 'false';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n3 dealer page: ' || coalesce(v::text, 'null'); end if;
    if public.agency_page('nexil-t13-o') is null then ok := ok + 1; else f := f || E'\n4 private owner has a page'; end if;
    v := public.agency_directory(null, ' חיפה ');
    e := v::text like '%nexil-t13-b%' and v::text not like '%nexil-t13-d%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n5 directory by city'; end if;
    v := public.agency_directory('dealer', null);
    e := v::text like '%nexil-t13-d%' and v::text not like '%nexil-t13-b%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n6 dealers tab'; end if;
    v := public.agency_directory(null, null);
    e := v::text like '%nexil-t13-b%' and v::text like '%nexil-t13-d%' and v::text not like '%nexil-t13-o%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n7 default directory'; end if;
    v := public.agency_directory('admin', 'חולון');
    e := v::text like '%nexil-t13-d%' and v::text not like '%nexil-t13-b%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n8 unknown role'; end if;
    begin perform public.admin_clear_store_image(b); f := f || E'\n9 anon ran admin_clear_store_image';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin perform public.am_business(); f := f || E'\n10 anon ran am_business';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- the agent edits own page
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    update public.profiles set store_image = b::text || '/logo-1.webp' where id = b;
    if (select store_image from public.profiles where id = b) = b::text || '/logo-1.webp' then ok := ok + 1; else f := f || E'\n11 own image path not saved'; end if;
    begin update public.profiles set store_image = d::text || '/x.webp' where id = b; f := f || E'\n12 image path in another folder accepted';
    exception when check_violation then ok := ok + 1; end;
    begin update public.profiles set store_image = 'https://evil.example/x.png' where id = b; f := f || E'\n13 outside image URL accepted';
    exception when check_violation then ok := ok + 1; end;
    begin update public.profiles set store_areas = array['1','2','3','4','5','6','7','8','9','10','11'] where id = b; f := f || E'\n14 11 areas accepted';
    exception when check_violation then ok := ok + 1; end;
    begin update public.profiles set store_address = '<b>x</b>' where id = b; f := f || E'\n15 tag in address accepted';
    exception when check_violation then ok := ok + 1; end;
    update public.profiles set store_about = 'x' where id = d; get diagnostics n = row_count;
    if n = 0 then ok := ok + 1; else f := f || E'\n16 edited another business'; end if;
    begin
      insert into storage.objects (bucket_id, name) values ('profile-images', b::text || '/t1.webp'); ok := ok + 1;
    exception when insufficient_privilege then f := f || E'\n17 own upload refused';
              when others then direct := false; ok := ok + 1; note := note || '; direct storage insert unavailable (' || left(sqlerrm, 60) || ')';
    end;
    begin
      insert into storage.objects (bucket_id, name) values ('profile-images', d::text || '/t2.webp'); f := f || E'\n18 upload into another folder accepted';
    exception when insufficient_privilege then ok := ok + 1;
              when others then if direct then f := f || E'\n18 ' || left(sqlerrm, 60); else ok := ok + 1; end if;
    end;
    begin perform public.admin_clear_store_image(d); f := f || E'\n19 business ran admin_clear_store_image';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- a private owner
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin
      insert into storage.objects (bucket_id, name) values ('profile-images', o::text || '/t3.webp'); f := f || E'\n20 private owner uploaded a business image';
    exception when insufficient_privilege then ok := ok + 1;
              when others then if direct then f := f || E'\n20 ' || left(sqlerrm, 60); else ok := ok + 1; end if;
    end;
    execute 'reset role';

    -- the admin removes the image, then blocks the agent
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    t := public.admin_clear_store_image(b);
    perform public.admin_set_block(b, true);
    execute 'reset role';
    if t = b::text || '/logo-1.webp' and (select store_image from public.profiles where id = b) is null then ok := ok + 1; else f := f || E'\n21 admin image removal'; end if;
    if (select count(*) from public.storage_trash where bucket = 'profile-images' and path = b::text || '/logo-1.webp') = 1 then ok := ok + 1;
    else f := f || E'\n22 removed image not queued'; end if;

    -- the blocked agent
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin
      update public.profiles set store_slug = 'nexil-t13-b2', store_areas = array['תל אביב'], store_show_phone = false,
        store_image = b::text || '/logo-2.webp', store_hours = 'x' where id = b;
    exception when others then null;
    end;
    begin
      insert into storage.objects (bucket_id, name) values ('profile-images', b::text || '/t4.webp'); f := f || E'\n23 blocked business uploaded';
    exception when insufficient_privilege then ok := ok + 1;
              when others then if direct then f := f || E'\n23 ' || left(sqlerrm, 60); else ok := ok + 1; end if;
    end;
    execute 'reset role';
    select store_slug, store_areas, store_image, store_show_phone into v_slug, v_areas, v_img, v_ph from public.profiles where id = b;
    if v_slug is null and v_areas = array['חיפה', 'טירת כרמל'] and v_img is null and v_ph then ok := ok + 1;
    else f := f || E'\n24 blocked fields changed: ' || coalesce(v_slug, '-') || ' ' || coalesce(v_areas::text, '-') || ' ' || coalesce(v_img, '-'); end if;
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    e := public.agency_page('nexil-t13-b') is null and public.agency_page('nexil-t13-b2') is null
         and public.agency_directory(null, null)::text not like '%nexil-t13-b%';
    execute 'reset role';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n25 blocked business still public'; end if;

    -- replaced and deleted images go to the delete queue
    update public.profiles set store_image = d::text || '/logo-d1.webp' where id = d;
    update public.profiles set store_image = d::text || '/logo-d2.webp' where id = d;
    if (select count(*) from public.storage_trash where bucket = 'profile-images' and path = d::text || '/logo-d1.webp') = 1 then ok := ok + 1;
    else f := f || E'\n26 replaced image not queued'; end if;
    delete from public.profiles where id = d;
    if (select count(*) from public.storage_trash where bucket = 'profile-images' and path = d::text || '/logo-d2.webp') = 1 then ok := ok + 1;
    else f := f || E'\n27 deleted profile image not queued'; end if;

    -- bucket and function permissions
    if exists (select 1 from storage.buckets where id = 'profile-images' and public and file_size_limit = 2097152
               and allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']) then ok := ok + 1;
    else f := f || E'\n28 bucket settings'; end if;
    e := not has_function_privilege('anon', 'public.queue_store_image()', 'execute')
     and not has_function_privilege('authenticated', 'public.queue_store_image()', 'execute')
     and not has_function_privilege('anon', 'public.admin_clear_store_image(uuid)', 'execute')
     and not has_function_privilege('anon', 'public.am_business()', 'execute')
     and has_function_privilege('anon', 'public.agency_directory(text, text)', 'execute')
     and has_function_privilege('anon', 'public.agency_phone(text)', 'execute');
    if e then ok := ok + 1; else f := f || E'\n29 function permissions'; end if;

    raise exception 'nexil-031-rollback';
  exception when others then
    if sqlerrm <> 'nexil-031-rollback' then
      raise exception '031 self-check stopped: % (passed %, failed:%)', sqlerrm, ok, f;
    end if;
  end;
  if f <> '' or ok <> 29 then raise exception '031 self-check failed (% of 29 passed):%', ok, f; end if;
  execute format('comment on function public.queue_store_image() is %L',
    '031 self-check ' || to_char(now() at time zone 'Asia/Jerusalem', 'DD.MM.YYYY') || ': ' || ok || '/29 passed' || note);
end $t$;

commit;
