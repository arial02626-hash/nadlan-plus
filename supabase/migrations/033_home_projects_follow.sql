-- NexIL - 033 (package 17, 23.12.2026): following a business, search by name in the directory, a video for a project.
--   1. agency_follows: a signed-in user follows an agent or a dealer. The business sees only how many, never who.
--   2. agency_directory: + p_q (name), p_mine (all the businesses I follow, developers too), and followers / mine / score in every row.
--   3. agency_page: + followers, following.
--   4. projects.video (only a file from our own listing-videos bucket), shown in Reels, on the home page and on the project page.
--   5. public_projects: + video, company_image (the logo of a developer with an approved project, empty for a blocked user).
--   6. queue_files: a video that a project still uses is not deleted. The files of a deleted project (also when its owner is deleted) are queued for cleanup.
-- Nothing existing is deleted or changed. The site also works before this runs (the follow button stays hidden).
begin;

-- ---------- 1. follows ----------
create table public.agency_follows (
  agent_id   uuid not null references public.profiles (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (agent_id, user_id),
  check (agent_id <> user_id)
);
create index agency_follows_user_idx on public.agency_follows (user_id, created_at desc);
alter table public.agency_follows enable row level security;
revoke all on public.agency_follows from anon, authenticated;
grant select on public.agency_follows to authenticated;   -- writing only through follow_agency()
create policy "follow: own rows" on public.agency_follows for select to authenticated using (user_id = (select auth.uid()));

-- how many follow a business (without blocked users). Internal: only the functions below call it
create or replace function public.agency_followers(p_agent uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from public.agency_follows f join public.profiles u on u.id = f.user_id
   where f.agent_id = p_agent and u.blocked_at is null;
$$;
revoke all on function public.agency_followers(uuid) from public, anon, authenticated;

create or replace function public.follow_agency(p_slug text, p_on boolean)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare v_me uuid := (select auth.uid()); v_agent uuid; v_open boolean; v_on boolean := coalesce(p_on, false);
begin
  if v_me is null or public.am_blocked() then raise exception 'not allowed' using errcode = '42501'; end if;
  select p.id, p.blocked_at is null and p.role::text in ('broker', 'developer', 'dealer', 'admin')
    into v_agent, v_open from public.profiles p where p.store_slug = lower(btrim(p_slug));
  if v_on then
    if v_agent is null or not v_open or v_agent = v_me then raise exception 'not allowed' using errcode = '42501'; end if;
    insert into public.agency_follows (agent_id, user_id) values (v_agent, v_me) on conflict do nothing;
  else
    delete from public.agency_follows where agent_id = v_agent and user_id = v_me;
  end if;
  return json_build_object('followers', case when v_open then public.agency_followers(v_agent) else 0 end, 'following', v_on);
end $$;
revoke all on function public.follow_agency(text, boolean) from public, anon;
grant execute on function public.follow_agency(text, boolean) to authenticated;

-- ---------- 2. directory: + name, "mine", followers ----------
-- the same spelling rule as normHe() in src/app48.js: no quotes / hyphens / dots, double yod and vav become single
create or replace function public.norm_name(s text)
returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(replace(replace(regexp_replace(lower(coalesce(s, '')), '[׳''"״`.\-–()]', ' ', 'g'), 'יי', 'י'), 'וו', 'ו'), '\s+', ' ', 'g'));
$$;
revoke all on function public.norm_name(text) from public, anon, authenticated;

drop function if exists public.agency_directory(text, text);   -- replaced by the same name with two more optional parameters
create function public.agency_directory(p_role text default null, p_city text default null, p_q text default null, p_mine boolean default false)
returns json language sql stable security definer set search_path = '' as $$
  with k as (
    select public.norm_name(left(p_q, 60)) as q, (select auth.uid()) as me
  ), b as (
    select p.id, p.store_slug, coalesce(nullif(p.company, ''), p.full_name) as name, p.role::text as role,
           p.store_image, p.store_areas, p.created_at,
           (select count(*) from public.listings l where l.owner_id = p.id and l.status = 'approved')
         + (select count(*) from public.car_listings c where c.owner_id = p.id and c.status = 'approved') as active,
           (select count(*) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved') as n,
           (select avg(r.stars) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved') as av,
           exists (select 1 from public.agency_follows f where f.agent_id = p.id and f.user_id = k.me) as mine
      from public.profiles p cross join k
     where p.store_slug is not null and p.blocked_at is null
       and p.role::text = any (case when p_role in ('broker', 'dealer', 'developer') then array[p_role]
                                    when coalesce(p_mine, false) then array['broker', 'dealer', 'developer', 'admin']   -- everyone that can be followed
                                    else array['broker', 'dealer'] end)
       and (nullif(btrim(p_city), '') is null
            or btrim(p_city) = any (p.store_areas)
            or exists (select 1 from public.listings l where l.owner_id = p.id and l.status = 'approved' and l.city = btrim(p_city))
            or exists (select 1 from public.car_listings c where c.owner_id = p.id and c.status = 'approved' and c.city = btrim(p_city)))
       and (k.q = ''
            or strpos(' ' || public.norm_name(coalesce(nullif(p.company, ''), p.full_name)), ' ' || k.q) > 0
            or (char_length(k.q) > 2 and strpos(public.norm_name(coalesce(nullif(p.company, ''), p.full_name)), k.q) > 0))
       and (not coalesce(p_mine, false)
            or exists (select 1 from public.agency_follows f where f.agent_id = p.id and f.user_id = k.me))
  ), s as (
    select b.*, (coalesce(b.av, 0) * b.n + 4.0 * 3) / (b.n + 3) as score from b
     order by score desc, active desc, created_at limit 100
  )
  select coalesce(json_agg(json_build_object(
           'slug', s.store_slug, 'name', s.name, 'role', s.role, 'image', s.store_image, 'areas', to_json(s.store_areas),
           'active', s.active, 'count', s.n, 'avg', round(s.av::numeric, 1), 'score', s.score,   -- score: the exact order, avg: for display
           'since', date_trunc('month', s.created_at at time zone 'Asia/Jerusalem')::date,
           'followers', public.agency_followers(s.id), 'mine', s.mine)
         order by s.score desc, s.active desc, s.created_at), '[]'::json)
    from s;
$$;
revoke all on function public.agency_directory(text, text, text, boolean) from public;
grant execute on function public.agency_directory(text, text, text, boolean) to anon, authenticated;

-- ---------- 3. business page: + followers, following ----------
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
    'followers', public.agency_followers(p.id),
    'following', exists (select 1 from public.agency_follows f where f.agent_id = p.id and f.user_id = (select auth.uid())),
    'homes', coalesce((select json_agg(l.id) from public.listings l where l.owner_id = p.id and l.status = 'approved'), '[]'::json),
    'cars', coalesce((select json_agg(c.id) from public.car_listings c where c.owner_id = p.id and c.status = 'approved'), '[]'::json))
  from public.profiles p
  where p.store_slug = lower(p_slug) and p.role::text in ('broker', 'developer', 'dealer', 'admin') and p.blocked_at is null;
$$;
revoke all on function public.agency_page(text) from public;
grant execute on function public.agency_page(text) to anon, authenticated;

-- ---------- 4. a video for a project ----------
alter table public.projects add column video text
  check (video is null or video ~ '^https://lyuyfhlyxaiqfeairjwe\.supabase\.co/storage/v1/object/public/listing-videos/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$');
grant select (video) on public.projects to anon;

-- ---------- 5. public projects: + video and the developer's logo ----------
-- only what the public page already shows: a developer (or the admin) with an approved project
create or replace function public.owner_image(p_owner uuid)
returns text language sql stable security definer set search_path = '' as $$
  select p.store_image from public.profiles p
   where p.id = p_owner and p.blocked_at is null and p.role::text in ('developer', 'admin')
     and exists (select 1 from public.projects pr where pr.owner_id = p.id and pr.status = 'approved');
$$;
revoke all on function public.owner_image(uuid) from public;
grant execute on function public.owner_image(uuid) to anon, authenticated;

create or replace view public.public_projects with (security_invoker = on) as
 select pr.id, pr.name, pr.city, pr.hood, pr.address, pr.delivery, pr.description, pr.photos,
    pr.approved_at, pr.updated_at, o.company, o.premium, pr.country, pr.currency,
    pr.prop_type, pr.exp_yield, pr.video, public.owner_image(pr.owner_id) as company_image
   from public.projects pr cross join lateral public.owner_card(pr.owner_id) o
  where pr.status = 'approved';
grant select on public.public_projects to anon, authenticated;

-- ---------- 6. file cleanup: a project's video is a file in use ----------
create or replace function public.queue_files(p_owner uuid, p_urls text[])
returns void language plpgsql security definer set search_path = '' as $$
declare u text; m text[];
begin
  foreach u in array coalesce(p_urls, '{}') loop
    m := regexp_match(u, '^https://lyuyfhlyxaiqfeairjwe\.supabase\.co/storage/v1/object/public/(listing-photos|listing-videos)/([^?#]+)([?#].*)?$');
    continue when m is null;
    continue when split_part(m[2], '/', 1) <> p_owner::text;          -- רק קבצים בתיקייה של בעל המודעה
    continue when exists (select 1 from public.listings where u = any(photos) or video = u or plan = u)
               or exists (select 1 from public.car_listings where u = any(photos) or video = u)
               or exists (select 1 from public.projects where u = any(photos) or video = u)
               or exists (select 1 from public.units where plan = u);   -- קובץ שעדיין בשימוש לא נמחק
    insert into public.storage_trash (bucket, path) values (m[1], m[2]);
    if m[2] ~ '_h\.(webp|jpg)$' then   -- חבילה 4: גם הגדלים הקטנים
      insert into public.storage_trash (bucket, path)
      select m[1], regexp_replace(m[2], '_h\.(webp|jpg)$', v)
      from unnest(array['_h-800.webp', '_h-400.webp', '_h-800.jpg', '_h-400.jpg']) v;
    end if;
  end loop;
end $$;
revoke execute on function public.queue_files(uuid, text[]) from public, anon, authenticated;

-- A deleted project (also through the deletion of its owner) leaves no files behind.
-- BEFORE: the apartment plans, while the apartments still exist. AFTER: photos and video, once the project itself no longer uses them.
create or replace function public.project_delete_files()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_plans text[];
begin
  if tg_when = 'BEFORE' then
    select array_agg(distinct u.plan) into v_plans from public.units u where u.project_id = old.id and u.plan is not null;
    delete from public.units where project_id = old.id;   -- the foreign key deletes them anyway, only later
    perform public.queue_files(old.owner_id, v_plans);
  else
    perform public.queue_files(old.owner_id, coalesce(old.photos, '{}') || array[old.video]);
  end if;
  return old;
end $$;
revoke all on function public.project_delete_files() from public, anon, authenticated;
create trigger projects_before_delete before delete on public.projects for each row execute function public.project_delete_files();
create trigger projects_after_delete after delete on public.projects for each row execute function public.project_delete_files();

-- ---------- 7. self-check while applying ----------
-- Temporary test users inside a sub-transaction that is always rolled back, so no test data stays.
-- Any failed check aborts the whole migration. The result is written as a comment on follow_agency().
do $t$
declare
  ok int := 0; f text := '';
  b uuid := gen_random_uuid(); d uuid := gen_random_uuid(); o uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  v jsonb; e boolean; n int; v_prj bigint; v_prj2 bigint; v_vid text; v_img text; v_st text; v_dir text;
begin
  begin
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
      (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t17-b@test.invalid', '{"role":"broker","full_name":"test agent"}', now(), now()),
      (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t17-d@test.invalid', '{"role":"developer","full_name":"test developer"}', now(), now()),
      (o, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t17-o@test.invalid', '{"role":"owner","full_name":"test owner"}', now(), now()),
      (x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t17-x@test.invalid', '{"role":"owner","full_name":"test owner 2"}', now(), now());
    update public.profiles set role = 'broker', store_slug = 'nexil-t17-b', company = 'משרד ״הגליל״ קריית-ים בדיקה', store_areas = array['חיפה'], store_image = b::text || '/logo-1.webp' where id = b;
    update public.profiles set role = 'developer', store_slug = 'nexil-t17-d', company = 'test dev', store_image = d::text || '/logo-1.webp' where id = d;
    update public.profiles set store_slug = 'nexil-t17-x' where id = x;
    v_vid := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/storage/v1/object/public/listing-videos/' || d::text || '/abc123.mp4';
    v_dir := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/storage/v1/object/public/listing-photos/' || d::text || '/';
    insert into public.projects (owner_id, status, name, city) values (d, 'approved', 'פרויקט בדיקה', 'חיפה') returning id into v_prj;

    -- visitors (anon)
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    v := public.agency_page('NEXIL-T17-B')::jsonb;
    e := v->>'followers' = '0' and v->>'following' = 'false' and v->>'role' = 'broker'
     and v ?& array['slug', 'name', 'person', 'role', 'license', 'about', 'image', 'areas', 'address', 'hours', 'phone', 'homes', 'cars'];
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n1 page fields: ' || coalesce(v::text, 'null'); end if;
    v := (select r from jsonb_array_elements(public.agency_directory()::jsonb) r where r->>'slug' = 'nexil-t17-b');
    e := v->>'followers' = '0' and v->>'mine' = 'false' and v ?& array['slug', 'name', 'role', 'image', 'areas', 'active', 'count', 'avg', 'since'];
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n2 directory fields: ' || coalesce(v::text, 'null'); end if;
    if coalesce((v->>'score')::numeric = 4, false) then ok := ok + 1; else f := f || E'\n35 score without reviews: ' || coalesce(v->>'score', 'null'); end if;
    v := public.agency_directory(p_role => null, p_city => ' חיפה ')::jsonb;   -- the call the current site sends
    e := v::text like '%nexil-t17-b%' and v::text not like '%nexil-t17-d%' and public.agency_directory(null, 'אילת')::text not like '%nexil-t17-b%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n3 directory by city'; end if;
    e := public.agency_directory(p_q => 'הגליל')::text like '%nexil-t17-b%' and public.agency_directory(p_q => 'קרית ים')::text like '%nexil-t17-b%'
     and public.agency_directory(p_q => ' "גליל" ')::text like '%nexil-t17-b%' and public.agency_directory(p_role => 'broker', p_q => 'הג')::text like '%nexil-t17-b%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n4 search by name'; end if;
    e := public.agency_directory(p_q => 'גל')::text not like '%nexil-t17-b%' and public.agency_directory(p_q => '%')::text not like '%nexil-t17-b%'
     and public.agency_directory(p_q => 'zzzz')::text = '[]' and public.agency_directory(p_role => 'dealer', p_q => 'הגליל')::text not like '%nexil-t17-b%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n5 search finds what it should not'; end if;
    if public.agency_directory(p_mine => true)::text = '[]' then ok := ok + 1; else f := f || E'\n6 anon has follows'; end if;
    begin perform public.follow_agency('nexil-t17-b', true); f := f || E'\n7 anon followed';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin perform 1 from public.agency_follows; f := f || E'\n8 anon read agency_follows';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- a private user follows
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    v := public.follow_agency(' Nexil-T17-B ', true)::jsonb;
    if v = '{"followers": 1, "following": true}' then ok := ok + 1; else f := f || E'\n9 follow: ' || coalesce(v::text, 'null'); end if;
    v := public.follow_agency('nexil-t17-b', true)::jsonb;
    if v = '{"followers": 1, "following": true}' then ok := ok + 1; else f := f || E'\n10 double follow: ' || coalesce(v::text, 'null'); end if;
    v := public.agency_page('nexil-t17-b')::jsonb;
    if v->>'followers' = '1' and v->>'following' = 'true' then ok := ok + 1; else f := f || E'\n11 page after follow'; end if;
    v := public.agency_directory(p_mine => true)::jsonb;
    if jsonb_array_length(v) = 1 and v->0->>'slug' = 'nexil-t17-b' and v->0->>'mine' = 'true' then ok := ok + 1; else f := f || E'\n12 my follows: ' || v::text; end if;
    perform public.follow_agency('nexil-t17-d', true);   -- a developer: not in the regular list, but in "mine"
    v := public.agency_directory(p_mine => true)::jsonb;
    e := jsonb_array_length(v) = 2 and v::text like '%nexil-t17-d%' and v::text like '%nexil-t17-b%' and public.agency_directory()::text not like '%nexil-t17-d%'
     and public.agency_directory(p_role => 'broker', p_mine => true)::text not like '%nexil-t17-d%';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n36 followed developer in "mine": ' || v::text; end if;
    perform public.follow_agency('nexil-t17-d', false);
    begin perform public.follow_agency('nexil-t17-x', true); f := f || E'\n13 followed a private user';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin perform public.follow_agency('nexil-t17-none', true); f := f || E'\n14 followed an unknown address';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin insert into public.agency_follows (agent_id, user_id) values (d, o); f := f || E'\n15 direct insert accepted';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin delete from public.agency_follows; f := f || E'\n16 direct delete accepted';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- a second user: sees only the own row
    perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    v := public.follow_agency('nexil-t17-b', true)::jsonb;
    if v->>'followers' = '2' and (select count(*) from public.agency_follows) = 1 then ok := ok + 1; else f := f || E'\n17 second follower'; end if;
    execute 'reset role';

    -- the business: only a number, never who, and not itself
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    if (select count(*) from public.agency_follows) = 0 and public.agency_page('nexil-t17-b')::jsonb->>'followers' = '2' then ok := ok + 1; else f := f || E'\n18 the business sees who follows'; end if;
    begin perform public.follow_agency('nexil-t17-b', true); f := f || E'\n19 followed itself';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin perform public.agency_followers(b); f := f || E'\n20 internal function open';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- unfollow, twice
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    v := public.follow_agency('nexil-t17-b', false)::jsonb;
    e := v = '{"followers": 1, "following": false}' and public.follow_agency('nexil-t17-b', false)::jsonb = '{"followers": 1, "following": false}'
     and public.agency_directory(p_mine => true)::text = '[]';
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n21 unfollow: ' || coalesce(v::text, 'null'); end if;
    execute 'reset role';

    -- a blocked follower is not counted and cannot follow
    perform set_config('request.jwt.claims', '', true);
    update public.profiles set blocked_at = now() where id = x;
    if public.agency_page('nexil-t17-b')::jsonb->>'followers' = '0' then ok := ok + 1; else f := f || E'\n22 blocked follower counted'; end if;
    perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin perform public.follow_agency('nexil-t17-d', true); f := f || E'\n23 blocked user followed';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- the developer adds a video to an own project: goes back to the admin's approval
    perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin update public.projects set video = v_vid, status = 'pending' where id = v_prj; get diagnostics n = row_count;
      if n = 1 then ok := ok + 1; else f := f || E'\n24 own project not updated'; end if;
    exception when others then f := f || E'\n24 own video refused: ' || left(sqlerrm, 90); end;
    begin update public.projects set video = 'https://evil.example/x.mp4' where id = v_prj; f := f || E'\n25 outside video accepted';
    exception when check_violation then ok := ok + 1; end;
    begin update public.projects set video = v_vid || '?x=1#<b>' where id = v_prj; f := f || E'\n26 video address with extras accepted';
    exception when check_violation then ok := ok + 1; end;
    execute 'reset role';
    perform set_config('request.jwt.claims', '', true);
    select status into v_st from public.projects where id = v_prj;
    if v_st = 'pending' then ok := ok + 1; else f := f || E'\n27 changed project stayed ' || coalesce(v_st, '-'); end if;

    -- public view: video and logo, only when approved; no logo for a blocked developer
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    select count(*) into n from public.public_projects where id = v_prj;
    e := public.owner_image(d) is null and public.owner_image(b) is null and public.owner_image(o) is null;
    execute 'reset role'; perform set_config('request.jwt.claims', '', true);
    if n = 0 then ok := ok + 1; else f := f || E'\n28 waiting project is public'; end if;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n37 image without an approved project'; end if;
    update public.projects set status = 'approved' where id = v_prj;
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    select p.video, p.company_image into v_st, v_img from public.public_projects p where p.id = v_prj;
    execute 'reset role'; perform set_config('request.jwt.claims', '', true);
    if v_st = v_vid and v_img = d::text || '/logo-1.webp' then ok := ok + 1; else f := f || E'\n29 public project: ' || coalesce(v_st, '-') || ' ' || coalesce(v_img, '-'); end if;
    update public.profiles set blocked_at = now() where id = d;
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    select count(*), max(p.company_image) into n, v_img from public.public_projects p where p.id = v_prj;
    execute 'reset role'; perform set_config('request.jwt.claims', '', true);
    if n = 1 and v_img is null then ok := ok + 1; else f := f || E'\n30 logo of a blocked developer is public'; end if;

    -- file cleanup: in use = kept, not in use = queued
    perform public.queue_files(d, array[v_vid]);
    select count(*) into n from public.storage_trash where path = d::text || '/abc123.mp4';
    if n = 0 then ok := ok + 1; else f := f || E'\n31 a video in use was queued for deletion'; end if;
    update public.projects set video = null where id = v_prj;
    perform public.queue_files(d, array[v_vid]);
    select count(*) into n from public.storage_trash where path = d::text || '/abc123.mp4' and bucket = 'listing-videos';
    if n = 1 then ok := ok + 1; else f := f || E'\n32 an unused video was not queued'; end if;

    -- a deleted project: photos (all sizes), video and apartment plans are queued once; a photo that another project uses stays
    insert into public.projects (owner_id, status, name, city, photos) values (d, 'pending', 'פרויקט בדיקה 2', 'חיפה', array[v_dir || 'both_h.webp']) returning id into v_prj2;
    update public.projects set photos = array[v_dir || 'one_h.webp', v_dir || 'both_h.webp'], video = v_vid where id = v_prj;
    insert into public.units (project_id, number, plan) values (v_prj, '1', v_dir || 'plan1.webp'), (v_prj, '2', v_dir || 'plan1.webp');
    delete from public.storage_trash where path like d::text || '/%';
    delete from public.projects where id = v_prj;
    select count(*) filter (where path = d::text || '/abc123.mp4') = 1 and count(*) filter (where path = d::text || '/one_h.webp') = 1
       and count(*) filter (where path = d::text || '/one_h-400.webp') = 1 and count(*) filter (where path = d::text || '/plan1.webp') = 1
       and count(*) filter (where path like '%/both%') = 0
      into e from public.storage_trash where path like d::text || '/%';
    e := e and not exists (select 1 from public.units where project_id = v_prj);
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n38 files of a deleted project'; end if;
    delete from public.profiles where id = d;   -- the owner is deleted: the same for the remaining project
    e := not exists (select 1 from public.projects where id = v_prj2) and (select count(*) from public.storage_trash where path = d::text || '/both_h.webp') = 1;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n39 files of a deleted developer'; end if;

    -- a deleted business takes its follows with it
    delete from public.profiles where id = b;
    if not exists (select 1 from public.agency_follows where agent_id = b) then ok := ok + 1; else f := f || E'\n33 follows of a deleted business stayed'; end if;

    -- permissions
    e := not has_function_privilege('anon', 'public.follow_agency(text, boolean)', 'execute')
     and has_function_privilege('authenticated', 'public.follow_agency(text, boolean)', 'execute')
     and has_function_privilege('anon', 'public.agency_directory(text, text, text, boolean)', 'execute')
     and has_function_privilege('anon', 'public.agency_page(text)', 'execute')
     and has_function_privilege('anon', 'public.owner_image(uuid)', 'execute')
     and not has_function_privilege('anon', 'public.norm_name(text)', 'execute')
     and not has_function_privilege('authenticated', 'public.queue_files(uuid, text[])', 'execute')
     and not has_function_privilege('authenticated', 'public.project_delete_files()', 'execute')
     and not has_function_privilege('anon', 'public.project_delete_files()', 'execute')
     and to_regprocedure('public.agency_directory(text, text)') is null
     and not has_table_privilege('anon', 'public.agency_follows', 'select, insert, update, delete, truncate')
     and not has_table_privilege('authenticated', 'public.agency_follows', 'insert, update, delete, truncate')
     and not has_column_privilege('anon', 'public.projects', 'reject_reason', 'select')
     and (select c.relrowsecurity from pg_catalog.pg_class c where c.oid = 'public.agency_follows'::regclass);
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n34 permissions'; end if;

    raise exception 'nexil-033-rollback';
  exception when others then
    if sqlerrm <> 'nexil-033-rollback' then
      raise exception '033 self-check stopped: % (passed %, failed:%)', sqlerrm, ok, f;
    end if;
  end;
  if f <> '' or ok <> 39 then raise exception '033 self-check failed (% of 39 passed):%', ok, f; end if;
  execute format('comment on function public.follow_agency(text, boolean) is %L',
    '033 self-check ' || to_char(now() at time zone 'Asia/Jerusalem', 'DD.MM.YYYY') || ': ' || ok || '/39 passed');
end $t$;

commit;
