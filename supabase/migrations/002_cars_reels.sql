-- =====================================================================
-- נדלן+ — שינוי 2: מקום פרסום במדור רכב, וסרטון קצר למודעה (ל-Reels באפליקציה)
-- להריץ אחרי 001_init.sql (SQL Editor ← הדבקה ← Run).
-- =====================================================================

-- מקום פרסום חדש: מדור רכב
alter table public.ads drop constraint if exists ads_slot_check;
alter table public.ads add constraint ads_slot_check check (slot in ('listings', 'mortgage', 'lawyer', 'abroad', 'cars'));

-- סרטון קצר למודעה (כתובת בקובץ האחסון). עריכה שלו מחזירה את המודעה ל"ממתינה", כמו כל עריכה
alter table public.listings add column if not exists video text check (video is null or video ~ '^https://');

-- התצוגה הציבורית צריכה לכלול את הסרטון (העמודה החדשה נוספת בסוף, כך ש-replace עובד)
create or replace view public.public_listings with (security_invoker = false) as
  select l.id, l.mode, l.sub, l.kind, l.city, l.hood, l.street, l.price, l.rooms, l.sqm, l.floor, l.tags, l.description, l.photos,
         l.approved_at, l.updated_at,
         (p.premium_until is not null and p.premium_until >= current_date) as premium,
         p.role as owner_role,
         case when p.role in ('broker', 'developer') then p.company end as company,
         case when p.role = 'broker' then p.license_no end as broker_license,
         l.video
  from public.listings l join public.profiles p on p.id = l.owner_id
  where l.status = 'approved';
grant select on public.public_listings to anon, authenticated;

-- אחסון סרטונים: תיקייה לכל משתמש, עד 50MB לסרטון, רק וידאו.
-- שימו לב: סרטונים תופסים הרבה מקום. בחבילה החינמית יש 1GB אחסון לכל הפרויקט — לבדוק לפני שפותחים לציבור.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-videos', 'listing-videos', true, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;
create policy "videos: upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "videos: delete own or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-videos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
