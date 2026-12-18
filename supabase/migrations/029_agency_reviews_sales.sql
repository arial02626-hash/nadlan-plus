-- =====================================================================
-- NexIL - 029 (package 9, 17.12.2026): agency pages - star ratings, recommendations, sold/rented list
-- * agency_reviews: one review per user per agency. Only a user who contacted the agency through the
--   site (sent a chat message in a conversation with it, or made a price offer) can write one.
--   Every new or edited review goes back to 'pending'; only the admin approves/rejects.
--   The agency can flag an approved review (it stays published until the admin decides) but not remove it.
-- * agency_sales: the agency's own declaration "sold / rented" - coarse data only (kind, city, hood,
--   rooms, sqm, month). No address, no price, no photo, no link to the listing. Rows are created only by
--   mark_listing_sold(), which also takes the listing down (status 'removed', as "הורדה").
-- * Public data only through security definer RPCs: agency_extras(slug), agency_card(kind, id).
--   anon has no access to the tables at all.
-- Does not change agency_page, owner_card, admin_dashboard or any existing view/policy. No data is deleted.
-- =====================================================================
begin;

-- ===== 1. reviews =====
create table if not exists public.agency_reviews (
  id            bigint generated always as identity primary key,
  agent_id      uuid not null constraint agency_reviews_agent_id_fkey references public.profiles (id) on delete cascade,
  author_id     uuid not null default auth.uid() constraint agency_reviews_author_id_fkey references public.profiles (id) on delete cascade,
  stars         smallint not null check (stars between 1 and 5),
  body          text check (char_length(body) <= 600),
  show_name     boolean not null default false,
  author_name   text check (char_length(author_name) <= 40),   -- first name at writing time; checked with the review
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason text check (char_length(reject_reason) <= 300),
  flagged       boolean not null default false,
  flag_reason   text check (char_length(flag_reason) <= 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint agency_reviews_one_per_agency unique (agent_id, author_id),
  constraint agency_reviews_not_self check (agent_id <> author_id)
);
create index if not exists agency_reviews_agent_status_idx on public.agency_reviews (agent_id, status);
create index if not exists agency_reviews_author_idx on public.agency_reviews (author_id);
alter table public.agency_reviews enable row level security;

-- ===== 2. who may review: signed in, not self, agency with a page and not blocked, caller not blocked,
--          and a real contact through the site (a chat message the caller sent, or a price offer) =====
create or replace function public.can_review(p_agent uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null
    and p_agent is not null
    and p_agent <> (select auth.uid())
    and exists (select 1 from public.profiles a
                 where a.id = p_agent and a.store_slug is not null
                   and a.role::text in ('broker', 'developer', 'dealer') and a.blocked_at is null)
    and not public.am_blocked()
    and (exists (select 1 from public.conversations c
                  where c.buyer_id = (select auth.uid()) and c.seller_id = p_agent
                    and exists (select 1 from public.messages m where m.conversation_id = c.id and m.sender_id = (select auth.uid())))
         or exists (select 1 from public.offers o where o.buyer_id = (select auth.uid()) and o.seller_id = p_agent));
$$;
revoke execute on function public.can_review(uuid) from public, anon;
grant execute on function public.can_review(uuid) to authenticated;

-- ===== 3. guard: a user cannot approve, un-flag, re-date or move a review =====
create or replace function public.guard_review()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('app.review_flag', true), '') = 'on' then return new; end if;   -- flag_review() only
  if (select auth.uid()) is null or public.is_admin() then new.updated_at := now(); return new; end if;
  if tg_op = 'INSERT' then
    new.author_id := (select auth.uid()); new.created_at := now();
  else
    new.agent_id := old.agent_id; new.author_id := old.author_id; new.created_at := old.created_at;
  end if;
  new.author_name := case when new.show_name then nullif(left(split_part(btrim(coalesce((select p.full_name from public.profiles p where p.id = (select auth.uid())), '')), ' ', 1), 40), '') end;
  new.status := 'pending'; new.reject_reason := null; new.flagged := false; new.flag_reason := null; new.updated_at := now();
  return new;
end $$;
revoke execute on function public.guard_review() from public, anon, authenticated;
drop trigger if exists agency_reviews_guard on public.agency_reviews;
create trigger agency_reviews_guard before insert or update on public.agency_reviews for each row execute function public.guard_review();
drop trigger if exists agency_reviews_deny_blocked on public.agency_reviews;
create trigger agency_reviews_deny_blocked before insert or update on public.agency_reviews for each row execute function public.deny_blocked();

-- RLS: the author sees and edits only their own review; the admin sees all. The public reads only through agency_extras().
drop policy if exists agency_reviews_select on public.agency_reviews;
drop policy if exists agency_reviews_insert on public.agency_reviews;
drop policy if exists agency_reviews_update on public.agency_reviews;
drop policy if exists agency_reviews_delete on public.agency_reviews;
create policy agency_reviews_select on public.agency_reviews for select to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));
create policy agency_reviews_insert on public.agency_reviews for insert to authenticated
  with check (author_id = (select auth.uid()) and public.can_review(agent_id));
