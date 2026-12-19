-- חבילה 10 (18.12.2026): טופס ליזמים — בקשת הצעת מחיר לפרסום פרויקט (leads.type = 'project_ad').
-- הפנייה נשמרת ב-public.leads, ומסד הנתונים קורא לבד לפונקציית השרת notify-lead, ששולחת מייל למנהל.
-- הצעת המחיר נשלחת בידי בעל האתר, לא אוטומטית: אין כאן שום מחיר ושום מייל ליזם.
-- ההרצה לא מוחקת שום נתון ולא משנה שום מפתח קיים. אפשר להריץ שוב.

-- ===== 1. מצב המייל לכל פנייה =====
-- notify_status: null = פנייה שאינה של יזם (או מלפני חבילה 10), 'queued' = בתור למייל, 'sending' = נשלח עכשיו,
--   'sent' = נשלח מייל למנהל, כל טקסט אחר = סיבה קצרה בעברית למה לא נשלח. כותבים אותו רק הטריגר והפונקציה.
alter table public.leads add column if not exists notified_at timestamptz;
alter table public.leads add column if not exists notify_status text
  constraint leads_notify_status_len check (char_length(notify_status) <= 200);
-- לספירת המכסה: רק פניות יזמים שנשלחו לטיפול (בלי אלה שמעל המכסה). כך הספירה קוראת לכל היותר 30 שורות מהאינדקס,
-- גם כשמגיעות המון פניות בבת אחת.
create index if not exists leads_project_ad_dispatch_idx on public.leads (created_at)
  where type = 'project_ad' and notify_status is not null and notify_status not like 'לא נשלח: מעל המכסה%';

-- ===== 2. הרשאות: גולש רק שולח פנייה; מנהל רק קורא ומסמן "טופל" =====
-- חוקי ה-RLS נשארים כמו שהם ("leads: anyone sends" / "admin reads" / "admin updates").
-- כאן רק מצמצמים את הרשאות הטבלה (ברירת המחדל של Supabase נותנת הכול ל-anon ול-authenticated):
-- * anon, authenticated: הוספה רק של type ו-data. handled מקבל את ברירת המחדל false (וכך עובר את החוק
--   with check (handled = false)), ואת notified_at / notify_status גולש לא יכול לכתוב (רק הטריגר והפונקציה) — אי אפשר לזייף "נשלח".
--   האתר מוסיף בלי .select() (בלי RETURNING), לכן לא צריך הרשאת קריאה ל-anon.
-- * authenticated: קריאה של כל העמודות (ה-RLS מגביל למנהל), ועדכון רק של handled.
--   update({ handled }).eq('id', id) צריך גם קריאה של id — כלול בהרשאת הקריאה.
-- * בלי מחיקה, בלי TRUNCATE ובלי שאר ההרשאות. service_role (פונקציות השרת) לא משתנה.
revoke all on public.leads from anon, authenticated;
revoke all (id, type, data, handled, created_at, notified_at, notify_status) on public.leads from anon, authenticated;
grant insert (type, data) on public.leads to anon, authenticated;
grant select on public.leads to authenticated;
grant update (handled) on public.leads to authenticated;

-- ===== 3. מפתח סודי בין מסד הנתונים לפונקציה notify-lead (מוצפן ב-Vault; לא באתר ולא בקוד) =====
create extension if not exists supabase_vault;
select vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'lead_mail_key', 'NexIL: leads trigger -> notify-lead')
where not exists (select 1 from vault.secrets where name = 'lead_mail_key');
create or replace function public.lead_mail_key_ok(p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'lead_mail_key' and decrypted_secret = p_key)
$$;
revoke execute on function public.lead_mail_key_ok(text) from public, anon, authenticated;
grant execute on function public.lead_mail_key_ok(text) to service_role;

-- ===== 4. פנייה חדשה מיזם ← תור למייל, עם מכסה =====
-- הטריגר רץ לפני השמירה (BEFORE INSERT): נועל לזמן הטרנזקציה (כדי ששתי פניות בו-זמנית לא יעקפו את המכסה)
-- וסופר כמה פניות יזמים נשלחו לטיפול בשעה וביממה האחרונות.
-- * מתחת למכסה (10 בשעה, 30 ביממה): notify_status = 'queued' ובקשה לפונקציה notify-lead דרך pg_net.
-- * מעל המכסה: הפנייה נשמרת ומופיעה בלוח המנהל, בלי מייל ובלי קריאה לפונקציה
--   (הגנה מהצפה, וגם מהמכסה היומית של Resend שמשותפת עם מיילי הכניסה).
-- pg_net שולח את הבקשה רק אחרי שהשמירה הצליחה; אם השמירה בוטלה — גם הבקשה בטלה.
-- תקלה בתור נרשמת בסטטוס ובאזהרה בלבד: שמירת הפנייה אף פעם לא נכשלת בגלל המייל.
create extension if not exists pg_net with schema extensions;
create or replace function public.leads_dispatch()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n_hour int; n_day int;
begin
  perform pg_advisory_xact_lock(hashtext('nexil:leads_dispatch'));
  select count(*) filter (where x.created_at > now() - interval '1 hour'), count(*)
    into n_hour, n_day
    from (select l.created_at from public.leads l
           where l.type = 'project_ad' and l.notify_status is not null
             and l.notify_status not like 'לא נשלח: מעל המכסה%'
             and l.created_at > now() - interval '24 hours'
           order by l.created_at desc limit 30) x;   -- לכל היותר 30 שורות: מספיק כדי לדעת אם עברנו את המכסה
  if n_hour >= 10 or n_day >= 30 then
    new.notify_status := 'לא נשלח: מעל המכסה (10 בשעה, 30 ביממה). הפנייה נשמרה';
    return new;
  end if;
  new.notify_status := 'queued';
  begin
    perform net.http_post(
      url := 'https://lyuyfhlyxaiqfeairjwe.supabase.co/functions/v1/notify-lead',
      body := jsonb_build_object('id', new.id),
      params := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-lead-key', (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'lead_mail_key')),
      timeout_milliseconds := 15000);
  exception when others then
    new.notify_status := 'לא נשלח: תקלה בתור השליחה';
    raise warning 'leads_dispatch: lead % not queued: %', new.id, sqlerrm;
  end;
  return new;
end $$;
revoke execute on function public.leads_dispatch() from public, anon, authenticated;
drop trigger if exists leads_dispatch on public.leads;
create trigger leads_dispatch before insert on public.leads
  for each row when (new.type = 'project_ad') execute function public.leads_dispatch();
