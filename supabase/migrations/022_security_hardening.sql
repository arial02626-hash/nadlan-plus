-- 022: security + performance hardening before public launch (package 1A).
-- 1. The 4 public views switch to security_invoker. They used to run with the owner's rights;
--    now they run with the visitor's rights, so the tables need explicit "approved rows are public" rules.
--    Owner details (premium / role / company / broker licence) come from owner_card(), which returns
--    only those 4 public fields - never phone, email or name.
-- 2. Visitors (anon) can only read the public columns of listings/cars/projects (not reject_reason, show_phone).
-- 3. Functions visitors don't need lose EXECUTE for anon.
-- 4. Every RLS rule: auth.uid() -> (select auth.uid()), scoped to the right role. ads: one read rule per role.
-- 5. Indexes for the 7 foreign keys without one.
-- No data is changed or deleted.

begin;

-- ---------- owner_card: the only owner fields the public views need ----------
create or replace function public.owner_card(p_owner uuid)
returns table (premium boolean, role public.user_role, company text, license_no text)
language sql stable security definer set search_path = '' as $$
  select (p.premium_until is not null and p.premium_until >= current_date), p.role, p.company, p.license_no
  from public.profiles p where p.id = p_owner;
$$;
revoke all on function public.owner_card(uuid) from public;
grant execute on function public.owner_card(uuid) to anon, authenticated;

-- ---------- views -> security_invoker (same columns, same order) ----------
create or replace view public.public_listings with (security_invoker = on) as
 select l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags,
    l.description, l.photos, l.approved_at, l.updated_at, o.premium, o.role as owner_role,
    case when o.role = any (array['broker'::public.user_role, 'developer'::public.user_role]) then o.company else null::text end as company,
    case when o.role = 'broker'::public.user_role then o.license_no else null::text end as broker_license,
    l.video, l.plan, l.lat, l.lng, l.loc_exact, l.bumped_at, l.auto_bump_until
   from public.listings l cross join lateral public.owner_card(l.owner_id) o
  where l.status = 'approved';

create or replace view public.public_car_listings with (security_invoker = on) as
 select c.id, c.make, c.model, c.year, c.hand, c.km, c.price, c.city, c.body, c.fuel, c.gear, c.plate,
    c.description, c.photos, c.video, c.approved_at, c.updated_at, o.premium, o.role as owner_role,
    case when o.role::text = any (array['dealer', 'broker', 'developer']) then o.company else null::text end as company,
    c.lat, c.lng, c.loc_exact, c.bumped_at, c.auto_bump_until
   from public.car_listings c cross join lateral public.owner_card(c.owner_id) o
  where c.status = 'approved';

create or replace view public.public_projects with (security_invoker = on) as
 select pr.id, pr.name, pr.city, pr.hood, pr.address, pr.delivery, pr.description, pr.photos,
    pr.approved_at, pr.updated_at, o.company, o.premium, pr.country, pr.currency
   from public.projects pr cross join lateral public.owner_card(pr.owner_id) o
  where pr.status = 'approved';

create or replace view public.public_units with (security_invoker = on) as
 select u.id, u.project_id, u.building, u.number, u.floor, u.rooms, u.sqm, u.outdoor_sqm, u.outdoor_type,
    u.direction, u.price, u.status, u.plan, u.updated_at
   from public.units u join public.projects pr on pr.id = u.project_id
  where pr.status = 'approved';

-- ---------- anon: only the public columns ----------
revoke select on public.listings, public.car_listings, public.projects from anon;
grant select (id, owner_id, status, mode, sub, kind, city, hood, street, price, rooms, sqm, floor, tags, description,
  photos, updated_at, approved_at, video, plan, lat, lng, loc_exact, bumped_at, auto_bump_until) on public.listings to anon;
grant select (id, owner_id, status, make, model, year, hand, km, price, city, body, fuel, gear, plate, description,
  photos, video, updated_at, approved_at, lat, lng, loc_exact, bumped_at, auto_bump_until) on public.car_listings to anon;
