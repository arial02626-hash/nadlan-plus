// בדיקות להחלטה ולתוכן המייל — רצות בלי שרת: node supabase/functions/notify-message/logic.test.mjs
import assert from 'node:assert/strict';
import { shouldAlert, alertEmail } from './logic.js';

const conv = { id: 1, buyer_id: 'b', seller_id: 's', title: 'מגדלי הבדיקה', kind: 'project' };
const rec = { id: 's', email: 's@example.com', email_alerts: true };
const now = Date.parse('2026-12-07T10:00:00Z');
const ok = (x, r) => assert.equal(shouldAlert(x).reason, r);

ok({ conv, senderId: 'b', recipient: rec, now }, 'ok');
ok({ conv: null, senderId: 'b', recipient: rec, now }, 'no conversation');
ok({ conv, senderId: 'x', recipient: rec, now }, 'sender not in conversation');
ok({ conv, senderId: 'b', recipient: { ...rec, email_alerts: false }, now }, 'alerts off');
ok({ conv, senderId: 'b', recipient: { ...rec, email: null }, now }, 'no email');
ok({ conv, senderId: 'b', recipient: rec, lastSentAt: '2026-12-07T09:50:00Z', now }, 'throttled');      // לפני 10 דקות
ok({ conv, senderId: 'b', recipient: rec, lastSentAt: '2026-12-07T09:40:00Z', now }, 'ok');             // לפני 20 דקות

const m = alertEmail({ senderName: 'קונה <script>', title: 'דירה "טובה"', kind: 'home', siteUrl: 'https://example.github.io/nadlan/', toSeller: true });
assert.ok(m.subject.includes('קונה'));
assert.ok(m.html.includes('dir="rtl"'));
assert.ok(!m.html.includes('<script>'), 'שם השולח מקודד ולא מוכנס כקוד');
assert.ok(m.html.includes('https://example.github.io/nadlan/#account'));
assert.ok(m.html.includes('הנכס שלך'));
assert.ok(alertEmail({ senderName: 'יזם', title: 'x', kind: 'car', siteUrl: 'https://a.b', toSeller: false }).text.includes('ענה/תה לך על הרכב'));
console.log('notify-message: כל הבדיקות עברו');
