-- חבילה 5: שדה אופציונלי "אזור קהילתי" במודעת נדל"ן (טקסט חופשי, עד 60 תווים).
-- מתאר את האזור בלבד; אין שום סינון או הגבלה של קונים לפי השדה.
-- לא מוחק נתונים ולא משנה הרשאות קיימות.

alter table public.listings
  add column if not exists community text check (community is null or char_length(community) <= 60);

-- גולשים (anon) קוראים רק עמודות ציבוריות (022) — פותחים גם את החדשה
grant select (community) on public.listings to anon;

-- התצוגה הציבורית: אותה הגדרה כמו היום + העמודה החדשה בסוף
create or replace view public.public_listings with (security_invoker = on) as
 select l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags, l.description, l.photos,
    l.approved_at, l.updated_at, o.premium, o.role as owner_role,
    case when o.role = any (array['broker'::user_role, 'developer'::user_role]) then o.company else null::text end as company,
    case when o.role = 'broker'::user_role then o.license_no else null::text end as broker_license,
    l.video, l.plan, l.lat, l.lng, l.loc_exact, l.bumped_at, l.auto_bump_until,
    l.community
   from public.listings l
     cross join lateral public.owner_card(l.owner_id) o(premium, role, company, license_no)
  where l.status = 'approved'::text;
