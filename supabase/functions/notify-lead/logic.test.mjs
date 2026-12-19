// בדיקות לתוכן המייל על פנייה מיזם — רצות בלי שרת: node supabase/functions/notify-lead/logic.test.mjs
import assert from 'node:assert/strict';
import { esc, oneLine, isEmail, isPhone, replyTo, parseRecipients, failStatus, orderedFields, leadSubject, leadEmail, STATUS_MAX } from './logic.js';

const data = {
  subject: 'NexIL — בקשת הצעת מחיר לפרסום פרויקט',
  'סוג פנייה': 'בקשת הצעת מחיר לפרסום פרויקט',
  'עמוד': 'https://arial02626-hash.github.io/nadlan-plus/#advertise',
  'נשלח': '18.12.2026, 10:00:00',
  'אישר תקנון ופרטיות': 'כן',
  email: 'dev@example.co.il',
  'הודעה': 'שורה ראשונה\nשורה שנייה',
  'טלפון': '050-123 4567',
  'חברה': '',
  'שם': 'דנה',
  'סוג פרסום רצוי': 'עמוד פרויקט עם טבלת דירות, פרסומת ב-Reels ובין המודעות',
  'מספר יחידות': '120',
  'עיר': 'חולון',
  'שם הפרויקט': 'מגדלי הים',
};

