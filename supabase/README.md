# חיבור NexIL לשרת (Supabase) — ביום שעולים לאוויר

עד שמחברים, האתר עובד ב**מצב הדגמה**: הרשמה, מודעות ופרסומות נשמרים רק בדפדפן של מי שמשתמש. אחרי החיבור הכול נשמר בשרת ומשותף לכל הגולשים.

## מה צריך להחליט קודם
בחשבון Supabase (ARIEL CO.) יש כבר 2 פרויקטים פעילים — המקסימום בחבילה החינמית. אחת משלוש:
1. להשהות (Pause) אחד מהפרויקטים הקיימים, ולפתוח פרויקט חינמי חדש ל-NexIL.
2. לשדרג לחבילה בתשלום (Pro). לבדוק מחיר עדכני ב-supabase.com/pricing לפני.
3. לא מומלץ: להכניס את NexIL לפרויקט קיים (המשתמשים והנתונים יתערבבו).

## צעדים (Claude Code יכול לעשות את רובם, באישורך)
1. **פרויקט חדש** בשם `nadlan-plus`, אזור `eu-central-1` (פרנקפורט, הקרוב לישראל).
2. **מסד הנתונים:** להריץ את `supabase/migrations/001_init.sql` ואחריו את `002_cars_reels.sql` ואת `003_car_listings.sql` ואת `004_projects_units.sql` ואת `005_messages.sql` ואת `006_message_alerts.sql` ואת `007_subscriptions.sql` ואת `008_foreclosure_access.sql` ואת `009_abroad_projects.sql` (בסדר הזה) (SQL Editor ← הדבקה ← Run). הקובץ השני מוסיף סרטונים ל-Reels ומקום פרסום ברכב. סרטונים תופסים הרבה אחסון — לבדוק את מגבלת האחסון בחבילה לפני שפותחים לציבור.
3. **כתובת ומפתח:** Project Settings ← API: להעתיק את **Project URL** ואת **Publishable key** (מתחיל ב-`sb_publishable_`) אל `src/app1.js`:
   ```js
   supabase: { url: 'https://xxxx.supabase.co', key: 'sb_publishable_...' },
   ```
   המפתח הזה ציבורי ומיועד לדפדפן. **לעולם לא** להכניס לאתר את ה-secret / service_role key.
4. **כתובות מותרות לכניסה:** Authentication ← URL Configuration: ב-Site URL לשים את כתובת האתר, וב-Redirect URLs להוסיף את כתובת האתר עם `#account` בסוף.
5. **מיילים של כניסה:** שירות המיילים המובנה של Supabase מוגבל בכמות לשעה, ולפי התיעוד שולח לכל כתובת רק אחרי חיבור שירות מייל חיצוני (Custom SMTP). לפני שפותחים להרשמה לציבור: לחבר שירות מייל (Authentication ← Emails ← SMTP Settings). זה יכול לעלות כסף — לבדוק לפני.
6. **להפוך את עצמך למנהל:** להירשם באתר עם המייל שלך, ואז להריץ ב-SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'המייל-שלך');
   ```
7. **לבנות ולהעלות:** `python src/build.py`, ולהעלות ל-GitHub.

## כניסה עם Google (להפעלה פעם אחת)
1. ב-https://console.cloud.google.com: פרויקט חדש ← APIs & Services ← OAuth consent screen (External, שם האפליקציה "NexIL", מייל תמיכה) ← Credentials ← Create credentials ← OAuth client ID ← Web application.
2. ב-Authorized redirect URIs להוסיף: `https://lyuyfhlyxaiqfeairjwe.supabase.co/auth/v1/callback`
3. להעתיק את Client ID ואת Client Secret ← Supabase ← Authentication ← Sign In / Providers ← Google ← להדביק ← Enable. (ה-Secret נשאר רק אצל Supabase, לא באתר.)
4. ב-`src/app1.js` לשנות `google: false` ל-`google: true`, לבנות ולהעלות.

## הגדרות כניסה במייל וסיסמה
- **Authentication ← Sign In / Providers ← Email:** סיסמה מינימלית 8. "Confirm email" דלוק = כל נרשם מאשר את המייל שלו (מומלץ). בלי שירות מייל חיצוני (SMTP) אפשר לשלוח רק כמה מיילים בשעה — לחבר Resend לפני פתיחה לציבור.

## התראות במייל על הודעות חדשות (אחרי שהכול עובד)
דורש שירות מייל. ההמלצה: **Resend** — אותו חשבון משמש גם למיילי הכניסה (דרך SMTP, צעד 5). בחבילה החינמית: 3,000 מיילים בחודש, עד 100 ביום (לבדוק ב-resend.com/pricing לפני). **פתיחת החשבון — רק באישור של אריאל.**
1. ב-Resend: לאמת דומיין שליחה (רשומות DNS אצל רשם הדומיין) וליצור API key.
2. להעלות את הפונקציה: `supabase functions deploy notify-message --no-verify-jwt` (מתוך תיקיית הפרויקט; Claude Code יכול לעשות את זה).
3. Edge Functions ← Secrets: `RESEND_API_KEY`, `ALERT_FROM` (למשל `NexIL <alerts@הדומיין>`), `SITE_URL`, `WEBHOOK_SECRET` (מחרוזת אקראית ארוכה).
4. Database ← Webhooks ← Create: טבלה `messages`, אירוע Insert, סוג HTTP Request, כתובת הפונקציה, כותרת `x-webhook-secret` עם אותה מחרוזת.
5. בדיקה: לשלוח הודעה בין שני חשבונות ולראות שהגיע מייל, ושהודעה שנייה תוך רבע שעה **לא** שולחת מייל נוסף.
בדיקות ההחלטה ותוכן המייל רצות גם בלי שרת: `node supabase/functions/notify-message/logic.test.mjs`.

