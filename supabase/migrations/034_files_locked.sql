-- NexIL - 034 (launch preparation, 23.12.2026): an approved ad cannot change its photos or video without a new approval.
--   1. Photos, video and plan of an ad may only be files from our own storage, from the folder of the ad's owner (before: any address on the internet).
--   2. A file that an ad already uses cannot be uploaded again under the same name (delete + upload = new content that nobody approved).
--      A trigger and not a policy: it also covers resumable uploads, which finish with the server's own role.
--   3. A new apartment plan in an approved project sends the project back to the admin's approval.
-- Nothing existing is deleted or changed. If the project ever moves to another Supabase address: own_file() and keep_used_file() hold it (also 025 / 033).
begin;

-- ---------- 1. only our own files ----------
create or replace function public.own_file(u text, p_owner uuid, p_bucket text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select coalesce(u ~ ('^https://lyuyfhlyxaiqfeairjwe\.supabase\.co/storage/v1/object/public/' || p_bucket || '/' || p_owner::text || '/[A-Za-z0-9_-]{1,64}\.[a-z0-9]{2,4}$'), false)
$$;
create or replace function public.own_files(us text[], p_owner uuid, p_bucket text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select coalesce(bool_and(public.own_file(x, p_owner, p_bucket)), true) from unnest(us) x
$$;
revoke execute on function public.own_file(text, uuid, text) from public, anon;
revoke execute on function public.own_files(text[], uuid, text) from public, anon;
grant execute on function public.own_file(text, uuid, text) to authenticated, service_role;      -- a check constraint runs with the rights of whoever saves
grant execute on function public.own_files(text[], uuid, text) to authenticated, service_role;

alter table public.listings add constraint listings_files_own check (
  public.own_files(photos, owner_id, 'listing-photos')
  and (video is null or public.own_file(video, owner_id, 'listing-videos'))
  and (plan is null or public.own_file(plan, owner_id, 'listing-photos')));
alter table public.car_listings add constraint car_listings_files_own check (
  public.own_files(photos, owner_id, 'listing-photos')
  and (video is null or public.own_file(video, owner_id, 'listing-videos')));
alter table public.projects add constraint projects_files_own check (
  public.own_files(photos, owner_id, 'listing-photos')
  and (video is null or public.own_file(video, owner_id, 'listing-videos')));

-- ---------- 2. a file in use is never replaced ----------
create or replace function public.keep_used_file() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_base text; v_urls text[];
begin
  if new.bucket_id not in ('listing-photos', 'listing-videos') then return new; end if;
  if tg_op = 'UPDATE' and new.bucket_id = old.bucket_id and new.name = old.name and new.version is not distinct from old.version then return new; end if;   -- same content
  if split_part(new.name, '/', 1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return new; end if;   -- no ad can point there
  v_owner := split_part(new.name, '/', 1)::uuid;
  v_base := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/storage/v1/object/public/' || new.bucket_id || '/';
  v_urls := array[v_base || new.name];
  if new.name ~ '_h-(800|400)\.(webp|jpg)$' then   -- the small sizes of a photo: the ad keeps only the address of the main one
    v_urls := v_urls || (v_base || regexp_replace(new.name, '_h-(800|400)\.(webp|jpg)$', '_h.webp')) || (v_base || regexp_replace(new.name, '_h-(800|400)\.(webp|jpg)$', '_h.jpg'));
  end if;
  if exists (select 1 from public.listings l where l.owner_id = v_owner and (l.photos && v_urls or l.video = any (v_urls) or l.plan = any (v_urls)))
     or exists (select 1 from public.car_listings c where c.owner_id = v_owner and (c.photos && v_urls or c.video = any (v_urls)))
     or exists (select 1 from public.projects p where p.owner_id = v_owner and (p.photos && v_urls or p.video = any (v_urls)))
     or exists (select 1 from public.units u join public.projects p on p.id = u.project_id where p.owner_id = v_owner and u.plan = any (v_urls)) then
    raise exception 'this file is already in an ad and cannot be replaced' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.keep_used_file() from public, anon, authenticated;
drop trigger if exists keep_used_file on storage.objects;
create trigger keep_used_file before insert or update of bucket_id, name, version on storage.objects
  for each row execute function public.keep_used_file();

-- ---------- 3. a plan of an apartment ----------
create or replace function public.guard_unit_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_approved boolean;
begin
  if new.plan is null or (tg_op = 'UPDATE' and new.plan is not distinct from old.plan and new.project_id = old.project_id) then return new; end if;
  select p.owner_id, p.status = 'approved' into v_owner, v_approved from public.projects p where p.id = new.project_id;
  if not public.own_file(new.plan, v_owner, 'listing-photos') then
    raise exception 'the plan must be a file from the folder of the project owner' using errcode = '23514';
  end if;
  if v_approved and auth.uid() is not null and not public.is_admin() then
    update public.projects set status = 'pending' where id = new.project_id;   -- the admin sees the new plan before visitors do
  end if;
  return new;
end $$;
revoke execute on function public.guard_unit_plan() from public, anon, authenticated;
drop trigger if exists units_guard_plan on public.units;
create trigger units_guard_plan before insert or update on public.units
  for each row execute function public.guard_unit_plan();

-- ---------- 4. self-check while applying ----------
-- Temporary test users inside a sub-transaction that is always rolled back, so no test data stays.
-- Any failed check aborts the whole migration. The result is written as a comment on keep_used_file().
do $t$
declare
  ok int := 0; f text := '';
  d uuid := gen_random_uuid(); o uuid := gen_random_uuid(); x uuid := gen_random_uuid(); a uuid := gen_random_uuid();
  ph text := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/storage/v1/object/public/listing-photos/';
  vd text := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/storage/v1/object/public/listing-videos/';
  v_home bigint; v_car bigint; v_prj bigint; v_unit bigint; n int; v_st text; t text; r text[];
begin
  begin
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
      (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t34-d@test.invalid', '{"role":"developer","full_name":"test developer"}', now(), now()),
      (o, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t34-o@test.invalid', '{"role":"owner","full_name":"test owner"}', now(), now()),
      (x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t34-x@test.invalid', '{"role":"owner","full_name":"test owner 2"}', now(), now()),
      (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t34-a@test.invalid', '{"role":"owner","full_name":"test admin"}', now(), now());
    update public.profiles set role = 'admin' where id = a;

    -- the owner: own files are accepted, exactly as the site saves them
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin
      insert into storage.objects (bucket_id, name) values ('listing-photos', o::text || '/mjt0a1b2c3_h.webp'), ('listing-photos', o::text || '/mjt0a1b2c3_h-800.webp'); ok := ok + 1;
    exception when others then f := f || E'\n1 a normal upload was refused: ' || left(sqlerrm, 90); end;
    begin
      insert into public.listings (owner_id, mode, city, street, price, rooms, sqm, photos, video, plan)
        values (o, 'buy', 'חולון', 'רחוב הבדיקה 1', 2000000, 4, 100, array[ph || o || '/mjt0a1b2c3_h.webp', ph || o || '/mjt0a1b2c4_h.jpg'], vd || o || '/mjt0a1b2.mp4', ph || o || '/mjt0plan1_h.webp')
        returning id into v_home; ok := ok + 1;
    exception when others then f := f || E'\n2 own files refused in an ad: ' || left(sqlerrm, 120); end;

    -- anything else is refused: another site, another user's folder, an address with extras, a wrong bucket, an empty value in the list
    foreach t in array array['https://evil.example/a.jpg', 'https://evil.example/?u=' || ph || o || '/mjt0a1b2c3_h.webp', ph || x || '/mjt0a1b2c3_h.webp', ph || o || '/mjt0a1b2c3_h.webp?v=2', ph || o || '/../' || x || '/a.webp', vd || o || '/a.webp', replace(ph, '.supabase.co', '.supabase.co.evil.example') || o || '/a.webp', ''] loop
      begin update public.listings set photos = array[ph || o || '/mjt0a1b2c3_h.webp', t] where id = v_home; f := f || E'\n3 photo accepted: ' || t;
      exception when check_violation then ok := ok + 1; end;
    end loop;
    begin update public.listings set photos = array[null]::text[] where id = v_home; f := f || E'\n4 empty photo accepted';
    exception when check_violation then ok := ok + 1; end;
    begin update public.listings set video = 'https://evil.example/a.mp4' where id = v_home; f := f || E'\n5 outside video accepted';
    exception when check_violation then ok := ok + 1; end;
    begin update public.listings set plan = 'https://evil.example/a.webp' where id = v_home; f := f || E'\n6 outside plan accepted';
    exception when check_violation then ok := ok + 1; end;
    begin insert into public.car_listings (owner_id, make, model, year, price, city, photos) values (o, 'מאזדה', '3', 2021, 90000, 'חולון', array['https://evil.example/a.jpg']); f := f || E'\n7 outside car photo accepted';
    exception when check_violation then ok := ok + 1; end;
    begin insert into public.car_listings (owner_id, make, model, year, price, city, video) values (o, 'מאזדה', '3', 2021, 90000, 'חולון', 'https://evil.example/a.mp4'); f := f || E'\n7 outside car video accepted';
    exception when check_violation then ok := ok + 1; end;
    begin insert into public.car_listings (owner_id, make, model, year, price, city, photos, video) values (o, 'מאזדה', '3', 2021, 90000, 'חולון', array[ph || o || '/mjt0car1_h.webp'], vd || o || '/mjt0car1.mov') returning id into v_car; ok := ok + 1;
    exception when others then f := f || E'\n8 own car files refused: ' || left(sqlerrm, 120); end;
    execute 'reset role';

    -- the admin approves; the ad keeps its files
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin update public.listings set status = 'approved' where id = v_home; get diagnostics n = row_count;
      if n = 1 then ok := ok + 1; else f := f || E'\n9 the admin could not approve'; end if;
    exception when others then f := f || E'\n9 approval refused: ' || left(sqlerrm, 90); end;
    execute 'reset role';

    -- after the approval: the same names cannot be uploaded again (photo, small sizes, plan, both videos)
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    foreach r slice 1 in array array[['listing-photos', '/mjt0a1b2c4_h.jpg'], ['listing-photos', '/mjt0a1b2c4_h-800.webp'], ['listing-photos', '/mjt0a1b2c4_h-400.jpg'], ['listing-photos', '/mjt0plan1_h.webp'],
                                     ['listing-photos', '/mjt0plan1_h-400.webp'], ['listing-photos', '/mjt0car1_h.webp'], ['listing-videos', '/mjt0a1b2.mp4'], ['listing-videos', '/mjt0car1.mov']] loop
      begin insert into storage.objects (bucket_id, name) values (r[1], o::text || r[2]); f := f || E'\n10 a file in use was uploaded again: ' || r[2];
      exception when insufficient_privilege then
        if sqlerrm like '%already in an ad%' then ok := ok + 1; else f := f || E'\n10 refused for another reason: ' || r[2] || ' ' || left(sqlerrm, 80); end if;
      end;
    end loop;
    begin insert into storage.objects (bucket_id, name) values ('listing-photos', o::text || '/mjt0new9_h.webp'), ('listing-photos', o::text || '/mjt0new9_h-400.webp'), ('listing-videos', o::text || '/mjt0new9.mp4'); ok := ok + 1;
    exception when others then f := f || E'\n11 a new file was refused: ' || left(sqlerrm, 90); end;
    execute 'reset role'; perform set_config('request.jwt.claims', '', true);

    -- the server's own role (resumable uploads finish that way): new content, a rename onto a used name; reading marks are fine
    begin insert into storage.objects (bucket_id, name) values ('listing-photos', o::text || '/mjt0a1b2c4_h.jpg'); f := f || E'\n12 the server role replaced a file in use';
    exception when insufficient_privilege then ok := ok + 1; when others then f := f || E'\n12 refused for another reason: ' || left(sqlerrm, 90); end;
    begin update storage.objects set version = 'new' where bucket_id = 'listing-photos' and name = o::text || '/mjt0a1b2c3_h.webp'; f := f || E'\n13 new content under a used name';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin update storage.objects set version = 'new' where bucket_id = 'listing-photos' and name = o::text || '/mjt0a1b2c3_h-800.webp'; f := f || E'\n14 new content under a used small size';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin update storage.objects set name = o::text || '/mjt0a1b2c4_h.jpg' where bucket_id = 'listing-photos' and name = o::text || '/mjt0new9_h.webp'; f := f || E'\n15 a file was renamed onto a used name';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin update storage.objects set last_accessed_at = now(), version = version where bucket_id = 'listing-photos' and name = o::text || '/mjt0a1b2c3_h.webp'; get diagnostics n = row_count;
      if n = 1 then ok := ok + 1; else f := f || E'\n16 row not found'; end if;
    exception when others then f := f || E'\n16 an ordinary update was refused: ' || left(sqlerrm, 90); end;
    begin insert into storage.objects (bucket_id, name) values ('profile-images', o::text || '/mjt0a1b2c4_h.jpg'); ok := ok + 1;
    exception when others then f := f || E'\n17 another bucket was refused: ' || left(sqlerrm, 90); end;

    -- taking an ad down frees its files
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin update public.listings set status = 'removed', photos = '{}', video = null, plan = null where id = v_home; get diagnostics n = row_count;
      insert into storage.objects (bucket_id, name) values ('listing-photos', o::text || '/mjt0a1b2c4_h.jpg');
      if n = 1 then ok := ok + 1; else f := f || E'\n18 take-down did not work'; end if;
    exception when others then f := f || E'\n18 take-down refused: ' || left(sqlerrm, 90); end;
    execute 'reset role';

    -- a project and the plans of its apartments
    perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin insert into public.projects (owner_id, name, city, photos) values (d, 'פרויקט בדיקה', 'חיפה', array['https://evil.example/a.jpg']); f := f || E'\n19 outside project photo accepted';
    exception when check_violation then ok := ok + 1; end;
    begin insert into public.projects (owner_id, name, city, video) values (d, 'פרויקט בדיקה', 'חיפה', 'https://evil.example/a.mp4'); f := f || E'\n19 outside project video accepted';
    exception when check_violation then ok := ok + 1; end;
    begin insert into public.projects (owner_id, name, city, photos, video) values (d, 'פרויקט בדיקה', 'חיפה', array[ph || d || '/mjt0prj1_h.webp'], vd || d || '/mjt0prj1.mp4') returning id into v_prj;
      insert into public.units (project_id, number, plan) values (v_prj, '1', ph || d || '/mjt0unit1_h.webp') returning id into v_unit; ok := ok + 1;
    exception when others then f := f || E'\n20 own project files refused: ' || left(sqlerrm, 120); end;
    execute 'reset role'; perform set_config('request.jwt.claims', '', true);
    update public.projects set status = 'approved' where id = v_prj;
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);   -- a plan changed by the admin needs no approval
    update public.units set plan = ph || d || '/mjt0unit0_h.webp' where id = v_unit; update public.units set plan = ph || d || '/mjt0unit1_h.webp' where id = v_unit;
    select status into v_st from public.projects where id = v_prj;
    if v_st = 'approved' then ok := ok + 1; else f := f || E'\n20 a plan changed by the admin sent the project back to approval'; end if;
    perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    update public.units set status = 'sold', price = 1500000 where id = v_unit;
    select status into v_st from public.projects where id = v_prj;
    if v_st = 'approved' then ok := ok + 1; else f := f || E'\n21 a sold apartment sent the project back to approval'; end if;
    begin update public.units set plan = 'https://evil.example/a.webp' where id = v_unit; f := f || E'\n22 outside plan accepted';
    exception when check_violation then ok := ok + 1; end;
    foreach r slice 1 in array array[['listing-photos', '/mjt0prj1_h-800.webp'], ['listing-photos', '/mjt0unit1_h.webp'], ['listing-videos', '/mjt0prj1.mp4']] loop
      begin insert into storage.objects (bucket_id, name) values (r[1], d::text || r[2]); f := f || E'\n23 a project file in use was uploaded again: ' || r[2];
      exception when insufficient_privilege then ok := ok + 1; end;
    end loop;
    begin update public.units set plan = ph || d || '/mjt0unit2_h.webp' where id = v_unit;
      select status into v_st from public.projects where id = v_prj;
      if v_st = 'pending' then ok := ok + 1; else f := f || E'\n24 a new plan is public without approval: ' || coalesce(v_st, '-'); end if;
    exception when others then f := f || E'\n24 own new plan refused: ' || left(sqlerrm, 120); end;
    execute 'reset role';
    perform set_config('request.jwt.claims', '', true);
    raise exception 'rollback test data' using errcode = 'P0T34';
  exception when sqlstate 'P0T34' then null;
  end;
  if (select current_user) <> (select session_user) then execute 'reset role'; end if;
  perform set_config('request.jwt.claims', '', true);
  if f <> '' then raise exception 'self-check failed (% passed):%', ok, f; end if;
  if ok <> 43 then raise exception 'self-check: expected 43 checks, % passed', ok; end if;
  execute format('comment on function public.keep_used_file() is %L', '034 self-check ' || to_char(now() at time zone 'Asia/Jerusalem', 'DD.MM.YYYY') || ': ' || ok || '/43 passed');
end $t$;
commit;
