// פונקציית שרת (Supabase Edge Function): מייל התראה כשמגיעה הודעה חדשה
// מופעלת על ידי Database Webhook על הוספת שורה לטבלה messages (הוראות: supabase/README.md)
// סודות (Edge Functions ← Secrets) — לעולם לא בקוד ולא באתר:
//   RESEND_API_KEY   מפתח שליחה מ-Resend
//   ALERT_FROM       כתובת השולח, למשל "NexIL <alerts@your-domain.co.il>" (דומיין מאומת ב-Resend)
//   SITE_URL         כתובת האתר
//   WEBHOOK_SECRET   מחרוזת אקראית; אותה מחרוזת נשים בכותרת x-webhook-secret של ה-Webhook
// SUPABASE_URL ו-SUPABASE_SERVICE_ROLE_KEY קיימים אוטומטית בפונקציות של Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { shouldAlert, alertEmail } from './logic.js';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) return new Response('forbidden', { status: 403 });
  let payload;
  try { payload = await req.json(); } catch { return new Response('bad json', { status: 400 }); }
  const msg = payload && payload.type === 'INSERT' && payload.table === 'messages' ? payload.record : null;
  if (!msg) return Response.json({ skipped: 'not a new message' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: conv } = await db.from('conversations').select('*').eq('id', msg.conversation_id).maybeSingle();
  const recipientId = conv && (msg.sender_id === conv.buyer_id ? conv.seller_id : conv.buyer_id);
  const [{ data: prof }, { data: sender }, { data: last }] = await Promise.all([
    db.from('profiles').select('id, email_alerts').eq('id', recipientId).maybeSingle(),
    db.from('profiles').select('full_name, company').eq('id', msg.sender_id).maybeSingle(),
    db.from('alert_log').select('sent_at').eq('conversation_id', msg.conversation_id).eq('recipient_id', recipientId).order('sent_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  let email: string | null = null;
  if (prof) { const { data } = await db.auth.admin.getUserById(prof.id); email = data && data.user ? data.user.email ?? null : null; }

  const d = shouldAlert({ conv, senderId: msg.sender_id, recipient: prof && { ...prof, email }, lastSentAt: last && last.sent_at });
  if (!d.send) return Response.json({ skipped: d.reason });

  const mail = alertEmail({ senderName: (sender && (sender.company || sender.full_name)) || 'משתמש', title: conv.title, kind: conv.kind, siteUrl: Deno.env.get('SITE_URL') || '', toSeller: recipientId === conv.seller_id });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: Deno.env.get('ALERT_FROM'), to: [email], subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!r.ok) { console.error('resend failed', r.status, await r.text()); return Response.json({ error: 'send failed' }, { status: 502 }); }
  await db.from('alert_log').insert({ conversation_id: conv.id, recipient_id: recipientId });
  return Response.json({ sent: true });
});
