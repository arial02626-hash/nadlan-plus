// תוכן המייל למנהל על פנייה מיזם (leads.type = 'project_ad') — בנפרד מהשרת, כדי שאפשר יהיה לבדוק בלי שרת (logic.test.mjs).
// כל מה שבתוך leads.data הגיע מגולש אנונימי: כל ערך מקודד, ושום ערך לא נכנס לכותרת או לקישור בלי בדיקה.
export const STATUS_MAX = 200;            // אורך מקסימלי של notify_status (כמו ב-030)
export const DEFAULT_SITE = 'https://arial02626-hash.github.io/nadlan-plus';
export const DEFAULT_FROM = 'NexIL <onboarding@resend.dev>';

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// תווי בקרה ותווי כיווניות (שאפשר לזייף איתם טקסט); ירידת שורה מוחלפת ברווח
const CTRL = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u2028\u2029]+/g;
/** שורה אחת נקייה: בלי ירידות שורה ותווי בקרה, רווחים מכווצים, באורך max */
export function oneLine(v, max = 80) {
  const s = String(v == null ? '' : v).replace(CTRL, ' ').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

const EMAIL_RE = /^[A-Za-z0-9_+-]+(?:\.[A-Za-z0-9_+-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;
/** כתובת מייל תקינה בבדיקה מחמירה (רק אז mailto / reply_to / נמען) */
export function isEmail(v) {
  if (typeof v !== 'string') return false;
  const s = v.trim();
  return s.length <= 254 && s.split('@')[0].length <= 64 && EMAIL_RE.test(s);
}
/** טלפון: רק ספרות, +, - ורווחים, 6–15 ספרות (רק אז tel:) */
export function isPhone(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return false;
  const s = String(v).trim();
  if (s.length > 25 || !/^[0-9+\- ]+$/.test(s)) return false;
  const digits = s.replace(/\D/g, '').length;
  return digits >= 6 && digits <= 15 && s.indexOf('+') <= 0 && s.split('+').length <= 2;
}
/** כתובת לתשובה = המייל של היזם, רק אם תקין */
export function replyTo(data) {
  const e = data && typeof data === 'object' ? data.email : null;
  return isEmail(e) ? e.trim() : null;
}
/** נמענים מ-LEAD_TO (מופרד בפסיקים): רק תקינים, בלי כפילויות, עד 5 */
export function parseRecipients(s) {
  const out = [];
  for (const x of String(s || '').split(',')) {
    const e = x.trim();
    if (isEmail(e) && !out.some(o => o.toLowerCase() === e.toLowerCase())) out.push(e);
  }
  return out.slice(0, 5);
}
/** notify_status קצר לכישלון שליחה: 'לא נשלח: <סטטוס> <הודעה>' עד 200 תווים */
export function failStatus(status, message) {
  return oneLine(`לא נשלח: ${status == null ? '' : status} ${message == null ? '' : message}`, STATUS_MAX);
}

// הסדר במייל: פרטי הפרויקט, אחר כך פרטי הקשר, אחר כך ההודעה. שאר השדות אחריהם.
export const ORDER = ['שם הפרויקט', 'עיר', 'מספר יחידות', 'סוג פרסום רצוי', 'שם', 'חברה', 'טלפון', 'email', 'הודעה'];
const HIDE = new Set(['subject', 'סוג פנייה', 'עמוד']);
const LABEL = { email: 'אימייל' };
const MAX_EXTRA = 20, MAX_VAL = 2000;

function valText(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.map(valText).filter(Boolean).join(', ');
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch { return ''; } }
  return String(v);
}
/** רשימת [שם שדה, ערך] בסדר קבוע; שדות ריקים מושמטים */
export function orderedFields(data) {
  const d = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const out = [];
  const add = k => {
    let v = valText(d[k]).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '').trim();
    if (!v) return;
    if (v.length > MAX_VAL) v = v.slice(0, MAX_VAL) + '…';
    out.push([oneLine(LABEL[k] || k, 60), v, k]);
  };
  ORDER.forEach(k => { if (Object.prototype.hasOwnProperty.call(d, k)) add(k); });
  Object.keys(d).filter(k => !ORDER.includes(k) && !HIDE.has(k)).slice(0, MAX_EXTRA).forEach(add);
  return out.map(([label, value, key]) => ({ key, label, value }));
}

/** כותרת המייל: "פנייה מיזם: <שם הפרויקט> (<עיר>) — NexIL", בלי ירידות שורה ותווי בקרה */
export function leadSubject(data) {
  const d = data && typeof data === 'object' ? data : {};
  const name = oneLine(valText(d['שם הפרויקט']), 60) || 'פרויקט ללא שם';
  const city = oneLine(valText(d['עיר']), 30);
  return oneLine(`פנייה מיזם: ${name}${city ? ` (${city})` : ''} — NexIL`, 120);
}

function siteBase(siteUrl) {
  const s = String(siteUrl || '').trim().replace(/\/+$/, '');
  return /^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(\/[A-Za-z0-9._~\/-]*)?$/.test(s) ? s : DEFAULT_SITE;
}
function whenText(createdAt) {
  const t = createdAt ? new Date(createdAt) : null;
  if (!t || isNaN(t.getTime())) return '';
  try { return t.toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }); }
  catch { return t.toISOString(); }
}

