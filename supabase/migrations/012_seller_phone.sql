-- 012: טלפון המוכר במודעה (אריאל, 9.12.2026: "צ'אט עם המוכר ומספר טלפון — גם לנדל״ן גם לרכב")
-- המפרסם בוחר אם להציג את הטלפון (show_phone, ברירת מחדל: כן). המספר לא נמצא בתצוגות הציבוריות:
-- הוא נשלף רק בלחיצה על "הצגת מספר טלפון", דרך הפונקציה listing_phone, ורק למודעה מאושרת.

alter table public.listings     add column if not exists show_phone boolean not null default true;
alter table public.car_listings add column if not exists show_phone boolean not null default true;

create or replace function public.listing_phone(p_kind text, p_id bigint)
returns text language sql stable security definer set search_path = public as $$
  select p.phone from public.profiles p
  where p.id = case p_kind
      when 'home'    then (select owner_id from public.listings     where id = p_id and status = 'approved' and show_phone)
      when 'car'     then (select owner_id from public.car_listings where id = p_id and status = 'approved' and show_phone)
      when 'project' then (select owner_id from public.projects     where id = p_id and status = 'approved')
    end
    and coalesce(p.phone, '') <> '';
$$;
revoke all on function public.listing_phone(text, bigint) from public;
grant execute on function public.listing_phone(text, bigint) to anon, authenticated;