// --- קידוד ---
assert.equal(esc('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
assert.equal(esc(null), '');

// --- כותרת ---
assert.equal(leadSubject(data), 'פנייה מיזם: מגדלי הים (חולון) — NexIL');
const evil = leadSubject({ 'שם הפרויקט': 'א\r\nBcc: x@evil.com\u0000\u202E', 'עיר': 'ב\tג' });
assert.ok(!/[\r\n\u0000\u202E\t]/.test(evil), 'בלי ירידות שורה ותווי בקרה בכותרת');
assert.ok(evil.startsWith('פנייה מיזם: א Bcc: x@evil.com'));
assert.ok(evil.includes('(ב ג)'));
assert.ok(leadSubject({ 'שם הפרויקט': 'ש'.repeat(500), 'עיר': 'ע'.repeat(500) }).length <= 120, 'אורך מוגבל');
assert.equal(leadSubject({}), 'פנייה מיזם: פרויקט ללא שם — NexIL');
assert.equal(leadSubject(null), 'פנייה מיזם: פרויקט ללא שם — NexIL');
assert.equal(oneLine('  a \n\n b  '), 'a b');

// --- מייל ---
assert.ok(isEmail('dev@example.co.il'));
assert.ok(isEmail('first.last+tag@sub.example.com'));
for (const bad of ['', 'a', 'a@b', 'a@b.c', 'a@@b.com', 'a b@c.com', '.a@b.com', 'a.@b.com', 'a..b@c.com', 'a@-b.com', 'a@b-.com',
  'a@b.com\r\nBcc: x@y.com', '"x"@b.com', 'a@b.com,c@d.com', '<a@b.com>', 'a%40@b.com', 'javascript:x@b.com', null, 5, {}]) {
  assert.ok(!isEmail(bad), `לא תקין: ${JSON.stringify(bad)}`);
}
assert.ok(!isEmail('a'.repeat(65) + '@b.com'), 'חלק מקומי עד 64');
assert.equal(replyTo(data), 'dev@example.co.il');
assert.equal(replyTo({ email: 'bad@' }), null);
assert.equal(replyTo({ email: ['dev@example.co.il'] }), null, 'מערך לא מתקבל');
assert.equal(replyTo(null), null);
assert.deepEqual(parseRecipients(' a@b.co.il, bad, A@B.co.il ,c@d.com,'), ['a@b.co.il', 'c@d.com']);
assert.deepEqual(parseRecipients(''), []);

// --- טלפון ---
for (const good of ['050-123 4567', '+972 50 123 4567', '0501234567', '03-1234567']) assert.ok(isPhone(good), good);
for (const bad of ['050123456a', 'tel:0501234567', '12345', '050.123.4567', '+972+50 1234567', '050+1234567', '1'.repeat(16), '050-1234567"><script>', '']) {
  assert.ok(!isPhone(bad), `לא תקין: ${bad}`);
}

// --- סדר השדות ---
const keys = orderedFields(data).map(f => f.key);
assert.deepEqual(keys, ['שם הפרויקט', 'עיר', 'מספר יחידות', 'סוג פרסום רצוי', 'שם', 'טלפון', 'email', 'הודעה', 'נשלח', 'אישר תקנון ופרטיות']);
assert.ok(!keys.includes('subject') && !keys.includes('סוג פנייה') && !keys.includes('עמוד'), 'שדות פנימיים מושמטים');
assert.ok(!keys.includes('חברה'), 'שדה ריק מושמט');
assert.equal(orderedFields(data).find(f => f.key === 'email').label, 'אימייל');
assert.deepEqual(orderedFields(null), []);
assert.deepEqual(orderedFields(['x']), []);
const many = {}; for (let i = 0; i < 50; i++) many['x' + i] = 'v';
assert.equal(orderedFields(many).length, 20, 'עד 20 שדות נוספים');

// --- המייל המלא ---
const m = leadEmail({ data, id: 42, createdAt: '2026-12-18T08:00:00Z', siteUrl: 'https://example.github.io/nadlan/' });
assert.equal(m.subject, 'פנייה מיזם: מגדלי הים (חולון) — NexIL');
assert.equal(m.replyTo, 'dev@example.co.il');
assert.ok(m.html.includes('dir="rtl"'));
assert.ok(m.html.includes('href="https://example.github.io/nadlan/admin.html"'));
assert.ok(m.html.includes('href="tel:0501234567"'));
assert.ok(m.html.includes('href="mailto:dev@example.co.il"'));
assert.ok(m.html.includes('שורה ראשונה<br>שורה שנייה'));
assert.ok(m.html.includes('פנייה מס׳ 42'));
assert.ok(m.html.includes('ישירות ליזם'));
assert.ok(m.text.includes('שם הפרויקט: מגדלי הים'));
assert.ok(m.text.includes('ללוח המנהל: https://example.github.io/nadlan/admin.html'));
assert.ok(m.html.indexOf('מגדלי הים') < m.html.indexOf('דנה'), 'פרטי הפרויקט לפני פרטי הקשר');
assert.ok(!/₪|מחיר:/.test(m.html), 'בלי מחירים');

const x = leadEmail({
  data: { 'שם הפרויקט': '<script>alert(1)</script>', 'טלפון': 'javascript:alert(1)', email: 'x@y.com"><img src=x>', '<b>key</b>': '<i>v</i>' },
  id: '1; drop', createdAt: 'not a date', siteUrl: 'javascript:alert(1)',
});
assert.ok(!x.html.includes('<script>') && !x.html.includes('<img') && !x.html.includes('<b>key') && !x.html.includes('<i>v'), 'הכול מקודד');
assert.ok(x.html.includes('&lt;script&gt;'));
assert.ok(!x.html.includes('href="tel:') && !x.html.includes('href="mailto:'), 'בלי קישור לטלפון/מייל לא תקינים');
assert.ok(!x.html.includes('javascript:alert(1)/admin'), 'כתובת אתר לא תקינה לא נכנסת לקישור');
assert.ok(x.html.includes('href="https://arial02626-hash.github.io/nadlan-plus/admin.html"'), 'ברירת מחדל לכתובת האתר');
assert.equal(x.replyTo, null);
assert.ok(x.html.includes('לא תגיע ליזם'));
assert.ok(!x.html.includes('פנייה מס׳'), 'מספר פנייה לא תקין לא מוצג');
assert.ok(!/[\r\n]/.test(x.subject));

// --- סטטוס כישלון ---
assert.equal(failStatus(403, 'You can only send testing emails to your own email address'), 'לא נשלח: 403 You can only send testing emails to your own email address');
assert.ok(failStatus(500, 'z'.repeat(1000)).length <= STATUS_MAX);
assert.ok(!/[\r\n]/.test(failStatus(422, 'a\r\nb')));

console.log('notify-lead: כל הבדיקות עברו');
