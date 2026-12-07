-- =====================================================================
-- נדלן+ — שינוי 6: התראה במייל על הודעה חדשה
-- להריץ אחרי 001–005.
--   * כל משתמש בוחר בפרופיל אם לקבל התראות (ברירת מחדל: כן)
--   * השליחה עצמה בפונקציית שרת: supabase/functions/notify-message
--   * לא שולחים יותר ממייל אחד לשיחה בכל 15 דקות (כדי לא להציף)
--   * המייל לא כולל את תוכן ההודעה — רק "יש לך הודעה חדשה" וקישור לאתר
-- =====================================================================

alter table public.profiles add column if not exists email_alerts boolean not null default true;

-- יומן מיילים שנשלחו (לשמירה על הקצב). רק השרת כותב וקורא — אין גישה מהאתר
create table if not exists public.alert_log (
  id              bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations (id) on delete cascade,
  recipient_id    uuid not null references public.profiles (id) on delete cascade,
  sent_at         timestamptz not null default now()
);
create index if not exists alert_log_idx on public.alert_log (conversation_id, recipient_id, sent_at desc);
alter table public.alert_log enable row level security;   -- בלי policies: האתר לא רואה, רק פונקציית השרת (service role)
