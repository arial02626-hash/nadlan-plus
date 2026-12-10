-- 014: מחיקת תמונה/סרטון מהאחסון דורשת גם הרשאת קריאה (Supabase Storage מאתר את הקובץ לפני המחיקה).
-- בלי זה מחיקה "מצליחה" אבל לא מוחקת כלום (נמצא בבדיקה מול השרת, 10.12.2026).
-- הקריאה מוגבלת לתיקייה של המשתמש עצמו או למנהל; הצפייה הציבורית בתמונות ממשיכה דרך הקישור הציבורי של ה-bucket.
create policy "photos: read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'listing-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "videos: read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'listing-videos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
