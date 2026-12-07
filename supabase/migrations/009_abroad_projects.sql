-- =====================================================================
-- נדלן+ — שינוי 9: פרויקטים בחו״ל (מדינה ומטבע לכל פרויקט)
-- להריץ אחרי 001–008. יזם בוחר מדינה ומטבע בטופס הפרויקט; האישור כמו בכל פרויקט.
-- =====================================================================
alter table public.projects add column if not exists country  text not null default 'IL' check (country ~ '^[A-Z]{2}$');
alter table public.projects add column if not exists currency text not null default 'ILS' check (currency in ('ILS', 'EUR', 'USD', 'AED', 'GBP'));
create index if not exists projects_country_idx on public.projects (country) where status = 'approved';

-- התצוגה הציבורית: העמודות החדשות נוספות בסוף
create or replace view public.public_projects with (security_invoker = false) as
  select pr.id, pr.name, pr.city, pr.hood, pr.address, pr.delivery, pr.description, pr.photos, pr.approved_at, pr.updated_at,
         p.company, (p.premium_until is not null and p.premium_until >= current_date) as premium,
         pr.country, pr.currency
  from public.projects pr join public.profiles p on p.id = pr.owner_id
  where pr.status = 'approved';
grant select on public.public_projects to anon, authenticated;
