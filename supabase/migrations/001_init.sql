-- =====================================================================
-- נדלן+ — מסד נתונים ראשוני (Supabase / Postgres)
-- להריץ פעם אחת בפרויקט חדש: Supabase ← SQL Editor ← להדביק ← Run
-- או דרך Claude Code (apply_migration).
--
-- עקרונות:
--  * כל מודעה נכנסת כ"ממתינה" ועולה לאתר רק אחרי אישור מנהל (כלל 7 ב-CLAUDE.md)
--  * עריכה של מודעה מאושרת מחזירה אותה לבדיקה
--  * משתמש לא יכול להפוך את עצמו למנהל או לתת לעצמו פרימיום
--  * הציבור רואה רק מודעות מאושרות (דרך public_listings) ופרסומות מאושרות בתוקף
--  * פניות מטפסים: כל אחד יכול לשלוח, רק מנהל יכול לקרוא
-- =====================================================================

-- ---------- פרופילים ----------
create type public.user_role as enum ('owner', 'broker', 'developer', 'admin');

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          public.user_role not null default 'owner',
  full_name     text check (char_length(full_name) <= 80),
  phone         text check (char_length(phone) <= 30),
  company       text check (char_length(company) <= 80),     -- משרד תיווך / חברת יזמות
  license_no    text check (char_length(license_no) <= 20),  -- רישיון תיווך (חובה למתווך)
  premium_until date,                                         -- מנוי פרימיום עד תאריך. רק מנהל משנה
  created_at    timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- פרופיל נוצר אוטומטית בהרשמה. התפקיד מההרשמה — אבל אף פעם לא admin
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data ->> 'role', 'owner');
begin
  if r not in ('owner', 'broker', 'developer') then r := 'owner'; end if;
  insert into public.profiles (id, role, full_name) values (new.id, r::public.user_role, left(new.raw_user_meta_data ->> 'full_name', 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- מי שאינו מנהל לא יכול לשנות לעצמו תפקיד ל-admin או את הפרימיום
create or replace function public.guard_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() ריק = הרצה מ-SQL Editor או מהשרת (לא דרך האתר): מותר הכול
  if auth.uid() is not null and not public.is_admin() then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    new.premium_until := old.premium_until;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();

alter table public.profiles enable row level security;
create policy "profile: read own or admin"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profile: update own or admin" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- ---------- מודעות נכסים ----------
create table public.listings (
  id            bigint generated always as identity primary key,
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  reject_reason text check (char_length(reject_reason) <= 300),
  mode          text not null check (mode in ('buy', 'rent', 'commercial')),
  sub           text check (sub in ('sale', 'rent')),          -- למסחרי: מכירה / השכרה
  kind          text check (char_length(kind) <= 30),          -- משרד / חנות / מחסן…
  city          text not null check (char_length(city) <= 40),
  hood          text check (char_length(hood) <= 60),
  street        text not null check (char_length(street) <= 80),
  price         integer not null check (price > 0 and price < 1000000000),
  rooms         numeric(3, 1) check (rooms > 0 and rooms <= 20),
  sqm           integer check (sqm > 0 and sqm < 100000),
  floor         integer check (floor between -5 and 120),
  tags          text[] not null default '{}',
  description   text check (char_length(description) <= 2000),
  photos        text[] not null default '{}' check (cardinality(photos) <= 12),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  approved_at   timestamptz
);
create index listings_status_idx on public.listings (status, approved_at desc);
create index listings_owner_idx on public.listings (owner_id);

-- כל הוספה או עריכה של מי שאינו מנהל: חוזרת ל"ממתינה" (אלא אם הבעלים מוריד את המודעה)
create or replace function public.guard_listing()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is null or public.is_admin() then
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then new.approved_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending'; new.approved_at := null; new.reject_reason := null;
  elsif new.status = 'removed' then
    null;                                   -- הבעלים מוריד את המודעה
  else
    new.status := 'pending'; new.approved_at := null; new.reject_reason := null; new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
create trigger listings_guard before insert or update on public.listings for each row execute function public.guard_listing();

alter table public.listings enable row level security;
create policy "listing: owner or admin reads" on public.listings for select using (owner_id = auth.uid() or public.is_admin());
create policy "listing: signed-in user adds"  on public.listings for insert to authenticated with check (owner_id = auth.uid());
create policy "listing: owner or admin edits" on public.listings for update using (owner_id = auth.uid() or public.is_admin());
create policy "listing: owner or admin deletes" on public.listings for delete using (owner_id = auth.uid() or public.is_admin());

-- מה שהציבור רואה: רק מאושרות, עם פרטים בטוחים מהפרופיל (פרימיום, רישיון תיווך, משרד)
create or replace view public.public_listings with (security_invoker = false) as
  select l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags, l.description, l.photos,
         l.approved_at, l.updated_at,
         (p.premium_until is not null and p.premium_until >= current_date) as premium,
         p.role as owner_role,
         case when p.role in ('broker', 'developer') then p.company end as company,
         case when p.role = 'broker' then p.license_no end as broker_license
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.status = 'approved';
grant select on public.public_listings to anon, authenticated;

-- ---------- פרסומות ----------
create table public.ads (
  id          bigint generated always as identity primary key,
  slot        text not null check (slot in ('listings', 'mortgage', 'lawyer', 'abroad')),
  field       text check (char_length(field) <= 40),
  advertiser  text not null check (char_length(advertiser) <= 60),
  headline    text not null check (char_length(headline) <= 70),
  text        text check (char_length(text) <= 140),
  cta         text check (char_length(cta) <= 20),
  url         text not null check (url ~ '^https://'),
  image       text check (image is null or image ~ '^https://'),
  disclaimer  text check (char_length(disclaimer) <= 160),
  cities      text[] not null default '{}',
  start_date  date,
  end_date    date,
  approved    boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.ads enable row level security;
create policy "ads: public sees approved & current" on public.ads for select
  using (public.is_admin() or (approved and (start_date is null or start_date <= current_date) and (end_date is null or end_date >= current_date)));
create policy "ads: admin writes" on public.ads for all using (public.is_admin()) with check (public.is_admin());

-- ---------- פניות מטפסים ----------
create table public.leads (
  id         bigint generated always as identity primary key,
  type       text not null check (char_length(type) <= 40),
  data       jsonb not null check (pg_column_size(data) < 8000),
  handled    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;
create policy "leads: anyone sends" on public.leads for insert to anon, authenticated with check (handled = false);
create policy "leads: admin reads"  on public.leads for select using (public.is_admin());
create policy "leads: admin updates" on public.leads for update using (public.is_admin());

-- ---------- תמונות מודעות (Storage) ----------
-- תיקייה לכל משתמש: listing-photos/<user id>/<קובץ>. קריאה ציבורית, העלאה רק לתיקייה של עצמך
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
create policy "photos: upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos: delete own or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- =====================================================================
-- אחרי ההרצה: להפוך את עצמך למנהל (פעם אחת, אחרי שנרשמת באתר):
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'המייל-שלך');
-- =====================================================================