grant select (id, owner_id, status, name, city, hood, address, delivery, description, photos, updated_at, approved_at,
  country, currency) on public.projects to anon;

-- ---------- RLS: listings ----------
drop policy if exists "listing: owner or admin reads" on public.listings;
drop policy if exists "listing: owner or admin edits" on public.listings;
drop policy if exists "listing: owner or admin deletes" on public.listings;
drop policy if exists "listing: signed-in user adds" on public.listings;
create policy "listing: public reads approved" on public.listings for select to anon using (status = 'approved');
create policy "listing: read approved, own or admin" on public.listings for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "listing: signed-in user adds" on public.listings for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "listing: owner or admin edits" on public.listings for update to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "listing: owner or admin deletes" on public.listings for delete to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- RLS: car_listings ----------
drop policy if exists "car: owner or admin reads" on public.car_listings;
drop policy if exists "car: owner or admin edits" on public.car_listings;
drop policy if exists "car: owner or admin deletes" on public.car_listings;
drop policy if exists "car: signed-in user adds" on public.car_listings;
create policy "car: public reads approved" on public.car_listings for select to anon using (status = 'approved');
create policy "car: read approved, own or admin" on public.car_listings for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "car: signed-in user adds" on public.car_listings for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "car: owner or admin edits" on public.car_listings for update to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "car: owner or admin deletes" on public.car_listings for delete to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- RLS: projects ----------
drop policy if exists "project: owner or admin reads" on public.projects;
drop policy if exists "project: owner or admin edits" on public.projects;
drop policy if exists "project: owner or admin deletes" on public.projects;
drop policy if exists "project: developer adds" on public.projects;
create policy "project: public reads approved" on public.projects for select to anon using (status = 'approved');
create policy "project: read approved, own or admin" on public.projects for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "project: developer adds" on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role::text = any (array['developer', 'admin'])));
create policy "project: owner or admin edits" on public.projects for update to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "project: owner or admin deletes" on public.projects for delete to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- RLS: units ----------
drop policy if exists "unit: owner or admin reads" on public.units;
drop policy if exists "unit: owner edits" on public.units;
drop policy if exists "unit: owner deletes" on public.units;
drop policy if exists "unit: owner adds" on public.units;
create policy "unit: public reads approved project" on public.units for select to anon
  using (exists (select 1 from public.projects pr where pr.id = project_id and pr.status = 'approved'));
create policy "unit: read approved project, own or admin" on public.units for select to authenticated
  using (public.owns_project(project_id) or exists (select 1 from public.projects pr where pr.id = project_id and pr.status = 'approved'));
create policy "unit: owner adds" on public.units for insert to authenticated with check (public.owns_project(project_id));
create policy "unit: owner edits" on public.units for update to authenticated using (public.owns_project(project_id));
create policy "unit: owner deletes" on public.units for delete to authenticated using (public.owns_project(project_id));

-- ---------- RLS: profiles ----------
drop policy if exists "profile: read own or admin" on public.profiles;
drop policy if exists "profile: update own or admin" on public.profiles;
create policy "profile: read own or admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profile: update own or admin" on public.profiles for update to authenticated using (id = (select auth.uid()) or (select public.is_admin()));

-- ---------- RLS: chat ----------
drop policy if exists "conv: participants read" on public.conversations;
create policy "conv: participants read" on public.conversations for select to authenticated
  using ((select auth.uid()) = buyer_id or (select auth.uid()) = seller_id);
drop policy if exists "msg: participants read" on public.messages;
drop policy if exists "msg: participant sends" on public.messages;
drop policy if exists "msg: recipient marks read" on public.messages;
create policy "msg: participants read" on public.messages for select to authenticated using (public.in_conversation(conversation_id));
create policy "msg: participant sends" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.in_conversation(conversation_id) and public.chat_block_state(conversation_id) is null);
create policy "msg: recipient marks read" on public.messages for update to authenticated
  using (public.in_conversation(conversation_id) and sender_id <> (select auth.uid()));
