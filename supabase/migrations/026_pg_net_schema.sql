-- חבילה 6 (17.12.2026): pg_net הותקן ב-public ב-025; לפי ההמלצה של Supabase מעבירים אותו לסכמה extensions.
-- הפונקציות שלו (net.http_post) נשארות בסכמה net, ולכן המשימה nexil-expire ממשיכה לעבוד בלי שינוי.
drop extension if exists pg_net;
create extension if not exists pg_net with schema extensions;
