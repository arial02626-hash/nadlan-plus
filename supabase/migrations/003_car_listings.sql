-- =====================================================================
-- נדלן+ — שינוי 3: מודעות רכב של משתמשים (פרטיים וסוחרים)
-- להריץ אחרי 001 ו-002. אותם כללים כמו בנכסים:
--   * כל מודעה חדשה או ערוכה נכנסת כ"ממתינה" — רק מנהל מאשר
--   * הציבור רואה רק מודעות מאושרות (דרך public_car_listings)
--   * תמונות וסרטונים: אותם מקומות אחסון (listing-photos / listing-videos), תיקייה לכל משתמש
-- =====================================================================

-- תפקיד חדש: סוחר / סוכנות רכב
alter type public.user_role add value if not exists 'dealer';

-- הרשמה: מותר לבחור גם סוחר רכב (אף פעם לא admin)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data ->> 'role', 'owner');
begin
  if r not in ('owner', 'broker', 'developer', 'dealer') then r := 'owner'; end if;
  insert into public.profiles (id, role, full_name) values (new.id, r::public.user_role, left(new.raw_user_meta_data ->> 'full_name', 80));
  return new;
end $$;

create table public.car_listings (
  id            bigint generated always as identity primary key,
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  reject_reason text check (char_length(reject_reason) <= 300),
  make          text not null check (char_length(make) between 1 and 40),
  model         text not null check (char_length(model) between 1 and 60),
  year          integer not null check (year between 1950 and 2100),
  hand          integer check (hand between 0 and 15),
  km            integer check (km between 0 and 3000000),
  price         integer not null check (price > 0 and price < 100000000),
  city          text not null check (char_length(city) <= 40),
  body          text not null default 'family' check (body in ('family', 'suv', 'small', 'ev', 'van')),
  fuel          text check (char_length(fuel) <= 20),
  gear          text check (char_length(gear) <= 20),
  plate         text check (plate ~ '^[0-9]{5,8}$'),           -- מספר רישוי (לא חובה) — כדי שקונים יבדקו במאגר משרד התחבורה
  description   text check (char_length(description) <= 2000),
  photos        text[] not null default '{}' check (cardinality(photos) <= 12),
  video         text check (video is null or video ~ '^https://'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  approved_at   timestamptz
);
create index car_listings_status_idx on public.car_listings (status, approved_at desc);
create index car_listings_owner_idx on public.car_listings (owner_id);

-- אותה פונקציית שמירה כמו בנכסים (guard_listing מ-001): כל עריכה של מי שאינו מנהל חוזרת ל"ממתינה"
create trigger car_listings_guard before insert or update on public.car_listings for each row execute function public.guard_listing();

alter table public.car_listings enable row level security;
create policy "car: owner or admin reads"   on public.car_listings for select using (owner_id = auth.uid() or public.is_admin());
create policy "car: signed-in user adds"    on public.car_listings for insert to authenticated with check (owner_id = auth.uid());
create policy "car: owner or admin edits"   on public.car_listings for update using (owner_id = auth.uid() or public.is_admin());
create policy "car: owner or admin deletes" on public.car_listings for delete using (owner_id = auth.uid() or public.is_admin());

create or replace view public.public_car_listings with (security_invoker = false) as
  select c.id, c.make, c.model, c.year, c.hand, c.km, c.price, c.city, c.body, c.fuel, c.gear, c.plate, c.description, c.photos, c.video,
         c.approved_at, c.updated_at,
         (p.premium_until is not null and p.premium_until >= current_date) as premium,
         p.role as owner_role,
         case when p.role::text in ('dealer', 'broker', 'developer') then p.company end as company
  from public.car_listings c join public.profiles p on p.id = c.owner_id
  where c.status = 'approved';
grant select on public.public_car_listings to anon, authenticated;
