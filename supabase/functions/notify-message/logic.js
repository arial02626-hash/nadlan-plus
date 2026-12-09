// ההחלטה אם לשלוח מייל, ותוכן המייל — בנפרד מהשרת, כדי שאפשר יהיה לבדוק בלי שרת (logic.test.mjs)
export const THROTTLE_MIN = 15;

/** האם לשלוח התראה? מחזיר { send, reason } */
export function shouldAlert({ conv, senderId, recipient, lastSentAt, now = Date.now() }) {
  if (!conv) return { send: false, reason: 'no conversation' };
  if (![conv.buyer_id, conv.seller_id].includes(senderId)) return { send: false, reason: 'sender not in conversation' };
  if (!recipient) return { send: false, reason: 'no recipient' };
  if (recipient.email_alerts === false) return { send: false, reason: 'alerts off' };
  if (!recipient.email) return { send: false, reason: 'no email' };
  if (lastSentAt && now - new Date(lastSentAt).getTime() < THROTTLE_MIN * 60000) return { send: false, reason: 'throttled' };
  return { send: true, reason: 'ok' };
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** תוכן המייל. בכוונה בלי תוכן ההודעה — רק מי, על מה, וקישור */
export function alertEmail({ senderName, title, kind, siteUrl, toSeller }) {
  const what = { home: 'הנכס', car: 'הרכב', project: 'הפרויקט' }[kind] || 'המודעה';
  const link = `${siteUrl.replace(/\/$/, '')}/#account`;
  const subject = `הודעה חדשה מ${senderName} — NexIL`;
  const lead = toSeller ? `${esc(senderName)} שלח/ה לך הודעה על ${what} שלך: <b>${esc(title)}</b>` : `${esc(senderName)} ענה/תה לך על ${what}: <b>${esc(title)}</b>`;
  const html = `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#F5F1EC;font-family:Arial,Helvetica,sans-serif;color:#2B2326">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px;text-align:right">
<p style="margin:0 0 6px;font-size:20px;font-weight:bold;color:#9B5470">NexIL</p>
<p style="margin:0 0 18px;font-size:16px;line-height:1.6">${lead}</p>
<p style="margin:0 0 22px"><a href="${esc(link)}" style="display:inline-block;background:#9B5470;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">לקריאה ולתשובה</a></p>
<p style="margin:0;font-size:12px;color:#6E6068;line-height:1.6">מטעמי פרטיות תוכן ההודעה לא נשלח במייל. לא רוצים התראות? אפשר לכבות אותן ב"החשבון שלי" ← הפרופיל.</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${toSeller ? `${senderName} שלח/ה לך הודעה על ${what} שלך` : `${senderName} ענה/תה לך על ${what}`}: ${title}\nלקריאה ולתשובה: ${link}\n\nלכיבוי התראות: "החשבון שלי" ← הפרופיל.`;
  return { subject, html, text };
}
