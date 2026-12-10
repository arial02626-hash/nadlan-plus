-- 017: מיקום על המפה במודעת רכב (אריאל, 10.12.2026). משוער = נקודה מעוגלת ל-0.003° (המדויק לא נשמר).
alter table public.car_listings
  add column lat double precision check (lat is null or lat between 29 and 34),
  add column lng double precision check (lng is null or lng between 34 and 36.5),
  add column loc_exact boolean not null default false;
create or replace view public.public_car_listings with (security_invoker = false) as
  select c.id, c.make, c.model, c.year, c.hand, c.km, c.price, c.city, c.body, c.fuel, c.gear, c.plate, c.description, c.photos, c.video, c.approved_at, c.updated_at,
    p.premium_until is not null and p.premium_until >= current_date as premium,
    p.role as owner_role,
    case when p.role = any (array['dealer', 'broker', 'developer']) then p.company else null end as company,
    c.lat, c.lng, c.loc_exact
  from public.car_listings c join public.profiles p on p.id = c.owner_id
  where c.status = 'approved';