/** המייל למנהל. מחזיר { subject, html, text, replyTo } */
export function leadEmail({ data, id, createdAt, siteUrl }) {
  const subject = leadSubject(data);
  const fields = orderedFields(data);
  const reply = replyTo(data);
  const link = `${siteBase(siteUrl)}/admin.html`;
  const num = Number.isSafeInteger(Number(id)) ? String(Number(id)) : '';
  const when = whenText(createdAt);
  const cell = f => {
    if (f.key === 'טלפון' && isPhone(f.value)) {
      return `<a href="tel:${esc(f.value.replace(/[\s-]/g, ''))}" style="color:#9B5470" dir="ltr">${esc(f.value)}</a>`;
    }
    if (f.key === 'email' && isEmail(f.value)) {
      return `<a href="mailto:${esc(f.value.trim())}" style="color:#9B5470" dir="ltr">${esc(f.value.trim())}</a>`;
    }
    return esc(f.value).replace(/\n/g, '<br>');
  };
  const rows = fields.map(f => `<tr><td style="padding:7px 0 7px 12px;vertical-align:top;color:#6E6068;font-size:13px;white-space:nowrap">${esc(f.label)}</td><td style="padding:7px 0;vertical-align:top;font-size:15px;line-height:1.5">${cell(f)}</td></tr>`).join('\n');
  const replyLine = reply
    ? 'הצעת המחיר נשלחת ממך, לא מהאתר. אפשר פשוט להשיב למייל הזה — התשובה תגיע ישירות ליזם.'
    : 'הצעת המחיר נשלחת ממך, לא מהאתר. לפנייה הזו אין כתובת מייל תקינה, לכן תשובה למייל הזה לא תגיע ליזם — כדאי ליצור קשר בטלפון.';
  const meta = [num && `פנייה מס׳ ${num}`, when && `התקבלה ${when}`].filter(Boolean).join(' · ');
  const html = `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#F5F1EC;font-family:Arial,Helvetica,sans-serif;color:#2B2326">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px;text-align:right" dir="rtl">
<p style="margin:0 0 6px;font-size:20px;font-weight:bold;color:#9B5470">NexIL</p>
<p style="margin:0 0 4px;font-size:17px;font-weight:bold;line-height:1.5">בקשת הצעת מחיר לפרסום פרויקט</p>
${meta ? `<p style="margin:0 0 16px;font-size:12px;color:#6E6068">${esc(meta)}</p>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EFE7E1;margin:0 0 20px">
${rows || '<tr><td style="padding:8px 0;color:#6E6068">(הטופס הגיע בלי פרטים)</td></tr>'}
</table>
<p style="margin:0 0 22px"><a href="${esc(link)}" style="display:inline-block;background:#9B5470;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">ללוח המנהל</a></p>
<p style="margin:0;font-size:12px;color:#6E6068;line-height:1.6">${esc(replyLine)}</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = [
    'בקשת הצעת מחיר לפרסום פרויקט — NexIL',
    meta,
    '',
    ...fields.map(f => `${f.label}: ${f.value}`),
    '',
    `ללוח המנהל: ${link}`,
    '',
    replyLine,
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  return { subject, html, text, replyTo: reply };
}
