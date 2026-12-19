// NexIL — מייל למנהל על פנייה חדשה מיזם (טופס "בקשת הצעת מחיר לפרסום פרויקט", leads.type = 'project_ad').
// נקרא מהטריגר leads_dispatch במסד הנתונים (030_project_leads.sql, דרך pg_net) עם הכותרת x-lead-key,
// מפתח שנשמר מוצפן ב-Vault (lead_mail_key). בלי המפתח הנכון: 401 ושום דבר לא קורה.
// פריסה: verify_jwt = false (pg_net שולח בלי JWT; ההגנה היא המפתח).
// הטריגר leads_dispatch מכניס פנייה לתור (notify_status = 'queued', עם מכסה של 10 בשעה ו-30 ביממה). כאן תופסים אותה
// באופן אטומי ('sending'), שולחים, ורושמים את התוצאה: notified_at + 'sent', או סיבה קצרה בעברית. אין מייל ליזם ואין מחירים.
// סודות (Edge Functions ← Secrets) — לא בקוד ולא באתר:
//   RESEND_API_KEY   מפתח שליחה מ-Resend. בלעדיו: לא שולחים, ונרשם 'לא נשלח: חסר RESEND_API_KEY'
//   ALERT_FROM       לא חובה. כתובת השולח אחרי אימות דומיין ב-Resend (ברירת מחדל: NexIL <onboarding@resend.dev>)
//   LEAD_TO          לא חובה. נמענים מופרדים בפסיקים (ברירת מחדל: המייל של כל המנהלים, profiles.role = 'admin')
//   SITE_URL         לא חובה. כתובת האתר, לכפתור "ללוח המנהל"
// SUPABASE_URL ו-SUPABASE_SERVICE_ROLE_KEY קיימים אוטומטית בפונקציות של Supabase.
// לא נרשמים ללוג המפתח ולא פרטים אישיים של הפונה — רק מספר הפנייה וקודי סטטוס.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { leadEmail, isEmail, parseRecipients, failStatus, oneLine, DEFAULT_FROM, DEFAULT_SITE } from './logic.js';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const key = req.headers.get('x-lead-key') ?? '';
  if (!key) return Response.json({ ok: false }, { status: 401 });
  const { data: ok, error: kErr } = await sb.rpc('lead_mail_key_ok', { p_key: key });
  if (kErr) return Response.json({ ok: false, error: 'key check failed' }, { status: 500 });
  if (ok !== true) return Response.json({ ok: false }, { status: 401 });

  let body: { id?: unknown } | null = null;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'bad json' }, { status: 400 }); }
  const id = Number(body && body.id);
  if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ ok: false, error: 'bad id' }, { status: 400 });

  // תפיסה אטומית: רק פנייה שהטריגר הכניס לתור ('queued') עוברת ל-'sending'.
  // קריאה כפולה לאותה פנייה כבר לא תמצא אותה בתור — ולכן לא יישלח מייל כפול.
  const { data: lead, error: lErr } = await sb.from('leads')
    .update({ notify_status: 'sending' }).eq('id', id).eq('type', 'project_ad').eq('notify_status', 'queued')
    .select('id, type, data, created_at').maybeSingle();
  if (lErr) return Response.json({ ok: false, error: 'claim failed' }, { status: 500 });
  if (!lead) return Response.json({ ok: true, skipped: 'not queued' });

  // שמירת התוצאה בפנייה שתפסנו
  const mark = async (status: string, sent = false) => {
    const { error } = await sb.from('leads')
      .update({ notify_status: oneLine(status, 200), ...(sent ? { notified_at: new Date().toISOString() } : {}) })
      .eq('id', id).eq('notify_status', 'sending');
    if (error) console.error('notify-lead', id, 'status update failed', error.code ?? '');
  };

  // המכסה (10 בשעה, 30 ביממה) נאכפת במסד הנתונים לפני השמירה (leads_dispatch ב-030): פנייה מעל המכסה לא מגיעה לכאן.

  // נמענים: LEAD_TO, או המייל של כל המנהלים
  let to: string[] = [];
  const envTo = (Deno.env.get('LEAD_TO') ?? '').trim();
  if (envTo) {
    to = parseRecipients(envTo);
  } else {
    const { data: admins, error: aErr } = await sb.from('profiles').select('id').eq('role', 'admin').limit(10);
    if (aErr) { await mark('לא נשלח: תקלה בקריאת כתובת המנהל'); return Response.json({ ok: false, error: 'admins failed' }, { status: 500 }); }
    for (const a of admins ?? []) {
      const { data } = await sb.auth.admin.getUserById(a.id);
      const e = data?.user?.email ?? '';
      if (isEmail(e) && !to.some((x) => x.toLowerCase() === e.toLowerCase())) to.push(e);
    }
    to = to.slice(0, 5);
  }
  if (!to.length) {
    await mark(envTo ? 'לא נשלח: אין כתובת תקינה ב-LEAD_TO' : 'לא נשלח: לא נמצא מייל של מנהל');
    return Response.json({ ok: true, skipped: 'no recipients' });
  }

  const apiKey = Deno.env.get('RESEND_API_KEY') ?? '';
  if (!apiKey) {
    await mark('לא נשלח: חסר RESEND_API_KEY');
    return Response.json({ ok: true, skipped: 'no RESEND_API_KEY' });
  }

  const mail = leadEmail({ data: lead.data, id: lead.id, createdAt: lead.created_at, siteUrl: Deno.env.get('SITE_URL') || DEFAULT_SITE });
  const payload: Record<string, unknown> = {
    from: Deno.env.get('ALERT_FROM') || DEFAULT_FROM, to, subject: mail.subject, html: mail.html, text: mail.text,
  };
  if (mail.replyTo) payload.reply_to = mail.replyTo;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 10_000);
  let r: Response | undefined;
  try {
    r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ac.signal,
    });
  } catch (e) {
    const timeout = (e as Error)?.name === 'AbortError';
    await mark(timeout ? 'לא נשלח: אין תשובה מ-Resend תוך 10 שניות' : 'לא נשלח: תקלת רשת בפנייה ל-Resend');
    console.error('notify-lead', id, timeout ? 'resend timeout' : 'resend network error');
    return Response.json({ ok: false, error: 'send failed' }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }

  if (!r) return Response.json({ ok: false, error: 'send failed' }, { status: 502 });
  if (r.ok) {
    await r.body?.cancel();
    await mark('sent', true);
    return Response.json({ ok: true, sent: true });
  }
  let msg = '';
  try { const j = await r.json(); msg = String(j?.message ?? j?.name ?? ''); } catch { /* גוף לא JSON */ }
  await mark(failStatus(r.status, msg));
  console.error('notify-lead', id, 'resend failed', r.status);
  return Response.json({ ok: false, error: 'send failed', status: r.status }, { status: 502 });
});
