-- =====================================================================
-- נדלן+ — שינוי 10: הקשחת הרשאות פונקציות (בעקבות בדיקת האבטחה של Supabase, 7.12.2026)
-- =====================================================================
-- פונקציות טריגר: לא נקראות מבחוץ בכלל (טריגרים רצים בלי הרשאת EXECUTE)
revoke execute on function public.guard_listing(), public.guard_profile(), public.handle_new_user(), public.touch_conversation(), public.touch_unit(), public.guard_message() from public, anon, authenticated;
-- פעולות של משתמש מחובר בלבד
revoke execute on function public.cancel_fc(), public.resume_fc(), public.start_fc_trial(), public.cancel_subscription(), public.resume_subscription(), public.start_trial(text),
  public.start_conversation(text, bigint), public.conversation_names(bigint[]), public.in_conversation(bigint), public.owns_project(bigint) from public, anon;
grant execute on function public.cancel_fc(), public.resume_fc(), public.start_fc_trial(), public.cancel_subscription(), public.resume_subscription(), public.start_trial(text),
  public.start_conversation(text, bigint), public.conversation_names(bigint[]), public.in_conversation(bigint), public.owns_project(bigint) to authenticated;
-- נשארים פתוחים בכוונה:
--  * is_admin, has_fc_access — מחזירות רק true/false על המשתמש עצמו; מדיניות הקריאה הציבורית של פרסומות משתמשת ב-is_admin
--  * התצוגות public_* (security definer) — בכוונה: חושפות רק מודעות מאושרות ורק עמודות בטוחות, בלי owner_id / סיבות דחייה
--  * alert_log בלי policy — בכוונה: רק פונקציית השרת (service role) כותבת וקוראת
