-- 019: דף עסק ציבורי (אפיון 2.md, Pro Suite; אריאל 11.12.2026). ?agency=<slug> — שם, תיאור, רישיון (מתווך), ומזהי המודעות המאושרות.
alter table public.profiles add column if not exists store_slug text unique check (store_slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
  add column if not exists store_about text check (char_length(store_about) <= 500);

create or replace function public.agency_page(p_slug text)
returns json language sql security definer set search_path = public stable as $$
  select json_build_object(
    'name', coalesce(nullif(p.company, ''), p.full_name),
    'person', p.full_name, 'role', p.role::text,
    'license', case when p.role::text = 'broker' then p.license_no end,
    'about', p.store_about,
    'homes', coalesce((select json_agg(l.id) from listings l where l.owner_id = p.id and l.status = 'approved'), '[]'::json),
    'cars', coalesce((select json_agg(c.id) from car_listings c where c.owner_id = p.id and c.status = 'approved'), '[]'::json))
  from profiles p where p.store_slug = lower(p_slug) and p.role::text in ('broker', 'developer', 'dealer', 'admin');
$$;
grant execute on function public.agency_page(text) to anon, authenticated;