create policy agency_reviews_update on public.agency_reviews for update to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()))
  with check (author_id = (select auth.uid()) or (select public.is_admin()));
create policy agency_reviews_delete on public.agency_reviews for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));
revoke all on public.agency_reviews from public, anon, authenticated;
grant select, insert, update, delete on public.agency_reviews to authenticated;

-- ===== 4. sold / rented list (the agency's own declaration, coarse data only) =====
create table if not exists public.agency_sales (
  id          bigint generated always as identity primary key,
  owner_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  outcome     text not null check (outcome in ('sold', 'rented')),
  prop_kind   text check (char_length(prop_kind) <= 30),
  city        text check (char_length(city) <= 40),
  hood        text check (char_length(hood) <= 60),
  rooms       numeric(3, 1),
  sqm         integer,
  deal_month  date not null,              -- first day of the month, Israel time
  created_at  timestamptz not null default now()
);
create index if not exists agency_sales_owner_idx on public.agency_sales (owner_id, created_at desc);
alter table public.agency_sales enable row level security;
drop policy if exists agency_sales_select on public.agency_sales;
drop policy if exists agency_sales_delete on public.agency_sales;
create policy agency_sales_select on public.agency_sales for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy agency_sales_delete on public.agency_sales for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));
-- no insert / update policy: rows come only from mark_listing_sold()
revoke all on public.agency_sales from public, anon, authenticated;
grant select, delete on public.agency_sales to authenticated;

-- ===== 5. mark an approved home listing as sold / rented: coarse row + the listing comes down =====
create or replace function public.mark_listing_sold(p_id bigint, p_outcome text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_day timestamptz := ((now() at time zone 'Asia/Jerusalem')::date)::timestamp at time zone 'Asia/Jerusalem';
  l public.listings%rowtype;
  v_id bigint;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if public.am_blocked() then raise exception 'blocked' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and role::text in ('broker', 'developer', 'dealer', 'admin')) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_outcome is null or p_outcome not in ('sold', 'rented') then raise exception 'bad outcome' using errcode = '22023'; end if;
  select * into l from public.listings where id = p_id and owner_id = v_uid and status = 'approved' for update;
  if not found then raise exception 'listing not found' using errcode = 'P0002'; end if;
  if (select count(*) from public.agency_sales where owner_id = v_uid and created_at >= v_day) >= 30 then
    raise exception 'too many' using errcode = '54000';
  end if;
  insert into public.agency_sales (owner_id, outcome, prop_kind, city, hood, rooms, sqm, deal_month)
  values (v_uid, p_outcome,
          left(coalesce(nullif(l.kind, ''), case when l.mode in ('buy', 'rent') then 'דירה' end), 30),
          left(l.city, 40), left(nullif(l.hood, ''), 60), l.rooms, l.sqm,
          date_trunc('month', now() at time zone 'Asia/Jerusalem')::date)
  returning id into v_id;
  update public.listings set status = 'removed' where id = p_id;   -- guard_listing keeps 'removed'
  return v_id;
end $$;
revoke execute on function public.mark_listing_sold(bigint, text) from public, anon;
grant execute on function public.mark_listing_sold(bigint, text) to authenticated;

