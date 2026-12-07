-- =====================================================================
-- נדלן+ — שינוי 4: פרויקטים חדשים וטבלת דירות פנויות (ליזמים וקבלנים)
-- להריץ אחרי 001–003.
--   * פרויקט חדש או ערוך נכנס כ"ממתין" — רק מנהל מאשר (כמו מודעות)
--   * דירות: היזם מעדכן מצב (פנוי / בהרשמה / נמכר) ומחיר בכל רגע, בלי אישור מחדש —
--     הפרויקט עצמו כבר אושר. הציבור רואה דירות רק של פרויקטים מאושרים.
-- =====================================================================

create table public.projects (
  id            bigint generated always as identity primary key,
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  reject_reason text check (char_length(reject_reason) <= 300),
  name          text not null check (char_length(name) between 2 and 80),
  city          text not null check (char_length(city) <= 40),
  hood          text check (char_length(hood) <= 60),
  address       text check (char_length(address) <= 100),
  delivery      text check (char_length(delivery) <= 40),        -- מועד אכלוס משוער, למשל "סוף 2027"
  description   text check (char_length(description) <= 3000),
  photos        text[] not null default '{}' check (cardinality(photos) <= 8),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  approved_at   timestamptz
);
create index projects_status_idx on public.projects (status, approved_at desc);
create trigger projects_guard before insert or update on public.projects for each row execute function public.guard_listing();

alter table public.projects enable row level security;
create policy "project: owner or admin reads"   on public.projects for select using (owner_id = auth.uid() or public.is_admin());
create policy "project: developer adds"         on public.projects for insert to authenticated
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role::text in ('developer', 'admin')));
create policy "project: owner or admin edits"   on public.projects for update using (owner_id = auth.uid() or public.is_admin());
create policy "project: owner or admin deletes" on public.projects for delete using (owner_id = auth.uid() or public.is_admin());

create table public.units (
  id           bigint generated always as identity primary key,
  project_id   bigint not null references public.projects (id) on delete cascade,
  building     text not null default 'A' check (char_length(building) <= 10),
  number       text not null check (char_length(number) between 1 and 10),
  floor        integer check (floor between -3 and 120),
  rooms        numeric(3, 1) check (rooms > 0 and rooms <= 20),
  sqm          integer check (sqm > 0 and sqm < 10000),
  outdoor_sqm  integer check (outdoor_sqm >= 0 and outdoor_sqm < 10000),
  outdoor_type text check (outdoor_type in ('מרפסת', 'גינה', 'גג')),
  direction    text check (char_length(direction) <= 30),
  price        integer check (price > 0 and price < 1000000000),
  status       text not null default 'available' check (status in ('available', 'reserved', 'sold')),
  plan         text check (plan is null or plan ~ '^https://'),
  updated_at   timestamptz not null default now(),
  unique (project_id, building, number)
);
create index units_project_idx on public.units (project_id);
create or replace function public.touch_unit() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
create trigger units_touch before update on public.units for each row execute function public.touch_unit();

-- רק בעל הפרויקט (או מנהל) נוגע בדירות שלו
create or replace function public.owns_project(pid bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects where id = pid and (owner_id = auth.uid() or public.is_admin()));
$$;
alter table public.units enable row level security;
create policy "unit: owner or admin reads" on public.units for select using (public.owns_project(project_id));
create policy "unit: owner adds"           on public.units for insert to authenticated with check (public.owns_project(project_id));
create policy "unit: owner edits"          on public.units for update using (public.owns_project(project_id));
create policy "unit: owner deletes"        on public.units for delete using (public.owns_project(project_id));

-- מה שהציבור רואה
create or replace view public.public_projects with (security_invoker = false) as
  select pr.id, pr.name, pr.city, pr.hood, pr.address, pr.delivery, pr.description, pr.photos, pr.approved_at, pr.updated_at,
         p.company, (p.premium_until is not null and p.premium_until >= current_date) as premium
  from public.projects pr join public.profiles p on p.id = pr.owner_id
  where pr.status = 'approved';
create or replace view public.public_units with (security_invoker = false) as
  select u.id, u.project_id, u.building, u.number, u.floor, u.rooms, u.sqm, u.outdoor_sqm, u.outdoor_type, u.direction, u.price, u.status, u.plan, u.updated_at
  from public.units u join public.projects pr on pr.id = u.project_id
  where pr.status = 'approved';
grant select on public.public_projects, public.public_units to anon, authenticated;
