-- 011: תוכנית דירה במודעה (תמונה שהמפרסם העלה או שרטט באתר). עריכה מחזירה ל"ממתינה" כמו כל עריכה.
alter table public.listings add column if not exists plan text check (plan is null or plan ~ '^https://');

-- התצוגה הציבורית: העמודה החדשה בסוף (כך ש-replace עובד)
create or replace view public.public_listings with (security_invoker = false) as
  select l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags, l.description, l.photos,
         l.approved_at, l.updated_at,
         (p.premium_until is not null and p.premium_until >= current_date) as premium,
         p.role as owner_role,
         case when p.role in ('broker', 'developer') then p.company end as company,
         case when p.role = 'broker' then p.license_no end as broker_license,
         l.video,
         l.plan
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.status = 'approved';
grant select on public.public_listings to anon, authenticated;
