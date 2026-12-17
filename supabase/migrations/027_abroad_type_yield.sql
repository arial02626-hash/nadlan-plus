-- =====================================================================
-- NexIL - 027: abroad projects - property type and developer's expected yield (package 8)
-- Run after 001-026. Both columns are optional (nullable). The yield is the developer's own claim,
-- shown on the site as "תשואה צפויה לפי היזם" - not a figure we check.
-- No data is changed or deleted.
-- =====================================================================
begin;

alter table public.projects add column if not exists prop_type text
  check (prop_type is null or prop_type in ('apartment', 'studio', 'penthouse', 'villa', 'mixed'));
alter table public.projects add column if not exists exp_yield numeric(4,1)
  check (exp_yield is null or (exp_yield >= 0 and exp_yield <= 30));

-- anon reads only listed columns (022): add the new ones
grant select (prop_type, exp_yield) on public.projects to anon;

-- public view: same columns and order as 022, new columns at the end
create or replace view public.public_projects with (security_invoker = on) as
 select pr.id, pr.name, pr.city, pr.hood, pr.address, pr.delivery, pr.description, pr.photos,
    pr.approved_at, pr.updated_at, o.company, o.premium, pr.country, pr.currency,
    pr.prop_type, pr.exp_yield
   from public.projects pr cross join lateral public.owner_card(pr.owner_id) o
  where pr.status = 'approved';
grant select on public.public_projects to anon, authenticated;

commit;