drop policy if exists "blocks: own read" on public.chat_blocks;
drop policy if exists "blocks: own add" on public.chat_blocks;
drop policy if exists "blocks: own remove" on public.chat_blocks;
create policy "blocks: own read" on public.chat_blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "blocks: own add" on public.chat_blocks for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "blocks: own remove" on public.chat_blocks for delete to authenticated using (blocker_id = (select auth.uid()));

-- ---------- RLS: offers, subscriptions, leads ----------
drop policy if exists "offers_parties_read" on public.offers;
create policy "offers_parties_read" on public.offers for select to authenticated
  using ((select auth.uid()) = buyer_id or (select auth.uid()) = seller_id);
drop policy if exists "sub: read own or admin" on public.subscriptions;
create policy "sub: read own or admin" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "fc: read own or admin" on public.fc_subscriptions;
create policy "fc: read own or admin" on public.fc_subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "leads: admin reads" on public.leads;
drop policy if exists "leads: admin updates" on public.leads;
create policy "leads: admin reads" on public.leads for select to authenticated using ((select public.is_admin()));
create policy "leads: admin updates" on public.leads for update to authenticated using ((select public.is_admin()));

-- ---------- RLS: ads (one read rule per role) ----------
drop policy if exists "ads: admin writes" on public.ads;
drop policy if exists "ads: public sees approved & current" on public.ads;
create policy "ads: public sees approved & current" on public.ads for select to anon
  using (approved and (start_date is null or start_date <= current_date) and (end_date is null or end_date >= current_date));
create policy "ads: read current, admin all" on public.ads for select to authenticated
  using ((select public.is_admin()) or (approved and (start_date is null or start_date <= current_date) and (end_date is null or end_date >= current_date)));
create policy "ads: admin adds" on public.ads for insert to authenticated with check ((select public.is_admin()));
create policy "ads: admin edits" on public.ads for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "ads: admin deletes" on public.ads for delete to authenticated using ((select public.is_admin()));

-- ---------- functions visitors don't need ----------
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.has_fc_access() from public, anon;
revoke execute on function public.chat_set_block(bigint, boolean) from public, anon;
revoke execute on function public.chat_block_state(bigint) from public, anon;
revoke execute on function public.report_conversation(bigint, text, text) from public, anon;
grant execute on function public.is_admin(), public.has_fc_access(), public.chat_set_block(bigint, boolean),
  public.chat_block_state(bigint), public.report_conversation(bigint, text, text) to authenticated;

-- ---------- functions that stay public: empty search_path, every name qualified ----------
-- listing_phone: the "show phone" button works for visitors (only approved ads that allow it).
-- log_listing_event: counts visitor views (no identity stored).
-- agency_page: the public business page ?agency=...
alter function public.listing_phone(text, bigint) set search_path = '';
alter function public.log_listing_event(text, bigint, text) set search_path = '';
create or replace function public.agency_page(p_slug text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', coalesce(nullif(p.company, ''), p.full_name),
    'person', p.full_name, 'role', p.role::text,
    'license', case when p.role::text = 'broker' then p.license_no end,
    'about', p.store_about,
    'homes', coalesce((select json_agg(l.id) from public.listings l where l.owner_id = p.id and l.status = 'approved'), '[]'::json),
    'cars', coalesce((select json_agg(c.id) from public.car_listings c where c.owner_id = p.id and c.status = 'approved'), '[]'::json))
  from public.profiles p where p.store_slug = lower(p_slug) and p.role::text in ('broker', 'developer', 'dealer', 'admin');
$$;

-- ---------- indexes for foreign keys ----------
create index if not exists alert_log_recipient_id_idx on public.alert_log (recipient_id);
create index if not exists chat_blocks_blocked_id_idx on public.chat_blocks (blocked_id);
create index if not exists chat_reports_conversation_id_idx on public.chat_reports (conversation_id);
create index if not exists chat_reports_reported_id_idx on public.chat_reports (reported_id);
create index if not exists chat_reports_reporter_id_idx on public.chat_reports (reporter_id);
create index if not exists messages_sender_id_idx on public.messages (sender_id);
create index if not exists projects_owner_id_idx on public.projects (owner_id);

commit;
