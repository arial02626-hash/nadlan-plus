/* =====================================================================
   מסמכים משפטיים באתר = אותם קבצים שב-docs/legal (מקור אחד, בלי שתי גרסאות)
   - נטענים ברקע אחרי שהעמוד עולה, מומרים מ-Markdown פשוט ל-HTML, ומחליפים את הנוסח המקוצר ב-LEGAL (app3.js).
   - אם אין רשת / הקובץ לא נטען — נשאר הנוסח המקוצר שבקוד.
   - {{op.name}} וכו' מוחלפים בפרטי המפעיל מ-CONFIG.operator (app1.js).
   ===================================================================== */
const LEGAL_FILES = { terms: 'תקנון_שימוש.md', privacy: 'מדיניות_פרטיות.md', security: 'הסכם_אבטחת_מידע.md', access: 'הצהרת_נגישות.md' };
function opToken(k) {
  const o = CONFIG.operator || {}, miss = '(יעודכן בקרוב)';
  if (k === 'phoneLine') return o.phone ? `, טלפון ${o.phone}` : '';
  if (k === 'phoneOr') return o.phone ? ` או בטלפון ${o.phone}` : '';
  if (k === 'id') return o.id ? `עוסק מס׳ ${o.id}` : miss;
  return o[k] || miss;
}
function mdToHtml(md) {
  const inline = s => escH(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/(https?:\/\/[^\s<)]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const o = CONFIG.operator || {}; if (!o.address) md = md.replace(/(, | · )\{\{op\.address\}\}/g, ''); md = md.replace(/^.*\{\{op\.(address|phone)\}\}.*\n?/gm, m => (/op\.address/.test(m) ? o.address : o.phone) ? m : '');
  const out = [], lines = md.replace(/\{\{op\.(\w+)\}\}/g, (_, k) => opToken(k)).split('\n');
  let list = null, table = null;
  const flush = () => { if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; } if (table) { out.push(`<div class="cp-wrap"><table class="legal-t">${table.map((r, i) => `<tr>${r.map(c => i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`); table = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    if (/^\|.*\|$/.test(l)) { if (/^\|[\s\-:|]+\|$/.test(l)) continue; if (list) flush(); (table = table || []).push(l.slice(1, -1).split('|').map(c => c.trim())); continue; }
    if (/^[-*] /.test(l)) { if (table) flush(); (list = list || []).push(`<li>${inline(l.slice(2))}</li>`); continue; }
    flush();
    if (!l || l === '---') continue;
    if (/^# /.test(l)) continue;                                     // הכותרת הראשית כבר בכותרת החלון
    if (/^#{2,3} /.test(l)) { out.push(`<h4>${inline(l.replace(/^#+ /, ''))}</h4>`); continue; }
    if (/^> /.test(l)) { out.push(`<p class="sm">${inline(l.slice(2))}</p>`); continue; }
    out.push(`<p>${inline(l)}</p>`);
  }
  flush(); return out.join('');
}
const legalJobs = {};   // מסמך → טעינה אחת. טעינה שנכשלה נמחקת, ומנסים שוב בפתיחה הבאה של המסמך
function loadLegal(k) {
  if (!LEGAL_FILES[k] || !LEGAL[k]) return Promise.resolve();
  return legalJobs[k] || (legalJobs[k] = (async () => {
    const r = await fetch('docs/legal/' + encodeURIComponent(LEGAL_FILES[k]), { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = mdToHtml(await r.text()); if (html.length <= 400) throw new Error('short');
    LEGAL[k][1] = html;
    const box = $(`.legal[data-doc="${k}"]`, dlgBody); if (box) box.innerHTML = html;   // נפתח מקישור ישיר (?doc=terms) לפני שהמסמך הגיע
  })().catch(() => { delete legalJobs[k]; }));   // נשאר התקציר שב-app3.js
}
function loadLegalDocs() { return Promise.all(Object.keys(LEGAL_FILES).map(loadLegal)); }
function initLegalDocs() { (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => loadLegalDocs(), { timeout: 4000 }); }
