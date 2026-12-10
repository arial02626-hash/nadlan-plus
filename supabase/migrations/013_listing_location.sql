-- 013: מיקום על המפה למודעת נכס (אריאל, 10.12.2026: "מיקום מדויק למודעות של משתמשים")
-- המפרסם מחפש כתובת או גורר סיכה. loc_exact=false = "רק אזור משוער": האתר שומר נקודה מעוגלת (~300 מ׳),
-- כך שגם בשרת אין את המיקום המדויק. בלי מיקום (מודעות ישנות) — האתר ממשיך להציג מיקום משוער לפי העיר.
alter table public.listings add column if not exists lat double precision check (lat is null or lat between 29 and 34);
alter table public.listings add column if not exists lng double precision check (lng is null or lng between 34 and 36.5);
alter table public.listings add column if not exists loc_exact boolean not null default false;

create or replace view public.public_listings with (security_invoker = false) as
  select l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags, l.description, l.photos,
         l.approved_at, l.updated_at,
         (p.premium_until is not null and p.premium_until >= current_date) as premium,
         p.role as owner_role,
         case when p.role in ('broker', 'developer') then p.company end as company,
         case when p.role = 'broker' then p.license_no end as broker_license,
         l.video,
         l.plan,
         l.lat, l.lng, l.loc_exact
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.status = 'approved';
grant select on public.public_listings to anon, authenticated;