-- ===== 6. public extras for the agency page (same profile and role filter as agency_page) =====
-- Never returns author ids, emails or phones. agent_id (the agency's own profile id) is returned only to a
-- signed-in caller, inside "me", so the browser can save a review.
create or replace function public.agency_extras(p_slug text)
returns json language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles%rowtype;
  v_uid uuid := (select auth.uid());
  v_me json := null;
begin
  select * into p from public.profiles
   where store_slug = lower(p_slug) and role::text in ('broker', 'developer', 'dealer', 'admin');
  if not found then return null; end if;
  if v_uid is not null then
    v_me := json_build_object(
      'can_review', public.can_review(p.id),
      'is_agent', p.id = v_uid,
      'agent_id', p.id,
      'my_review', (select json_build_object('id', r.id, 'stars', r.stars, 'body', r.body, 'show_name', r.show_name,
                                             'status', r.status, 'reject_reason', r.reject_reason)
                      from public.agency_reviews r where r.agent_id = p.id and r.author_id = v_uid));
  end if;
  return json_build_object(
    'since', date_trunc('month', p.created_at at time zone 'Asia/Jerusalem')::date,
    'rating', (select json_build_object(
                 'avg', round(avg(r.stars)::numeric, 1),
                 'count', count(*),
                 'dist', json_build_array(count(*) filter (where r.stars = 1), count(*) filter (where r.stars = 2),
                                          count(*) filter (where r.stars = 3), count(*) filter (where r.stars = 4),
                                          count(*) filter (where r.stars = 5)))
                 from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved'),
    'reviews', (select coalesce(json_agg(json_build_object(
                   'id', x.id, 'stars', x.stars, 'body', x.body, 'name', x.name,
                   'month', date_trunc('month', x.created_at at time zone 'Asia/Jerusalem')::date,
                   'mine', coalesce(x.author_id = v_uid, false),
                   'flagged', case when p.id = v_uid then x.flagged end) order by x.created_at desc), '[]'::json)
                  from (select r.id, r.stars, r.body, r.created_at, r.author_id,
                               case when r.show_name then r.author_name end as name, r.flagged
                          from public.agency_reviews r
                         where r.agent_id = p.id and r.status = 'approved'
                         order by r.created_at desc limit 50) x),
    'sales', (select coalesce(json_agg(json_build_object(
                 'id', s.id, 'outcome', s.outcome, 'prop_kind', s.prop_kind, 'city', s.city, 'hood', s.hood,
                 'rooms', s.rooms, 'sqm', s.sqm, 'month', s.deal_month) order by s.created_at desc), '[]'::json)
                from (select * from public.agency_sales where owner_id = p.id order by created_at desc limit 50) s),
    'me', v_me);
end $$;
revoke execute on function public.agency_extras(text) from public;
grant execute on function public.agency_extras(text) to anon, authenticated;

-- ===== 7. the agency may report an approved review; it stays published until the admin decides =====
create or replace function public.flag_review(p_id bigint, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.agency_reviews
                  where id = p_id and agent_id = (select auth.uid()) and status = 'approved') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform set_config('app.review_flag', 'on', true);
  update public.agency_reviews set flagged = true, flag_reason = left(nullif(btrim(coalesce(p_reason, '')), ''), 300)
   where id = p_id;
  perform set_config('app.review_flag', 'off', true);
end $$;
revoke execute on function public.flag_review(bigint, text) from public, anon;
grant execute on function public.flag_review(bigint, text) to authenticated;

-- ===== 8. small card for the listing window: the owner's page and rating =====
create or replace function public.agency_card(p_kind text, p_id bigint)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'slug', p.store_slug,
    'name', coalesce(nullif(p.company, ''), p.full_name),
    'avg', (select round(avg(r.stars)::numeric, 1) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved'),
    'count', (select count(*) from public.agency_reviews r where r.agent_id = p.id and r.status = 'approved'))
  from public.profiles p
  where p.id = case p_kind
                 when 'home' then (select l.owner_id from public.listings l where l.id = p_id and l.status = 'approved')
                 when 'car' then (select c.owner_id from public.car_listings c where c.id = p_id and c.status = 'approved')
                 when 'project' then (select pr.owner_id from public.projects pr where pr.id = p_id and pr.status = 'approved')
               end
    and p.store_slug is not null
    and p.role::text in ('broker', 'developer', 'dealer', 'admin');
$$;
revoke execute on function public.agency_card(text, bigint) from public;
grant execute on function public.agency_card(text, bigint) to anon, authenticated;

commit;