## מה כבר מוגן במסד הנתונים (לא רק בממשק)
- מודעה חדשה או ערוכה תמיד נכנסת כ"ממתינה" — רק מנהל מאשר. (גם מודעות רכב.)
- משתמש לא יכול להפוך את עצמו למנהל או לתת לעצמו פרימיום.
- הציבור רואה רק מודעות מאושרות ופרסומות מאושרות בתוקף.
- תמונות: כל משתמש מעלה רק לתיקייה שלו, עד 3MB לתמונה, רק תמונות.
- פניות מטפסים: כל אחד שולח, רק מנהל קורא.

## מה לא נבדק עדיין
המנוע של Supabase (`Live` ב-`src/app17.js`) נכתב לפי התיעוד אבל **לא הורץ מול פרויקט אמיתי** — אין עדיין פרויקט. ביום החיבור צריך לעבור על כל התהליך פעם אחת: הרשמה, מודעה עם תמונה, אישור, פרסומת, פנייה.

## מייל על פנייה מיזם — "בקשת הצעת מחיר לפרסום פרויקט" (חבילה 10)
**מה זה עושה:** כשיזם ממלא באתר את הטופס לפרסום פרויקט, הפנייה נשמרת בשרת (בטבלה `leads`, סוג `project_ad`) ומופיעה בלוח המנהל (`admin.html`). מסד הנתונים קורא **לבד** לפונקציית השרת `notify-lead`, והיא שולחת לך מייל עם פרטי הפרויקט ופרטי הקשר. **אין צורך להגדיר Webhook** — זה כבר מחובר (`030_project_leads.sql`).
- **הצעת המחיר נשלחת ממך, לא מהאתר.** האתר לא שולח ליזם שום מחיר ושום מייל. כדי לענות — פשוט להשיב למייל שקיבלת: התשובה תגיע ישירות ליזם.
- בלוח המנהל רואים ליד כל פנייה את מצב המייל: "ממתין", "בשליחה", "נשלח", או "לא נשלח" עם הסיבה (למשל "חסר RESEND_API_KEY").
- הגנה מהצפה: עד 10 מיילים בשעה ו-30 ביממה (נאכף במסד הנתונים). מעבר לזה הפניות עדיין נשמרות ומופיעות בלוח המנהל, רק בלי מייל. כך גם לא נגמרת המכסה היומית של Resend (100 ביום בחינם), שמשותפת עם מיילי הכניסה.

**להפעלת המיילים (פעם אחת):**
0. (נעשה ב-19.12.2026 על ידי Claude Code) הרצת `030_project_leads.sql` ופריסת הפונקציה `notify-lead` בלי JWT. אם תצטרך לפרוס שוב: `supabase functions deploy notify-lead --no-verify-jwt`.
1. ב-Resend (resend.com, החשבון שכבר קיים): **API Keys** ← **Create API key**. שם: `NexIL`. הרשאה: **Sending access**. ← Create ← להעתיק את המפתח (מוצג רק פעם אחת).
2. ב-Supabase (הפרויקט `nadlan-plus`): **Edge Functions** ← **Secrets** ← להוסיף סוד בשם `RESEND_API_KEY` ולהדביק את המפתח ← Save. המפתח נשאר רק אצל Supabase — לא באתר ולא בקוד.
3. בדיקה: לשלוח פנייה בטופס באתר, ולראות שהגיע מייל ושבלוח המנהל כתוב "נשלח". אם אחרי דקה עדיין כתוב "ממתין" — הפונקציה לא פרוסה או שבדיקת ה-JWT שלה דלוקה.

**חשוב — עד שמאמתים דומיין ב-Resend:** Resend שולח רק לכתובת המייל של חשבון ה-Resend עצמו (המייל שאיתו נרשמת ל-Resend). כלומר ההתראות חייבות להגיע לכתובת הזו:
- אם זה אותו מייל שאיתו נכנסת לאתר כמנהל — אין מה לעשות.
- אם לא — להוסיף ב-Secrets את `LEAD_TO` עם המייל של חשבון ה-Resend.

**לא חובה:**
- `LEAD_TO` — לאיזה מייל לשלוח (אפשר כמה, מופרדים בפסיק). בלי זה: למייל של כל מי שמוגדר מנהל באתר.
- `ALERT_FROM` — מאיזו כתובת המייל נשלח, למשל `NexIL <alerts@הדומיין>`. רק **אחרי** אימות דומיין ב-Resend (Domains ← Add domain ← רשומות DNS אצל רשם הדומיין). בלי זה נשלח מ-`NexIL <onboarding@resend.dev>`.
- `SITE_URL` — כתובת האתר לכפתור "ללוח המנהל" (ברירת מחדל: הכתובת הנוכחית ב-GitHub Pages).

פריסת הפונקציה (Claude Code יכול לעשות את זה): `supabase functions deploy notify-lead --no-verify-jwt`. היא מוגנת במפתח סודי מ-Vault ‏(`lead_mail_key`), לכן בלי JWT. בלי `RESEND_API_KEY` היא פשוט לא שולחת ורושמת את הסיבה — שום דבר לא נשבר.
בדיקות תוכן המייל רצות גם בלי שרת: `node supabase/functions/notify-lead/logic.test.mjs`.
