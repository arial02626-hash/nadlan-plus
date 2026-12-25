(() => {
'use strict';
const SOCIAL_LINKS = {"facebook": "https://www.facebook.com/profile.php?id=61597513767816", "instagram": "", "tiktok": "", "youtube": "", "linkedin": "", "x": "", "whatsapp": ""};
try { const d = document.getElementById('npPage'); if (d) window.NP_PAGE = JSON.parse(d.textContent); } catch (e) { /* דף בלי הגדרות */ }
document.addEventListener('error', e => { const t = e.target, k = t && t.dataset && t.dataset.err; if (k === 'rm') t.remove(); else if (k === 'hide') t.style.display = 'none'; }, true);
const LANG = /^(en|ar)$/.test(window.NP_LANG) ? window.NP_LANG : 'he';
const LOCALE = { he: 'he-IL', en: 'en-IL', ar: 'ar-IL-u-nu-latn' }[LANG];   // בערבית ספרות 0–9 (כמקובל בישראל)
const DIR = LANG === 'en' ? 'ltr' : 'rtl';
const HE_ONLY = LANG === 'he' ? '' : ' lang="he" dir="rtl" translate="no"';   // טקסט שנשאר בעברית (כתבות, מסמכים משפטיים)
const UC = own => LANG !== 'he' && own ? ' translate="no" dir="auto"' : '';
const I18N = (() => {
const HEB = /[\u0590-\u05FF]/, BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const norm = s => s.replace(/\u00a0/g, ' ').replace(BIDI, '').replace(/\s+/g, ' ').trim();
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-placeholder', 'aria-roledescription', 'aria-valuetext', 'data-title', 'data-tip'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE']);
const debug = /[?&]i18n-debug\b/.test(location.search);
const missing = new Set();
let T = null, PATS = [];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function load(d) {
T = new Map(Object.entries(Object.assign({}, d.cities || {}, d.makers || {}, d.extra || {}, d.t || {})).filter(([, v]) => typeof v === 'string' && v));
PATS = [];
for (const [k, v] of T) {
if (!/\{\d+\}/.test(k)) continue;
const lits = k.split(/\{\d+\}/), order = (k.match(/\{\d+\}/g) || []).map(x => +x.slice(1, -1));
const anchor = lits.reduce((a, b) => b.trim().length > a.length ? b.trim() : a, '');
const hw = lits.join(' ').split(/\s+/).filter(x => HEB.test(x)).length;   // כמה מילים עבריות קבועות בדפוס
PATS.push({ a: anchor, hw, re: new RegExp('^' + lits.map(esc).join('(.*?)') + '$'), order, v });
}
PATS.sort((x, y) => y.a.length - x.a.length);   // הדפוס הספציפי ביותר קודם
}
const one = s => {   // התאמה מלאה; אם לא — בלי סימני פיסוק בסוף, ומחזירים אותם אחרי התרגום
let v = T.get(s); if (v != null) return v;
const core = s.replace(/[\s.,:;!?)]+$/, '');
return core !== s && (v = T.get(core)) != null ? v + s.slice(core.length) : null;
};
function pat(k) {
for (const p of PATS) {
if (p.a && !k.includes(p.a)) continue;
const m = p.re.exec(k); if (!m) continue;
const vals = {}; let bad = false;
p.order.forEach((n, i) => { const g = m[i + 1] || ''; if (!HEB.test(g)) { vals[n] = g; return; }
const v = one(norm(g)) ?? frag(norm(g)) ?? toks(norm(g));
if (v != null) vals[n] = g.match(/^\s*/)[0] + v + g.match(/\s*$/)[0];
else if (p.hw >= 3 && norm(g).split(' ').length <= 6) vals[n] = g;   // שם (שכונה, רחוב, מקום קרוב) בתוך משפט — נשאר בעברית
else bad = true; });
if (bad) continue;   // ערך עברי שלא תורגם בדפוס קצר: הדפוס לא מתאים ("דירה בחיפה" ≠ "דירה {0}")
return p.v.replace(/\{(\d+)\}/g, (x, n) => vals[n] ?? x);
}
return null;
}
const CH = /[\u05D0-\u05EA](?:[\u0590-\u05FF\s"'׳״\-־.,:;?!()/]*[\u0590-\u05FF"'׳״.!?)])?/g;
function seg(c) {   // "טויוטה קורולה היברידית" (יצרן + דגם): הצירוף הארוך ביותר שמוכר, מילה אחר מילה, עד 4 מילים
const w = c.split(' '); if (w.length < 2 || w.length > 4) return null;
const out = [];
for (let i = 0; i < w.length;) {
let j = w.length, v = null;
for (; j > i; j--) if ((v = one(w.slice(i, j).join(' '))) != null) break;
if (v == null) return null;
out.push(v); i = j;
}
return out.join(' ');
}
const NAME = s => s.split(' ').length <= 3;   // ברשימה "שכונה, עיר": שם מקום שלא במילון נשאר בעברית אם השאר מתורגם
const COUNT_W = /^(Rooms?|Floors?|Years?|Days?|Months?|Hours?|Minutes?|Units?|Apartments?|Properties|Property|Listings?|Photos?|Views?|Cars?|Projects?|Offers?|Messages?|Contacts?|Reviews?|Deals?|Results?|Items?|Bumps?)\b/;   // אחרי מספר באות קטנה
function frag(k) {
let ok = true, any = false, keep = 0;
const out = k.replace(CH, (c, at) => {
any = true;
let v = one(c);
if (v == null && /[,;:/–—]/.test(c)) {   // "נווה צדק, תל אביב-יפו" — כל חלק לבד
const parts = c.split(/(\s*[,;:/–—]\s*)/);
let kept = 0;
const tp = parts.map((x, i) => { if (i % 2 || !x.trim()) return x; const y = one(x.trim()) ?? seg(x.trim()); if (y != null) return x.replace(x.trim(), y); if (NAME(x.trim())) { kept++; return x; } return null; });
if (tp.every(x => x != null) && kept < parts.filter((x, i) => !(i % 2) && x.trim()).length) { v = tp.join(''); keep += kept; }
}
if (v == null) v = seg(c);
if (v == null) { ok = false; return c; }
if (/\d\s$/.test(k.slice(0, at))) {   // אחרי מספר: "4 rooms", "4 غرف" (גם "3 rooms, נווה שאנן")
if (LANG === 'en') v = v.replace(COUNT_W, w => w.toLowerCase());
else if (LANG === 'ar') v = v.replace(/^ال(?=\S{2,})/, '');
}
return v;
});
return any && ok && (keep === 0 || k.split(' ').length <= 12) ? out : null;
}
function toks(k) {
const w = k.split(' ');
if (w.filter(x => HEB.test(x)).length > 8) return null;
const out = [];
for (let i = 0; i < w.length;) {
if (!HEB.test(w[i])) { out.push(w[i++]); continue; }
let j = Math.min(w.length, i + 4), v = null;
for (; j > i; j--) if ((v = one(w.slice(i, j).join(' '))) != null) break;
if (v == null) return null;
out.push(v); i = j;
}
return out.join(' ');
}
function tr(s) {
if (LANG === 'he' || !T || s == null) return s;
s = String(s);
if (!HEB.test(s)) return s;
const k = norm(s);
const v = one(k) ?? pat(k) ?? frag(k) ?? toks(k);
if (v == null) { if (!missing.has(k)) { missing.add(k); if (debug) console.warn('[i18n] חסר תרגום:', k); } return s; }
return (s.match(/^\s*/)[0]) + v + (s.match(/\s*$/)[0]);
}
const skipped = el => !!el.closest('[translate="no"],script,style,noscript,code,pre,[contenteditable="true"]');
const mine = new WeakMap();   // מה שהתרגום עצמו כתב — כדי לא לתרגם שוב
function txt(n) {
const v = n.nodeValue;
if (!v || !HEB.test(v) || mine.get(n) === v || (n.parentElement && n.parentElement.tagName === 'TEXTAREA')) return;
const t = (LANG !== 'he' && n.parentElement && n.parentElement.getAttribute('data-' + LANG)) || tr(v);   // מילה עם שני מובנים ("אני" בסרגל / בטופס): data-en / data-ar על האלמנט
if (t !== v) {
const p = n.parentElement;   // <option> בלי value: הערך נשאר בעברית (סינון ושמירה בקוד), רק הטקסט מתורגם
if (p && p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.value);
n.nodeValue = t; mine.set(n, t);
} else if (debug && n.parentElement) n.parentElement.setAttribute('data-i18n-miss', '');
}
const mineA = new WeakMap();
function attr(el, a) {
const v = el.getAttribute(a);
if (!v || !HEB.test(v)) return;
const m = mineA.get(el); if (m && m[a] === v) return;
const t = tr(v); if (t !== v) { el.setAttribute(a, t); (m || mineA.set(el, {}).get(el))[a] = t; }
}
const want = (el, a) => a === 'value' ? el.tagName === 'INPUT' && /^(submit|button|reset)$/.test(el.type)
: a === 'content' ? el.tagName === 'META' && /^(description|og:title|og:description|twitter:title|twitter:description)$/.test(el.getAttribute('name') || el.getAttribute('property') || '')
: ATTRS.includes(a);
function attrs(el) {
for (const a of ATTRS) if (el.hasAttribute(a)) attr(el, a);
if (want(el, 'value')) attr(el, 'value');
if (want(el, 'content')) attr(el, 'content');
}
const filter = { acceptNode: n => n.nodeType === 1 && (SKIP.has(n.tagName) || n.getAttribute('translate') === 'no' || n.isContentEditable) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT };
function walk(root) {
if (!T) return;
if (root.nodeType === 3) { if (root.parentElement && !skipped(root.parentElement)) txt(root); return; }
if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
if (root.nodeType === 1) { if (skipped(root)) return; attrs(root); }
const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, filter);
for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? txt(n) : attrs(n);
}
if (LANG !== 'he') {
new MutationObserver(recs => {
if (!T) return;   // עד שהמילון נטען: מעבר אחד על כל הדף כשהוא מגיע
for (const r of recs) {
if (r.type === 'childList') r.addedNodes.forEach(walk);
else if (r.type === 'characterData') { if (r.target.parentElement && !skipped(r.target.parentElement)) txt(r.target); }
else if (r.target.nodeType === 1 && want(r.target, r.attributeName) && !skipped(r.target)) attr(r.target, r.attributeName);
}
}).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value', 'content']) });
const C = window.confirm.bind(window), P = window.prompt.bind(window), A = window.alert.bind(window);
window.confirm = m => C(tr(m)); window.prompt = (m, d) => P(tr(m), d); window.alert = m => A(tr(m));
[HTMLInputElement, HTMLSelectElement, HTMLTextAreaElement].forEach(K => { const sv = K.prototype.setCustomValidity; K.prototype.setCustomValidity = function (m) { return sv.call(this, tr(m)); }; });
const reveal = () => document.documentElement.classList.remove('i18n-wait');
(window.NP_I18N_P || fetch('i18n/' + LANG + '.json').then(r => r.ok ? r.json() : null).catch(() => null))
.then(d => {
if (d) { load(d); walk(document.documentElement); document.dispatchEvent(new Event('np-i18n-ready')); }
else { const h = document.documentElement; h.lang = 'he'; h.dir = 'rtl'; }   // בלי מילון (בלי רשת / קובץ חסר): האתר בעברית, מימין לשמאל
reveal();
}, () => { const h = document.documentElement; h.lang = 'he'; h.dir = 'rtl'; reveal(); });
if (debug) { const st = document.createElement('style'); st.textContent = '[data-i18n-miss]{outline:2px dashed #d33!important}'; document.head.appendChild(st); }
}
const get = s => T && s != null ? T.get(norm(String(s))) ?? null : null;   // התאמה מלאה בלבד, בלי לרשום כחסר
let REV = null;
const STOP = new Set(['in', 'on', 'at', 'to', 'for', 'of', 'the', 'a', 'an', 'and', 'with', 'from', 'near', 'في', 'من', 'على', 'إلى', 'مع', 'و']);
const rn = s => s.toLowerCase().replace(/[’']/g, '').replace(/[-‐–—]/g, ' ').replace(/[.,:;!?()"״]/g, '').replace(/\s+/g, ' ').trim();
function toHe(q) {
if (LANG === 'he' || !T || !q || HEB.test(q)) return q;
if (!REV) {
REV = new Map();
const add = (e, k) => { if (e.length >= 2 && !STOP.has(e) && !/\d/.test(e) && !REV.has(e)) REV.set(e, k); };
Object.entries({ בית: 'home house بيت منزل', בתים: 'homes houses بيوت منازل', דירה: 'flat', דירות: 'flats', רכב: 'car سيارة', רכבים: 'cars سيارات', וילה: 'villa فيلا', חנות: 'shop store محل', מכירה: 'sale', השכרה: 'rent',
'יד שנייה': 'second_hand pre_owned', משומש: 'used مستعمل مستعملة', חדש: 'new جديد جديدة' })
.forEach(([he, l]) => l.split(' ').forEach(w => add(w.replace('_', ' '), he)));
for (const [k, v] of T) {   // הערים והיצרנים ראשונים במילון, ולכן הם קודמים
if (/\{\d+\}/.test(k) || k.split(' ').length > 3 || !HEB.test(k)) continue;
const e = rn(v); if (!e || e.split(' ').length > 3) continue;
add(e, k);
if (v.includes('-')) add(rn(v.split('-')[0]), k);   // "Tel Aviv-Yafo" → גם "tel aviv"
}
}
const w = q.trim().split(/\s+/), out = [];
for (let i = 0; i < w.length;) {
let j = Math.min(w.length, i + 3), h;
for (; j > i; j--) if ((h = REV.get(rn(w.slice(i, j).join(' ')))) != null) break;
if (j > i) { out.push(h); i = j; } else out.push(w[i++]);
}
return out.join(' ');
}
window.NP_I18N = { lang: LANG, tr, missing, ready: () => !!T };   // לבדיקה מהקונסול
return { tr, get, toHe, lang: LANG, locale: LOCALE, dir: DIR };
})();
function initLangSwitch() {
const btn = document.getElementById('langBtn'), list = document.getElementById('langList');
if (!btn || !list) return;
const cur = document.getElementById('langCur'); if (cur) cur.textContent = { he: 'עב', en: 'EN', ar: 'عر' }[LANG];
list.querySelectorAll('[data-lang]').forEach(a => { if (a.dataset.lang === LANG) a.setAttribute('aria-current', 'true'); });
const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
const place = () => {   // אם אין מקום בצד הרגיל (בטלפון הכפתור קרוב לקצה) — נפתח לצד השני
list.classList.remove('flip');
const b = btn.getBoundingClientRect(), w = list.offsetWidth, vw = document.documentElement.clientWidth;
list.classList.toggle('flip', getComputedStyle(list).direction === 'rtl' ? b.left + w > vw - 8 : b.right - w < 8);
};
btn.addEventListener('click', e => { e.stopPropagation(); const open = list.hidden; list.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open) place(); if (open) (list.querySelector('[aria-current]') || list.querySelector('a')).focus(); });
document.addEventListener('click', e => { if (!list.hidden && !e.target.closest('#langSw')) close(); });
list.addEventListener('keydown', e => {
const as = [...list.querySelectorAll('a')], i = as.indexOf(document.activeElement);
if (e.key === 'Escape') { close(); btn.focus(); }
else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); as[(i + (e.key === 'ArrowDown' ? 1 : as.length - 1)) % as.length].focus(); }
});
list.addEventListener('click', e => {
const a = e.target.closest('[data-lang]'); if (!a) return;
e.preventDefault();
const l = a.dataset.lang;
try { localStorage.setItem('nadlanplus_lang', l); } catch (x) {}
const u = new URL(location.href);
if (/\/(?:(?:index|en|ar)(?:\.html)?)?$/.test(u.pathname)) {   // דף הבית: לכל שפה דף משלו (גם לגוגל ולתצוגה המקדימה בוואטסאפ)
u.searchParams.delete('lang');
u.pathname = u.pathname.replace(/[^/]*$/, '') + { he: '', en: 'en.html', ar: 'ar.html' }[l];
} else u.searchParams.set('lang', l);
location.assign(u.pathname + u.search + u.hash);
});
}
document.addEventListener('DOMContentLoaded', initLangSwitch);
const UNS = id => 'https://images.unsplash.com/photo-' + id;   // תמונות חינמיות מ-Unsplash (רישיון Unsplash: שימוש חופשי, כולל מסחרי)
const CONFIG = {
demoMode: true,        // false = מסתיר את סרגל "גרסת הדגמה" (לכבות רק כשיש נכסים אמיתיים!)
formEndpoint: '',      // מזהה הטופס מ-Formspree (למשל 'xyzabcd' או https://formspree.io/f/xyzabcd). ריק = מצב הדגמה, שום דבר לא נשלח
theme: 'bougainvillea',// ערכת הצבעים: bougainvillea (ורד עתיק) / sea (כחול אפור) / sunset (חול) / indigo (לבנדר)
cityInterval: 7000,    // כל כמה מילישניות מתחלף רקע העיר
supabase: { url: 'https://lyuyfhlyxaiqfeairjwe.supabase.co', key: 'sb_publishable_PxIKeFP7Bk1JKzxwxP2ANQ_WU0gglT0', google: false },   // google: true אחרי שמפעילים את Google ב-Supabase (supabase/README.md)   // שרת ומסד נתונים: כתובת הפרויקט ו-Publishable key מ-Supabase. ריק = מצב הדגמה (הכול נשמר רק בדפדפן)
operator: { name: 'אריאל פרויקטים', id: '318778289', address: '', email: 'nadlanplus777@gmail.com', phone: '' },
pricing: false,   // false = בלי מחירים ומנויים באתר (אריאל, 9.12.2026: "רק בהמשך"). true = עמוד Pro עם מחירים, "המנוי שלי", נעילת כונס נכסים
billing: { provider: '', checkoutUrl: '' },   // חברת הסליקה למנויים (אחרי השוואת ההצעות: docs/השוואת_סליקה.md). ריק = אין תשלום עדיין (בהדגמה: תשלום לדוגמה)
analytics: { provider: '', token: '', code: '' },  // מדידת כניסות בלי עוגיות: 'cloudflare' + token, או 'goatcounter' + code. ריק = כבוי. להפעיל רק באישור, ולעדכן את מדיניות הפרטיות
articlesUrl: 'data/articles.json', // הקובץ שהמערכת היומית מעדכנת. אם הוא לא קיים, מוצגות כתבות לדוגמה
cities: [   // כל המזהים נבדקו מול עמוד התמונה ב-Unsplash (23.11.2026)
{ name: 'תל אביב',  image: UNS('1528791075103-b149f525eb22'), by: 'Dan Gold',          handle: 'danielcgold',    pos: '50% 60%' },
{ name: 'ירושלים',  image: UNS('1614517453351-6c1522fc7a56'), by: 'Raimond Klavins',   handle: 'raimondklavins', pos: '50% 50%' },
{ name: 'חיפה',     image: UNS('1712431729425-f8b2603596a6'), by: 'BehindTheTmuna',    handle: 'behindthetmuna', pos: '50% 50%' },
{ name: 'תל אביב מהים', image: UNS('1652636142954-93119fd21a10'), by: 'Levi Meir Clancy', handle: 'levimeirclancy', pos: '50% 55%' },
{ name: 'תל אביב',  image: UNS('1598087494863-3efcaa241680'), by: 'Shai Pal',          handle: 'shaipal',        pos: '50% 60%' }
],
buildings: [
{ name: 'מגדל מגורים',            image: UNS('1652550118231-3476f5bbe564'), by: 'Levi Meir Clancy', handle: 'levimeirclancy' },
{ name: 'בנייני מגורים',          image: UNS('1605751976085-f6588c6e7db7'), by: 'Guy Tsror',        handle: 'guyts' },
{ name: 'מגדל זכוכית ודקלים',     image: UNS('1670600483696-164eea4972c2'), by: 'Micah Camper',     handle: 'm_camper' }
]
};
const LISTING_PHOTOS = ['1760894492960-5b0a2da0676d', '1675667329644-c57d573f4fa0', '1743349544985-bce683b316cd', '1652550118231-3476f5bbe564',
'1665249934445-1de680641f50', '1605751976085-f6588c6e7db7', '1746517757473-7c88850e539b'].map(UNS);   // מגדל המשרדים הוצא: לא מתאים לדירות
const LISTING_PHOTOS_MORE = ['1784853879843-f3c5aacf2569', '1760235674447-fe0cc115b697', '1545324418-cc1a3fa10c00', '1775733924031-521cd86c69cc', '1624204386084-dd8c05e32226', '1762172453959-38ab954a7aa4',
'1780653503232-8d0bb70550bb', '1612637968894-660373e23b03', '1757524503555-b62633f47670', '1759691555393-60cd5355d840', '1763827513396-5917fc6c84f3', '1773578978637-c9771e7a9913',
'1484154218962-a197022b5858', '1622372738946-62e02505feb3', '1556911220-bff31c812dba', '1512918728675-ed5a9ecdebfd'].map(UNS);
const COMMERCIAL_PHOTOS = ['1758448500688-3ababa93fd67', '1768836180167-6d4a25c421b2', '1765371514743-45bd8e6c0a28', '1479839672679-a46483c0e7c8', '1531973576160-7125cd663d86', '1515263487990-61b07816b324'].map(UNS);
const listingPhoto = l => {   // לפי מקום הנכס בקבוצה שלו (מגורים / מסחרי): יציב, וכל נכס מקבל צילום משלו
const com = nonRes(l.mode), pool = com ? COMMERCIAL_PHOTOS : LISTING_PHOTOS.concat(LISTING_PHOTOS_MORE);
const i = LISTINGS.filter(x => nonRes(x.mode) === com).indexOf(l);
return pool[Math.max(0, i) % pool.length];
};
const UTM = '?utm_source=nadlan_plus&utm_medium=referral';
const imgURL = (base, w, q = 70) => `${base}${base.includes('?') ? '&' : '?'}auto=format&fit=crop&w=${w}&q=${q}`;
const imgSet = (base, ws = [800, 1400, 2200]) => ws.map(w => imgURL(base, w) + ' ' + w + 'w').join(', ');
const creditHTML = c => `צילום: <a href="https://unsplash.com/@${c.handle}${UTM}" target="_blank" rel="noopener">${c.by}</a> ב-<a href="https://unsplash.com/${UTM}" target="_blank" rel="noopener">Unsplash</a>`;
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = new Intl.NumberFormat(LOCALE);   // חבילה 11: מספרים לפי השפה (LOCALE ב-app0.js)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function fmtPrice(n) { const v = nf.format(Math.round(+n || 0)); return LANG === 'en' ? '\u2066₪' + v + '\u2069' : '\u2067' + v + '\u00a0₪\u2069'; }
function short(n) {
if (!(n >= 1e6)) return fmtPrice(n);
const m = (n / 1e6).toFixed(2).replace(/\.?0+$/, '');
return LANG === 'en' ? '\u2066₪' + m + 'M\u2069' : '\u2067' + m + (LANG === 'ar' ? ' مليون' : ' מיליון') + '\u00a0₪\u2069';
}
function pctTxt(v, signed) { const x = +v || 0; return '\u2066' + (signed && x > 0 ? '+' : '') + x + '%\u2069'; }   // 34% ולא %34
function whereTxt(l) { return escH(l.hood && l.hood !== l.city ? l.hood + ', ' + l.city : l.city); }   // בלי "תל אביב, תל אביב" כשאין שכונה
function money(l) { return l.unit === 'month' ? fmtPrice(l.price) : short(l.price); }
function toast(msg) { const t = $('#toast'), d = $$('dialog[open]').pop() || document.body; if (t.parentNode !== d) d.appendChild(t); t.textContent = msg;   /* above an open window */ t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200); }
function dateLabel(d) {
if (d <= 0) return ['עלה היום', 1];
if (d === 1) return ['לפני יום', 1];
if (d === 2) return ['לפני יומיים', 1];
if (d === 3) return ['לפני 3 ימים', 1];
if (d <= 14) return ['עודכן השבוע', 0];
return ['עודכן החודש', 0];
}
const LISTINGS = [
{ id: 'b1', mode: 'buy', street: 'רחוב פלורנטין 14', hood: 'פלורנטין', city: 'תל אביב-יפו', price: 2850000, rooms: 3, sqm: 72, floor: 3, days: 0, tags: ['מעלית', 'משופץ', 'ממ״ד'], match: 94, lat: 32.0575, lng: 34.7700, demand: 88, deal: -6, drop: 4 },
{ id: 'b2', premium: 1, mode: 'buy', street: 'רחוב שבזי 21', hood: 'נווה צדק', city: 'תל אביב-יפו', price: 6400000, rooms: 4, sqm: 105, floor: 2, days: 1, tags: ['מרפסת', 'חניה'], match: 81, lat: 32.0608, lng: 34.7648, demand: 79, deal: 3 },
{ id: 'b3', mode: 'buy', street: 'רחוב ארלוזורוב 88', hood: 'הצפון הישן', city: 'תל אביב-יפו', price: 4950000, rooms: 4, sqm: 98, floor: 4, days: 2, tags: ['מעלית', 'ממ״ד', 'בניין חדש'], match: 89, lat: 32.0900, lng: 34.7790, demand: 92, deal: -4 },
{ id: 'b4', mode: 'buy', street: 'רחוב איינשטיין 40', hood: 'רמת אביב', city: 'תל אביב-יפו', price: 5800000, rooms: 5, sqm: 130, floor: 6, days: 5, tags: ['מעלית', 'נוף', 'חניה'], match: 77, lat: 32.1133, lng: 34.7915, demand: 64, deal: 1 },
{ id: 'b5', mode: 'buy', street: 'רחוב ז׳בוטינסקי 56', hood: 'הבורסה', city: 'רמת גן', price: 2450000, rooms: 3, sqm: 78, floor: 5, days: 9, tags: ['מעלית', 'ממ״ד'], match: 91, lat: 32.0840, lng: 34.8030, demand: 71, deal: -8, drop: 3 },
{ id: 'b6', mode: 'buy', kind: 'דירת גן', street: 'רחוב כצנלסון 19', hood: 'גבעתיים', city: 'גבעתיים', price: 3600000, rooms: 4, sqm: 100, floor: 1, days: 20, tags: ['חצר', 'משופץ'], match: 86, lat: 32.0710, lng: 34.8100, demand: 58, deal: -2, drop: 5 },
{ id: 'b7', premium: 1, mode: 'buy', kind: 'גג / פנטהאוז', street: 'רחוב המעפילים 7', hood: 'הרצליה פיתוח', city: 'הרצליה', price: 7200000, rooms: 5, sqm: 150, floor: 8, days: 3, tags: ['נוף לים', 'חניה', 'בניין חדש'], match: 72, lat: 32.1650, lng: 34.8000, demand: 83, deal: 5 },
{ id: 'b8', mode: 'buy', street: 'רחוב בלפור 33', hood: 'מרכז', city: 'בת ים', price: 2050000, rooms: 3, sqm: 70, floor: 2, days: 1, tags: ['קרוב לים', 'משופץ'], match: 83, lat: 32.0170, lng: 34.7500, demand: 52, deal: -9 },
{ id: 'b9', mode: 'buy', street: 'רחוב סוקולוב 12', hood: 'מרכז', city: 'חולון', price: 2750000, rooms: 4, sqm: 95, floor: 3, days: 12, tags: ['מעלית', 'ממ״ד'], match: 88, lat: 32.0110, lng: 34.7745, demand: 49, deal: -5 },
{ id: 'b10', mode: 'buy', kind: 'בית פרטי / קוטג׳', street: 'רחוב הנרקיס 4', hood: 'נווה עמל', city: 'הרצליה', price: 6900000, rooms: 6, sqm: 210, days: 6, tags: ['חצר', 'חניה', 'ממ״ד'], match: 79, lat: 32.1700, lng: 34.8420, demand: 66, deal: -3 },
{ id: 'b11', mode: 'buy', kind: 'דו משפחתי', street: 'רחוב הדקל 11', hood: 'נאות אפקה', city: 'חולון', price: 4300000, rooms: 5, sqm: 170, days: 11, tags: ['חצר', 'מרפסת'], match: 74, lat: 32.0200, lng: 34.7900, demand: 55, deal: -1 },
{ id: 'r1', mode: 'rent', unit: 'month', street: 'רחוב שינקין 32', hood: 'לב העיר', city: 'תל אביב-יפו', price: 7800, rooms: 3, sqm: 65, floor: 2, days: 0, tags: ['מרוהטת חלקית', 'מזגן', 'כניסה מיידית'], match: 92, lat: 32.0634, lng: 34.7716, demand: 90, deal: -3 },
{ id: 'r2', premium: 1, mode: 'rent', unit: 'month', street: 'שדרות רוטשילד 41', hood: 'לב העיר', city: 'תל אביב-יפו', price: 11500, rooms: 3, sqm: 85, floor: 4, days: 2, tags: ['מעלית', 'מרפסת'], match: 80, lat: 32.0646, lng: 34.7745, demand: 95, deal: 4 },
{ id: 'r3', mode: 'rent', unit: 'month', street: 'רחוב דיזנגוף 150', hood: 'לב העיר', city: 'תל אביב-יפו', price: 6400, rooms: 2, sqm: 50, floor: 3, days: 7, tags: ['משופצת', 'מזגן'], match: 87, lat: 32.0794, lng: 34.7740, demand: 84, deal: -5 },
{ id: 'r4', mode: 'rent', unit: 'month', street: 'רחוב הרואה 9', hood: 'הבורסה', city: 'רמת גן', price: 8900, rooms: 4, sqm: 100, floor: 7, days: 1, tags: ['ממ״ד', 'חניה', 'מעלית'], match: 85, lat: 32.0840, lng: 34.8030, demand: 68, deal: -2 },
{ id: 'r5', mode: 'rent', unit: 'month', street: 'רחוב פינס 5', hood: 'נווה צדק', city: 'תל אביב-יפו', price: 10200, rooms: 3, sqm: 70, floor: 1, days: 16, tags: ['חצר', 'מעוצבת'], match: 76, lat: 32.0608, lng: 34.7648, demand: 77, deal: 6 },
{ id: 'r6', mode: 'rent', unit: 'month', street: 'רחוב ויצמן 22', hood: 'גבעתיים', city: 'גבעתיים', price: 6900, rooms: 3, sqm: 80, floor: 2, days: 4, tags: ['ממ״ד', 'מרפסת'], match: 90, lat: 32.0710, lng: 34.8100, demand: 55, deal: -7 },
{ id: 'r7', mode: 'rent', unit: 'month', street: 'רחוב וולפסון 8', hood: 'פלורנטין', city: 'תל אביב-יפו', price: 5900, rooms: 2, sqm: 48, floor: 3, days: 0, tags: ['מרוהטת', 'כניסה מיידית'], match: 88, lat: 32.0560, lng: 34.7716, demand: 86, deal: -4 },
{ id: 'bz1', mode: 'business', kind: 'מסעדה / בית קפה', street: 'רחוב אבן גבירול 70', hood: 'לב העיר', city: 'תל אביב-יפו', price: 780000, sqm: 90, days: 2, tags: ['ציוד מלא', 'רישיון עסק', 'פעיל 6 שנים'], lat: 32.0820, lng: 34.7815, demand: 70, deal: 0 },
{ id: 'bz2', mode: 'business', kind: 'יופי וטיפוח', street: 'רחוב ביאליק 30', hood: 'מרכז', city: 'רמת גן', price: 240000, sqm: 55, days: 5, tags: ['קהל לקוחות קבוע', 'שכירות נמוכה'], lat: 32.0830, lng: 34.8140, demand: 52, deal: 0 },
{ id: 'bz3', mode: 'business', kind: 'זכיינות', street: 'רחוב סוקולוב 40', hood: 'מרכז', city: 'הרצליה', price: 1150000, sqm: 120, days: 9, tags: ['זכיינות ארצית', 'הדרכה מהרשת'], lat: 32.1640, lng: 34.8450, demand: 61, deal: 0 },
{ id: 'cr1', premium: 1, mode: 'commercial', sub: 'rent', unit: 'month', kind: 'משרד', street: 'שדרות רוטשילד 22', hood: 'לב העיר', city: 'תל אביב-יפו', price: 18500, sqm: 120, floor: 5, days: 0, tags: ['מיזוג מרכזי', 'חניה', 'מעלית'], match: 90, lat: 32.0640, lng: 34.7738, demand: 80, deal: -3 },
{ id: 'cr2', mode: 'commercial', sub: 'rent', unit: 'month', kind: 'משרד', street: 'רחוב אבא הלל 3', hood: 'הבורסה', city: 'רמת גן', price: 12900, sqm: 85, floor: 11, days: 3, tags: ['מעלית', 'נוף'], match: 84, lat: 32.0828, lng: 34.8046, demand: 66, deal: -6 },
{ id: 'cr3', mode: 'commercial', sub: 'rent', unit: 'month', kind: 'חנות', street: 'רחוב דיזנגוף 90', hood: 'לב העיר', city: 'תל אביב-יפו', price: 24000, sqm: 60, floor: 0, days: 8, tags: ['חזית לרחוב', 'מדרכה רחבה'], match: 78, lat: 32.0788, lng: 34.7735, demand: 91, deal: 4 },
{ id: 'cr4', mode: 'commercial', sub: 'rent', unit: 'month', kind: 'מחסן', street: 'אזור התעשייה', hood: 'חולון', city: 'חולון', price: 31000, sqm: 450, floor: 0, days: 15, tags: ['רמפת העמסה', 'גובה 7 מ׳'], match: 82, lat: 32.0140, lng: 34.7800, demand: 45, deal: -8 },
{ id: 'cs1', mode: 'commercial', sub: 'sale', kind: 'משרד', street: 'רחוב המדע 5', hood: 'הרצליה פיתוח', city: 'הרצליה', price: 5900000, sqm: 200, floor: 4, days: 4, tags: ['חניות', 'מיזוג מרכזי'], match: 79, lat: 32.1640, lng: 34.8030, demand: 61, deal: 2 },
{ id: 'cs2', mode: 'commercial', sub: 'sale', kind: 'חנות', street: 'רחוב יפת 60', hood: 'יפו', city: 'תל אביב-יפו', price: 3100000, sqm: 75, floor: 0, days: 10, tags: ['חזית רחבה', 'תיירות'], match: 83, lat: 32.0510, lng: 34.7500, demand: 74, deal: -5 }
];
const RANGES = {
buy:    { price: [0, 8e6, 50000],  size: [30, 250, 5] },
rent:   { price: [0, 20000, 250],  size: [20, 200, 5] },
c_rent: { price: [0, 40000, 500],  size: [20, 500, 10] },
c_sale: { price: [0, 10e6, 100000], size: [20, 500, 10] },
biz:    { price: [0, 5e6, 25000],   size: [0, 500, 10] }
};
const HOME_KINDS = ['דירה', 'דירת גן', 'גג / פנטהאוז', 'דופלקס', 'טריפלקס', 'סטודיו / לופט', 'יחידת דיור', 'בית פרטי / קוטג׳', 'דו משפחתי', 'משק / נחלה', 'מגרש', 'דיור מוגן', 'בניין מגורים', 'יחידת נופש', 'מרתף', 'משק עזר', 'קבוצת רכישה', 'מחסן', 'חניה', 'כללי'];
const COM_KINDS = ['משרד', 'חנות', 'מחסן', 'אולם תצוגה', 'קליניקה', 'מבנה תעשייה', 'לוגיסטיקה', 'חלל עבודה משותף', 'מסעדה / בית קפה', 'מגרש מסחרי', 'חניון', 'בניין משרדים', 'מלון / אירוח', 'קרקע חקלאית', 'אחר'];
const BIZ_KINDS = ['מסעדה / בית קפה', 'חנות / קמעונאות', 'מזון ומשקאות', 'יופי וטיפוח', 'כושר וספורט', 'שירותים ומשרד', 'תעשייה וייצור', 'הסעות ותחבורה', 'חינוך וחוגים', 'אונליין / אינטרנט', 'זכיינות', 'אחר'];
const NO_ROOMS = ['מגרש', 'מחסן', 'חניה'], NO_FLOOR = ['בית פרטי / קוטג׳', 'דו משפחתי', 'משק / נחלה', 'משק עזר', 'מגרש', 'בניין מגורים', 'חניה'];
const nonRes = m => m === 'commercial' || m === 'business';
const kindsFor = m => m === 'commercial' ? COM_KINDS : m === 'business' ? BIZ_KINDS : HOME_KINDS;
const kindOf = l => l.kind || (nonRes(l.mode) ? 'אחר' : 'דירה');
const PLACES = [
{ t: 'city', n: 'תל אביב-יפו', s: 'עיר', c: 1840 }, { t: 'city', n: 'רמת גן', s: 'עיר', c: 640 },
{ t: 'city', n: 'גבעתיים', s: 'עיר', c: 310 }, { t: 'city', n: 'הרצליה', s: 'עיר', c: 420 },
{ t: 'city', n: 'חולון', s: 'עיר', c: 380 }, { t: 'city', n: 'בת ים', s: 'עיר', c: 290 },
{ t: 'city', n: 'ירושלים', s: 'עיר', c: 1260 }, { t: 'city', n: 'חיפה', s: 'עיר', c: 970 },
{ t: 'hood', n: 'פלורנטין', s: 'שכונה, תל אביב-יפו', c: 212 }, { t: 'hood', n: 'נווה צדק', s: 'שכונה, תל אביב-יפו', c: 96 },
{ t: 'hood', n: 'הצפון הישן', s: 'שכונה, תל אביב-יפו', c: 301 }, { t: 'hood', n: 'רמת אביב', s: 'שכונה, תל אביב-יפו', c: 158 },
{ t: 'hood', n: 'לב העיר', s: 'שכונה, תל אביב-יפו', c: 244 }, { t: 'hood', n: 'הבורסה', s: 'שכונה, רמת גן', c: 87 },
{ t: 'street', n: 'שינקין', s: 'רחוב, תל אביב-יפו', c: 48 }, { t: 'street', n: 'רוטשילד', s: 'רחוב, תל אביב-יפו', c: 63 },
{ t: 'street', n: 'דיזנגוף', s: 'רחוב, תל אביב-יפו', c: 77 }, { t: 'street', n: 'ארלוזורוב', s: 'רחוב, תל אביב-יפו', c: 52 }
];
const ICON = { city: 'ti-building-community', hood: 'ti-map-pin', street: 'ti-road', agent: 'ti-building-store', prj: 'ti-building-skyscraper' };
const S = { commute: null, mode: 'buy', sub: 'rent', kind: '', q: '', price: null, size: null, rooms: new Set(), src: {}, layer: 'price', area: null, fav: new Set(), sort: 'new', limit: 6, favOnly: false, cmp: [] };
const rkey = () => S.mode === 'commercial' ? 'c_' + S.sub : S.mode === 'business' ? 'biz' : S.mode;
function filtered() {
const R = RANGES[rkey()];
const [pl, ph] = S.price || [R.price[0], R.price[1]];
const [sl, sh] = S.size || [R.size[0], R.size[1]];
const sp = S.q.trim() ? smartParse(S.q) : null, toks = sp ? sp.place : [], feats = sp ? sp.feats : [];   // חיפוש חופשי חכם (app33)
const bucket = r => r <= 2 ? '1' : r >= 5 ? '5' : String(Math.floor(r));
return LISTINGS.filter(l => {
if (l.mode !== S.mode) return false;
if (S.mode === 'commercial' && l.sub !== S.sub) return false;
if (S.kind && kindOf(l) !== S.kind) return false;
if (toks.length) { const hay = smartHay(l); if (!toks.every(t => smartTokIn(hay, t.replace(/-/g, ' ')))) return false; }
if (feats.length) { const txt = (l.tags || []).join(' ') + ' ' + (l.description || ''); if (!feats.every(f => f[2].test(txt))) return false; }
if (l.price < pl || (ph < R.price[1] && l.price > ph)) return false;
if (l.sqm && ((sl > R.size[0] && l.sqm < sl) || (sh < R.size[1] && l.sqm > sh))) return false;   // מודעה בלי שטח / קטנה מהמינימום בסרגל — לא נעלמת
if (!nonRes(S.mode) && S.rooms.size && !S.rooms.has(bucket(l.rooms))) return false;
if (S.area && !S.area.contains([l.lat, l.lng])) return false;
if (S.commute && commuteMin(l) > S.commute.max) return false;
if (S.comm && !inCommunity(l, S.comm)) return false;
if (typeof advHomeOk === 'function' && !advHomeOk(l)) return false;   // סינון מתקדם (app34)
return true;
});
}
function blocks(r, o) {
let x = o.x0 ?? -20, out = '';
while (x < (o.x1 ?? 1460)) {
const w = o.wMin + r() * (o.wMax - o.wMin), h = o.hMin + r() * (o.hMax - o.hMin), base = o.base ? o.base(x) : 430;
out += `<rect x="${x.toFixed(0)}" y="${(base - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3"/>`;
x += w + 2 + r() * (o.gap ?? 8);
}
return `<g fill="${o.fill}" opacity="${o.op}">${out}</g>`;
}
function citySVG(i) {
const r = rng(101 + i * 17), pid = 'cw' + (citySVG.n = (citySVG.n || 0) + 1), win = `<pattern id="${pid}" width="14" height="16" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="6" height="7" rx="1.5" fill="#fff" opacity=".55"/></pattern>`;
let g = '';
if (i === 0) { // תל אביב — מגדלים + מגדלי עזריאלי
g += blocks(r, { hMin: 90, hMax: 210, wMin: 38, wMax: 78, fill: 'var(--mint-2)', op: .7 });
g += blocks(r, { hMin: 120, hMax: 290, wMin: 40, wMax: 84, fill: 'var(--mint-3)', op: .6, gap: 14 });
g += `<g style="fill:var(--brand-2)" opacity=".5"><rect x="930" y="110" width="74" height="320" rx="37"/><rect x="1020" y="150" width="78" height="280" rx="4"/><polygon points="1112,430 1112,170 1184,430"/></g>`;
g += `<g fill="url(#${pid})" opacity=".8"><rect x="1020" y="150" width="78" height="280"/><rect x="930" y="110" width="74" height="320"/></g>`;
g += blocks(r, { hMin: 50, hMax: 140, wMin: 44, wMax: 90, fill: 'var(--brand-3)', op: .42, gap: 20 });
} else if (i === 1) { // ירושלים — בתי אבן מדורגים + גשר המיתרים
g += blocks(r, { hMin: 50, hMax: 130, wMin: 54, wMax: 100, fill: 'var(--stone)', op: .8 });
g += blocks(r, { hMin: 40, hMax: 100, wMin: 50, wMax: 96, fill: 'var(--sk1)', op: .75, gap: 4 });
let cren = ''; for (let k = 0; k < 28; k++) cren += `<rect x="${60 + k * 17}" y="316" width="10" height="16"/>`;
g += `<g style="fill:var(--sk2)" opacity=".85"><rect x="60" y="330" width="476" height="100"/>${cren}</g>`;
g += `<g style="fill:var(--sk3)" opacity=".85"><rect x="300" y="268" width="60" height="62"/><path d="M296 268a34 34 0 0 1 68 0z"/><rect x="328" y="226" width="4" height="22"/></g>`;
let cab = ''; for (let k = 0; k <= 9; k++) cab += `<line x1="1030" y1="96" x2="${760 + k * 55}" y2="356"/>`;
for (let k = 1; k <= 7; k++) cab += `<line x1="1030" y1="96" x2="${1030 + k * 42}" y2="356"/>`;
g += `<g style="stroke:var(--brand-2)" stroke-width="1.6" opacity=".55">${cab}</g><g style="fill:var(--brand-2)" opacity=".6"><polygon points="1022,430 1038,430 1033,96 1027,96"/><rect x="740" y="354" width="620" height="9" rx="4"/></g>`;
g += blocks(r, { hMin: 30, hMax: 80, wMin: 56, wMax: 110, fill: 'var(--sk3)', op: .5, gap: 18 });
} else { // חיפה — הכרמל, מדרגות, כיפה, ים ונמל
const pts = [[0, 120], [300, 160], [700, 270], [1100, 360], [1460, 395]];
const slope = x => { for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return 395; };
g += `<path d="M0 430L0 ${pts[0][1] - 10}L300 ${pts[1][1] - 10}L700 ${pts[2][1] - 10}L1100 ${pts[3][1] - 10}L1460 ${pts[4][1] - 10}L1460 430Z" style="fill:var(--sk1)" opacity=".8"/>`;
g += blocks(r, { hMin: 40, hMax: 100, wMin: 40, wMax: 78, fill: 'var(--mint-2)', op: .8, gap: 10, base: x => slope(x) + 6 });
g += blocks(r, { hMin: 24, hMax: 70, wMin: 36, wMax: 70, fill: 'var(--mint-3)', op: .7, gap: 16, base: x => slope(x) + 40 });
g += `<g style="fill:var(--brand-2)" opacity=".65"><rect x="500" y="${slope(530) - 52}" width="64" height="50"/><path d="M496 ${slope(530) - 52}a36 36 0 0 1 72 0z"/></g>`;
g += `<rect x="0" y="392" width="1460" height="40" style="fill:var(--blue-soft)" opacity=".9"/><path d="M0 402q40-10 80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`;
g += `<g style="stroke:var(--brand-2)" stroke-width="5" opacity=".55" fill="none"><path d="M1190 392V300h70M1190 300l-40 40M1330 392V310h70M1330 310l-40 36"/></g>`;
}
return `<svg viewBox="0 0 1440 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>${win}</defs><g class="drift">${g}</g></svg>`;
}
function initCities() {
const host = $('#heroPhotos'), dots = $('#cityDots'), nameEl = $('#cityName'), credEl = $('#heroCredit');
const items = CONFIG.cities, els = [];
function load(i) {                         // טוען תמונה רק כשצריך. אם נכשל, נשאר הציור כרקע
const c = items[i], el = els[i]; if (!c.image || el.dataset.loaded) return;
if (!host.offsetParent || viewOf(location.hash.slice(1)) !== 'home') { if (!load.wait) { load.wait = 1; addEventListener('hashchange', () => setTimeout(() => { if (host.offsetParent) { load(cur); load((cur + 1) % items.length); } }, 60)); } return; }   // חבילה 4: לא טוענים את תמונות הרקע כשדף הבית לא מוצג
el.dataset.loaded = '1';
const img = new Image(); img.alt = ''; img.decoding = 'async'; img.sizes = '100vw'; img.srcset = imgSet(c.image); img.src = imgURL(c.image, 1400);
img.style.objectPosition = c.pos || '50% 50%';
if (i === 0) img.fetchPriority = 'high';
img.addEventListener('load', () => el.classList.add('ready')); img.addEventListener('error', () => el.classList.add('fail'));
el.prepend(img);
}
items.forEach((c, i) => {
const d = document.createElement('div'); d.className = 'city' + (i === 0 ? ' on' : ''); d.innerHTML = citySVG([0, 1, 2, 0, 0][i] || 0);
host.appendChild(d); els.push(d);
const b = document.createElement('button'); b.setAttribute('aria-label', c.name); b.type = 'button';
b.addEventListener('click', () => { show(i); clearInterval(initCities.t); });
dots.appendChild(b);
});
let cur = 0;
function show(i) {
cur = i; load(i); load((i + 1) % items.length);
els.forEach((el, k) => el.classList.toggle('on', k === i));
$$('button', dots).forEach((b, k) => b.setAttribute('aria-current', k === i));
nameEl.textContent = items[i].name; credEl.innerHTML = items[i].by ? creditHTML(items[i]) : '';
}
show(0);
if (!reduce) initCities.t = setInterval(() => show((cur + 1) % items.length), CONFIG.cityInterval);
}
function dualRange(host, onChange) {
host.innerHTML = '<div class="track"><div class="fill"></div></div><input type="range" aria-label="מינימום"><input type="range" aria-label="מקסימום">';
const [a, b] = $$('input', host), fill = $('.fill', host);
function paint(fire = true) {
const lo = Math.min(+a.value, +b.value), hi = Math.max(+a.value, +b.value), p = v => (v - a.min) / (a.max - a.min) * 100;
fill.style.insetInlineStart = p(lo) + '%'; fill.style.insetInlineEnd = (100 - p(hi)) + '%';
if (fire) onChange(lo, hi);
}
a.addEventListener('input', () => paint()); b.addEventListener('input', () => paint());
return { set(min, max, step) { for (const i of [a, b]) { i.min = min; i.max = max; i.step = step; } a.value = min; b.value = max; paint(); },
val(lo, hi) { a.value = lo; b.value = hi; paint(); } };   // חיפוש חופשי (app33) קובע ערכים
}
let rPrice, rSize;
function outFmt(v, max, unit) { return v >= max ? 'ללא הגבלה' : (unit === 'm' ? short(v) : unit === 'mo' ? fmtPrice(v) : nf.format(v)); }
function syncRanges() {
const R = RANGES[rkey()], unit = S.mode === 'buy' || rkey() === 'c_sale' || rkey() === 'biz' ? 'm' : 'mo';
S.price = null; S.size = null;
rPrice.set(...R.price); rSize.set(...R.size);
$('#priceLbl').textContent = unit === 'm' ? 'תקציב (עד)' : 'שכירות חודשית (עד)';
$('#roomsWrap').style.display = nonRes(S.mode) ? 'none' : '';
$('#subWrap').style.display = S.mode === 'commercial' ? '' : 'none';
}
function initSearch() {
const tabs = $('#modeTabs'), pill = $('#tabPill');
pill.style.left = '0';
function movePill() {
const b = $(`button[data-mode="${S.mode}"]`, tabs); if (!b) return;
pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`;
pill.classList.toggle('blue', nonRes(S.mode));
}
initSearch.movePill = movePill;
tabs.addEventListener('click', e => {   // הלשוניות בתוך חלונית הסינון: מה שכבר הוקלד בשדה החיפוש נשאר
const b = e.target.closest('button[data-mode]'); if (!b) return; const v = $('#q').value; setMode(b.dataset.mode); $$('#q, #q2').forEach(i => { i.value = v; });
});
window.addEventListener('resize', movePill);
document.fonts && document.fonts.ready.then(movePill);
document.addEventListener('np-i18n-ready', movePill);   // חבילה 11: אחרי התרגום הרוחב של הלשוניות משתנה
const sub = document.createElement('div'); sub.className = 'full'; sub.id = 'subWrap'; sub.style.display = 'none';
sub.innerHTML = '<div class="lbl"><span>סוג עסקה</span></div><div class="chips"><button class="chip" type="button" data-s="rent" aria-pressed="true">להשכרה</button><button class="chip" type="button" data-s="sale" aria-pressed="false">למכירה</button></div>';
$('.adv-inner').appendChild(sub);
sub.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; S.sub = b.dataset.s; $$('[data-s]', sub).forEach(x => x.setAttribute('aria-pressed', x === b)); S.src = {}; syncRanges(); renderAll(); });
rPrice = dualRange($('#rPrice'), (lo, hi) => { S.price = [lo, hi]; const R = RANGES[rkey()], u = S.mode === 'buy' || rkey() === 'c_sale' || rkey() === 'biz' ? 'm' : 'mo'; $('#priceOut').innerHTML = `<span class="num">${outFmt(lo, 1e12, u)}</span> – ${hi >= R.price[1] ? 'ללא הגבלה' : `<span class="num">${outFmt(hi, R.price[1], u)}</span>`}`; renderAll(); });
rSize = dualRange($('#rSize'), (lo, hi) => { S.size = [lo, hi]; const R = RANGES[rkey()]; $('#sizeOut').textContent = lo + ' – ' + outFmt(hi, R.size[1]); renderAll(); });
$('#rooms').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? S.rooms.add(b.dataset.r) : S.rooms.delete(b.dataset.r); S.src.rooms = 'own'; renderAll(); });
[['#rPrice', 'price'], ['#rSize', 'size']].forEach(([h, k]) => $(h).addEventListener('input', () => { S.src[k] = 'own'; }, true));   // S.src: הגולש קבע בעצמו (own) או שהגיע מהטקסט (text). חיפוש חדש מאפס רק את מה שהגיע מטקסט (smartApply ב-app33)
const tg = $('#advToggle'), adv = $('#adv');
tg.addEventListener('click', () => { const o = adv.classList.toggle('open'); tg.setAttribute('aria-expanded', o); });
const q = $('#q'), box = $('#suggest'); let items = [], sel = -1;
function render(keep) {   // keep: רשימה שהגיעה מאוחר לא מזיזה את מה שכבר נבחר בחיצים
const was = keep === true && sel >= 0 ? items[sel] : null, moved = !!(was && q.getAttribute('aria-activedescendant'));
const v = q.value.trim().replace(/-/g, ' ');
items = (v ? PLACES.filter(p => p.n.replace(/-/g, ' ').includes(v) || p.s.includes(v)) : PLACES.filter(p => [0, 8, 14, 15, 1, 11].includes(PLACES.indexOf(p)))).slice(0, 7);
if (v && LISTS.cities) { const have = new Set(items.map(p => normHe(p.n))); acMatch(LISTS.cities, v, 7).forEach(c => { if (items.length < 8 && !have.has(c.k)) items.push({ t: 'city', n: c.v, s: 'יישוב' }); }); }   // כל היישובים (app48)
if (v.length > 1) items.push(...findBiz(q.value));   // מתווכים, סוכנויות ופרויקטים לפי שם (חבילה 17, app54)
const f = items[0], full = f && normHe(f.n) === normHe(q.value), he = smartNorm(I18N.toHe(v)), words = PRJ_Q.test(he) || CAR_Q.test(he) || he.split(' ').every(w => SMART_STOP.has(w));
sel = v && f && (full || !(words || ['agent', 'prj'].includes(f.t))) ? 0 : -1;   // נבחר מראש רק יישוב או מקום. עסק, פרויקט ומילה כללית ("בית") — רק כשזה השם המלא; אחרת Enter מחפש
if (was) { const k = items.findIndex(p => p.t === was.t && p.n === was.n); if (k >= 0) sel = k; }
if (!items.length) { box.innerHTML = '<li class="foot" role="option" aria-selected="false">לא מצאנו התאמה — אפשר לחפש בכל זאת בטקסט חופשי</li>'; }
else box.innerHTML = items.map((p, i) => `<li role="option" id="sg${i}" data-i="${i}" aria-selected="${i === sel}"><span class="ico"><i class="ti ${ICON[p.t]}"></i></span><span class="t"${UC(p.own)}>${escH(p.n)}<small>${escH(p.s)}</small></span>${p.c != null ? `<span class="cnt">${nf.format(p.c)} נכסים</span>` : ''}</li>`).join('') + (items.some(p => p.c != null) ? '<li class="foot" role="presentation">מספרי הנכסים להמחשה בלבד</li>' : '');
box.classList.add('show'); q.setAttribute('aria-expanded', 'true');
if (moved && sel >= 0) q.setAttribute('aria-activedescendant', 'sg' + sel); else q.removeAttribute('aria-activedescendant');
}
function hide() { box.classList.remove('show'); q.setAttribute('aria-expanded', 'false'); }
function mark() { $$('li[data-i]', box).forEach((li, i) => li.setAttribute('aria-selected', i === sel)); q.setAttribute('aria-activedescendant', sel >= 0 ? 'sg' + sel : ''); }
function pick(i) {
const p = items[i]; if (!p) return; hide();
if (p.t === 'agent' || p.t === 'prj') { q.value = ''; q.blur(); if (p.t === 'agent') openAgency(p.slug); else openProjectPage(p.id); return; }
q.value = p.n; runSearch();
}
const loadBiz = () => bizIndex().then(() => { if (q.value.trim().length > 1 && box.classList.contains('show')) render(true); });
q.addEventListener('input', () => { render(); if (!BIZ_IDX.p) loadBiz(); });   // גם כשהטקסט הגיע מההקלטה הקולית, בלי פוקוס
q.addEventListener('focus', () => { render(); loadBiz(); loadList('cities').then(() => { if (q.value.trim() && box.classList.contains('show')) render(true); }); });
q.addEventListener('keydown', e => {
if (e.key === 'ArrowDown') { e.preventDefault(); if (!box.classList.contains('show')) render(); sel = Math.min(items.length - 1, sel + 1); mark(); }
else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
else if (e.key === 'Enter' && box.classList.contains('show') && sel >= 0 && items[sel]) { e.preventDefault(); pick(sel); }
else if (e.key === 'Escape') hide();
});
box.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
document.addEventListener('click', e => { if (!e.target.closest('.field')) hide(); });
$('#searchForm').addEventListener('submit', async e => {
e.preventDefault(); hide();
if (matchMedia('(max-width:720px)').matches && document.activeElement && document.activeElement.blur) document.activeElement.blur();
if (!await searchByName(q.value.trim())) runSearch();
});
const pop = $('#popular');
['שינקין', 'פלורנטין', 'רמת גן', 'הרצליה'].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.addEventListener('click', () => { q.value = n; runSearch(); }); pop.appendChild(b); });
syncRanges(); fillKindSel();
$('#kindSel')?.addEventListener('change', e => { S.kind = e.target.value; S.limit = 6; renderAll(); });
}
const PRJ_Q = /^ה?פרוי?י?קט(ים)?( ה?חדש(ים)?)?$/;
const CAR_Q = /^((יד שניי?ה|חדש(ים|ות|ה)?|משומש(ים|ות|ת)?|ל?מכירה) )*(אוטו|רכב(ים|י)?|מכוני(ת|ות))( (יד שניי?ה|חדש(ים|ות|ה)?|משומש(ים|ות|ת)?|ל?מכירה))*$/;   // גם "רכב למכירה", used cars
async function searchByName(raw) {
const he = smartNorm(I18N.toHe(raw));   // גם projects / cars באנגלית ובערבית
if (PRJ_Q.test(he)) { PRJ.cur = null; goTo('projects'); renderProjects(); return true; }
if (CAR_Q.test(he)) { goTo('cars'); return true; }
const p = raw ? smartParse(raw) : null;
if (!p || !p.said.length || p.mode || p.kind || p.rooms || p.price || p.size || p.feats.length || p.place.length) return false;
await Promise.race([Promise.all([bizIndex(), loadList('cities')]), new Promise(r => setTimeout(r, 1500))]);
if (cityKnownName(raw)) return false;   // שם של יישוב: תמיד מודעות, גם כשיש עסק בשם דומה
const hits = findBiz(raw), a = hits.find(h => h.t === 'agent'); if (!hits.length) return false;
if (a) { Object.assign(ADIR, { role: a.role === 'dealer' ? 'dealer' : 'broker', tab: 'free', q: raw, mine: false }); $('#dirQ').value = raw; goTo('agents'); }
else if (hits.length === 1) openProjectPage(hits[0].id); else { PRJ.cur = null; goTo('projects'); renderProjects(); }
return true;
}
const narrowed = k => { const v = S[k], R = RANGES[rkey()][k]; return !!v && (v[0] > R[0] || v[1] < R[1]); };
function searchMark() {   // הסוג והסינון הפעילים נראים בדף הבית גם כשחלונית הסינון סגורה
$$('.qchip[data-mode]').forEach(c => { if (c.dataset.mode === S.mode) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
const tg = $('#advToggle'), on = S.mode !== 'buy' || (S.rooms.size > 0 && !nonRes(S.mode)) || narrowed('price') || narrowed('size'); if (!tg || tg.classList.contains('on') === on) return;
tg.classList.toggle('on', on); tg.setAttribute('aria-label', on ? 'סינון פעיל: סוג עסקה, תקציב, גודל וחדרים' : 'סינון: סוג עסקה, תקציב, גודל וחדרים');
}
function fillKindSel() {   // סינון לפי סוג נכס — הרשימה לפי מגורים / מסחרי / עסקים
const s = $('#kindSel'); if (!s) return;
s.innerHTML = `<option value="">${S.mode === 'business' ? 'כל סוגי העסקים' : 'כל סוגי הנכסים'}</option>` + kindsFor(S.mode).map(k => `<option${S.kind === k ? ' selected' : ''}>${k}</option>`).join('');
}
function runSearch(text) {   // text: משורת החיפוש בעמוד הנכסים (#q2); בלי — משורת החיפוש הראשית (#q)
const raw = text != null ? text : $('#q').value;
if (typeof smartApply === 'function') smartApply(smartParse(raw), raw);   // מבין סוג, חדרים, תקציב, שטח ומאפיינים מהטקסט
S.q = raw; S.area = null; resetAreaUI(); renderAll();
const n = filtered().length;
toast(n === 1 ? 'נמצא נכס אחד מתאים' : n ? `נמצאו ${n} נכסים מתאימים` : 'לא נמצאו נכסים — נסו להרחיב את החיפוש');
goTo('listings');   // שורת החיפוש נשארת מעל התוצאות
}
function setMode(m, scroll) {
if (!RANGES[m === 'commercial' ? 'c_' + S.sub : m === 'business' ? 'biz' : m]) return;
S.mode = m; S.kind = ''; S.q = ''; S.limit = 6; S.rooms.clear(); S.src = {}; S.area = null; $('#q').value = ''; if ($('#q2')) $('#q2').value = ''; if (typeof HADV !== 'undefined') { HADV.ppsqm = 0; syncAdvBtn('home'); $('#advHost-home') && ($('#advHost-home').hidden = true); }
$$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
$$('#modeTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === m));
$$('#modeChips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
initSearch.movePill(); syncRanges(); fillKindSel(); resetAreaUI(); renderAll(true);
$('#listLead').textContent = m === 'buy' ? 'דירות שהתווספו לאחרונה, עם אחוז התאמה לחיפוש שלך.' : m === 'rent' ? 'דירות להשכרה שהתווספו לאחרונה, עם אחוז התאמה לחיפוש שלך.' : m === 'business' ? 'עסקים פעילים למכירה — מסעדות, חנויות, זכיינות ועוד.' : 'משרדים, חנויות, מחסנים ומבני תעשייה — להשכרה ולמכירה.';
}
function art(l, ctx) {
const seed = [...l.id].reduce((a, c) => a + c.charCodeAt(0), 0), r = rng(seed * 31 + 7);
const pals = [['var(--mint)', 'var(--mint-2)', 'var(--brand-3)', 'var(--brand)'], ['var(--sand)', 'var(--sk1)', 'var(--sk3)', 'var(--brand-2)'], ['var(--hero-3)', 'var(--stone)', 'var(--glow-2)', 'var(--brand)'], ['var(--hero-1)', 'var(--sk2)', 'var(--sk4)', 'var(--brand-d)']];
const p = nonRes(l.mode) ? ['var(--blue-soft)', 'rgb(var(--blue-rgb) / .22)', 'rgb(var(--blue-rgb) / .55)', 'var(--blue)'] : pals[seed % 4];
const id = `${ctx}${l.id}`;
let s = `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient><pattern id="w${id}" width="16" height="18" patternUnits="userSpaceOnUse"><rect x="4" y="4" width="8" height="9" rx="1.5" fill="#fff" opacity=".7"/></pattern></defs>`;
s += `<rect width="320" height="200" fill="url(#g${id})"/><circle cx="${50 + r() * 220}" cy="${36 + r() * 22}" r="${15 + r() * 9}" fill="#fff" opacity=".75"/>`;
let x = -10; const bg = [];
while (x < 330) { const w = 34 + r() * 40, h = 50 + r() * 70; bg.push(`<rect x="${x.toFixed(0)}" y="${(172 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3"/>`); x += w + 3; }
s += `<g fill="${p[2]}" opacity=".45">${bg.join('')}</g>`;
const mw = nonRes(l.mode) ? 92 : 78, mh = nonRes(l.mode) ? 130 : 108, mx = 120 + r() * 40 - mw / 2 + 24;
s += `<g><rect x="${mx.toFixed(0)}" y="${172 - mh}" width="${mw}" height="${mh}" rx="5" fill="${p[3]}"/><rect x="${mx.toFixed(0)}" y="${172 - mh}" width="${mw}" height="${mh}" rx="5" fill="url(#w${id})" opacity=".85"/><rect x="${(mx + mw / 2 - 8).toFixed(0)}" y="150" width="16" height="22" rx="3" fill="#fff" opacity=".9"/></g>`;
s += `<rect y="172" width="320" height="28" fill="${p[2]}" opacity=".55"/><rect y="172" width="320" height="3" fill="#fff" opacity=".6"/></svg>`;
if (l.photos && l.photos.length) return s + phImg(l.photos[0], ctx === 'd' ? 'main' : 'card', 'lp');   // צילום אמיתי של המפרסם
const ph = listingPhoto(l);                  // צילום להמחשה. אם לא נטען, נשאר האיור
return ph ? s + `<img class="lp" src="${imgURL(ph, ctx === 'd' ? 1100 : 640, 68)}" alt="" loading="lazy" decoding="async" data-err="rm">` : s;
}
function factsHTML(l) {
const k = kindOf(l), out = [];
if (nonRes(l.mode)) {
out.push(`<span><i class="ti ${l.mode === 'business' ? 'ti-building-store' : 'ti-building'}"></i>${escH(k)}</span>`);
if (l.sqm) out.push(`<span><i class="ti ti-ruler-2"></i>${l.sqm} מ״ר</span>`);
if (l.mode === 'commercial') out.push(`<span><i class="ti ti-stairs"></i>${l.floor ? 'קומה ' + l.floor : 'קומת קרקע'}</span>`);
return out.join('');
}
if (k !== 'דירה') out.push(`<span><i class="ti ti-home"></i>${escH(k)}</span>`);
if (l.rooms) out.push(`<span><i class="ti ti-bed"></i>${l.rooms} חד׳</span>`);
if (l.sqm) out.push(`<span><i class="ti ti-ruler-2"></i>${l.sqm} מ״ר</span>`);
if (l.floor != null && !NO_FLOOR.includes(k) && out.length < 3) out.push(`<span><i class="ti ti-stairs"></i>קומה ${l.floor}</span>`);
return out.join('');
}
function cardHTML(l, ctx) {
const [lab, hot] = dateLabel(l.days);
return `<article class="card ${nonRes(l.mode) ? 'commercial' : ''}${l.premium ? ' prem' : ''}" data-id="${l.id}" tabindex="0" role="button" aria-label="${escH(l.street)}, ${escH(l.city)} — ${money(l)}">
<div class="art">${art(l, ctx)}<span class="badge ${hot ? 'hot' : ''}">${hot ? '<i class="ti ti-bolt"></i>' : ''}${lab}</span>${l.premium ? '<span class="prem-tag" title="מודעה מקודמת של מנוי פרימיום"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}
<button class="fav" aria-label="שמירה למועדפים" aria-pressed="${S.fav.has(l.id)}" data-fav="${l.id}"><i class="ti ti-heart"></i></button>
${shrBtn('l', l.id)}
<button class="cmp" aria-label="הוספה להשוואה" title="הוספה להשוואה" aria-pressed="${S.cmp.includes(l.id)}" data-cmp="${l.id}"><i class="ti ti-scale"></i></button>
${l.match != null ? `<span class="match" title="התאמה לחיפוש שלך"><i class="ti ti-robot"></i><span class="num">${l.match}%</span></span>` : ''}</div>
<div class="body"><div class="price"><span class="num">${money(l)}</span>${l.unit === 'month' ? '<small>לחודש</small>' : ''}${l.drop ? `<span class="drop" title="המחיר ירד בחודש האחרון (נתוני דוגמה)"><i class="ti ti-trending-down"></i>ירד ${l.drop}%</span>` : ''}</div>
${typeof priceChipHTML === 'function' ? priceChipHTML(l) : ''}${typeof invChipHTML === 'function' ? invChipHTML(l) : ''}<h3${UC(l.user)}>${escH(l.street)}</h3><div class="where">${whereTxt(l)}</div>${S.commute ? `<div class="commute"><i class="ti ${COMMUTE_MODES[S.commute.mode].icon}"></i>כ-${commuteMin(l)} דק׳ ל${COMMUTE_DEST[S.commute.dest].short}</div>` : ''}<div class="facts">${factsHTML(l)}</div>
<div class="tags">${l.tags.map(tagHTML).join('')}</div></div></article>`;
}
const SORTS = { new: (a, b) => sortKey(b) - sortKey(a), match: (a, b) => (b.match || 0) - (a.match || 0), 'p-asc': (a, b) => a.price - b.price, 'p-desc': (a, b) => b.price - a.price, size: (a, b) => b.sqm - a.sqm };
function renderGrid() {
let list = filtered(); if (S.favOnly) list = list.filter(l => S.fav.has(l.id));
if (typeof invModeOk === 'function') list = list.filter(invModeOk);
list = list.slice().sort(SORTS[S.sort] || SORTS.new);
if (S.sort === 'new') list.sort((a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0));   // מיון ברירת מחדל: מודעות פרימיום ראשונות (מסומנות)
const g = $('#grid'), shown = list.slice(0, S.limit);
g.innerHTML = shown.length ? shown.map(l => cardHTML(l, 'g')).join('') : `<div class="empty"><b>${S.favOnly ? 'עוד לא שמרתם נכסים בקטגוריה הזו' : 'אין נכסים שמתאימים לסינון'}</b><br>${S.favOnly ? 'לחצו על הלב בכרטיס נכס כדי לשמור אותו.' : 'נסו להרחיב את התקציב או לנקות את החיפוש.'}</div>`;
const rc = $('#resCount'); if (rc) rc.innerHTML = list.length ? (list.length === 1 ? (S.mode === 'business' ? '<b>עסק אחד</b>' : '<b>נכס אחד</b>') : `<b class="num">${list.length}</b> ${S.mode === 'business' ? 'עסקים' : 'נכסים'}`) + (list.length > shown.length ? ` <span>(מוצגים ${shown.length})</span>` : '') : '';
const mb = $('#moreBtn'); if (mb) mb.hidden = list.length <= shown.length;
}
const MAP = { map: null, layer: null, markers: new Map(), drawing: false, rect: null, follow: true, view: null, auto: 0 };   // follow/view: הרשימה לפי מה שרואים במפה (app35)
function resetAreaUI() { if (MAP.rect && MAP.map) { MAP.map.removeLayer(MAP.rect); MAP.rect = null; } const b = $('#drawBtn'); if (b) { b.setAttribute('aria-pressed', 'false'); $('span', b).textContent = 'סימון אזור'; } MAP.drawing = false; if (MAP.map) { MAP.map.dragging.enable(); MAP.map.getContainer().style.cursor = ''; } }
function pinHTML(l, extra) {
if (S.layer === 'demand') { const sz = 36 + l.demand * 0.5, c = l.demand > 80 ? '226 90 60' : l.demand > 60 ? '232 163 61' : 'var(--blue-rgb)'; return `<div class="heat" data-id="${l.id}" style="width:${sz}px;height:${sz}px;background:radial-gradient(circle,rgb(${c} / .9),rgb(${c} / .5) 55%,rgb(${c} / 0) 74%)">${l.demand}</div>`; }
if (S.layer === 'deals') { const good = l.deal <= -3; return `<div class="pin deal ${good ? '' : 'bad'} ${extra || ''}" data-id="${l.id}"><span>${l.deal > 0 ? '+' : ''}${l.deal}%</span></div>`; }
return `<div class="pin ${nonRes(l.mode) ? 'blue' : ''} ${extra || ''}" data-id="${l.id}"><span>${money(l)}</span></div>`;
}
function renderPins() {
const m = MAP.map; if (!m) return;
MAP.layer.clearLayers(); MAP.markers.clear();
const list = filtered(), clusters = [];
if (S.layer === 'demand') { list.forEach(l => clusters.push({ pts: [l] })); }
else list.forEach(l => {
const p = m.latLngToContainerPoint([l.lat, l.lng]);
const c = clusters.find(c => c.p.distanceTo(p) < 50);
if (c) { c.pts.push(l); } else clusters.push({ p, pts: [l] });
});
clusters.forEach(c => {
if (c.pts.length === 1) {
const l = c.pts[0], mk = L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: pinHTML(l), iconSize: [0, 0] }), keyboard: false, riseOnHover: true });
mk.on('mouseover', () => highlight(l.id, true)).on('mouseout', () => highlight(l.id, false)).on('click', () => openListing(l.id));
mk.addTo(MAP.layer); MAP.markers.set(l.id, mk);
} else {
const lat = c.pts.reduce((a, l) => a + l.lat, 0) / c.pts.length, lng = c.pts.reduce((a, l) => a + l.lng, 0) / c.pts.length;
const mk = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: `<div class="cluster" role="button" aria-label="${c.pts.length} נכסים — לחצו להתקרבות">${c.pts.length}</div>`, iconSize: [0, 0] }), keyboard: false });
mk.on('click', () => m.fitBounds(L.latLngBounds(c.pts.map(l => [l.lat, l.lng])), { padding: [70, 70], maxZoom: 16 }));
mk.addTo(MAP.layer);
}
});
if (MAP.m3) m3Pins();   // תצוגת תלת־ממד פתוחה (app35)
}
function highlight(id, on) {
$$(`.map-list .card[data-id="${id}"]`).forEach(c => { c.classList.toggle('sel', on); if (on) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
const mk = MAP.markers.get(id); const el = mk && mk.getElement(); const pin = el && $('.pin', el); if (pin) pin.classList.toggle('on', on);
}
function renderMapList() {
const all = filtered(), host = $('#mapList'), vb = MAP.follow && MAP.view && !S.area ? MAP.view : null;
const list = vb ? all.filter(l => vb.contains([l.lat, l.lng])) : all;
host.innerHTML = `<div class="map-list-head"><span>${list.length} נכסים</span><small>${S.area ? 'באזור שסימנתם' : vb ? 'בתחום המפה' : 'לפי הסינון'}</small></div>
<div class="map-follow"><label class="chk"><input type="checkbox" id="mapFollow"${MAP.follow ? ' checked' : ''}><span>לעדכן את הרשימה כשמזיזים את המפה</span></label>${vb && list.length < all.length ? `<button type="button" class="lnk" data-map-all>הצגת כל ה-${all.length}</button>` : ''}</div>` + (list.length ? list.map(l => cardHTML(l, 'm')).join('') : '<div class="empty">אין נכסים בתצוגה.<br>הזיזו את המפה או נקו סינון.</div>');
}
function fitMap() {
if (!MAP.map) return; const list = filtered(); MAP.view = null;
if (list.length) { MAP.auto = Date.now(); MAP.map.fitBounds(L.latLngBounds(list.map(l => [l.lat, l.lng])), { padding: [80, 80], maxZoom: 14, animate: !reduce }); }
}
function initMap() {
const el = $('#map');
if (!window.L) { el.innerHTML = '<div class="map-fallback"><div><i class="ti ti-map-2" style="font-size:42px;color:var(--brand-2)"></i><p style="margin-top:10px;font-weight:700">המפה לא נטענה</p><p style="font-size:.9rem">בדקו את החיבור לאינטרנט ורענו את הדף.</p></div></div>'; return; }
const m = MAP.map = L.map(el, { center: [32.07, 34.78], zoom: 12, zoomControl: true, scrollWheelZoom: false, attributionControl: true });
addBaseMap(m);
MAP.layer = L.layerGroup().addTo(m);
m.on('zoomend', renderPins);
m.on('moveend', () => {   // תזוזה של הגולש (לא של fitMap) → הרשימה לפי תחום המפה
if (Date.now() - MAP.auto < 1200) return;
MAP.view = m.getBounds(); if (MAP.follow) renderMapList();
});
m.on('click', () => { if (!m.scrollWheelZoom.enabled()) m.scrollWheelZoom.enable(); });
m.on('mouseout', () => m.scrollWheelZoom.disable());
const cont = m.getContainer(); let start = null;
cont.addEventListener('pointerdown', e => {
if (!MAP.drawing) return; start = m.mouseEventToLatLng(e);
MAP.rect = L.rectangle([start, start], { color: 'var(--brand)', weight: 2, fillColor: 'var(--brand-2)', fillOpacity: .15, className: 'draw-rect', interactive: false }).addTo(m);
cont.setPointerCapture(e.pointerId); e.preventDefault();
});
cont.addEventListener('pointermove', e => { if (MAP.drawing && start && MAP.rect) MAP.rect.setBounds(L.latLngBounds(start, m.mouseEventToLatLng(e))); });
cont.addEventListener('pointerup', () => {
if (!MAP.drawing || !start || !MAP.rect) return; start = null;
S.area = MAP.rect.getBounds(); MAP.drawing = false; m.dragging.enable(); cont.style.cursor = ''; cont.style.touchAction = '';
const b = $('#drawBtn'); b.setAttribute('aria-pressed', 'true'); $('span', b).textContent = 'נקה אזור'; renderAll(false, true);
});
$('#drawBtn').addEventListener('click', () => {
if (S.area || MAP.rect) { resetAreaUI(); S.area = null; renderAll(false, true); return; }
MAP.drawing = true; m.dragging.disable(); cont.style.cursor = 'crosshair'; cont.style.touchAction = 'none';
const b = $('#drawBtn'); b.setAttribute('aria-pressed', 'true'); $('span', b).textContent = 'גררו על המפה…'; toast('גררו על המפה כדי לסמן אזור');
});
$('#layers').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; S.layer = b.dataset.l; $$('#layers button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderPins(); });
fitMap(); renderPins();
}
function renderAll(refit, keepView) {
searchMark(); renderSmartChips(); renderGrid(); renderMapList(); if (MAP.map) { if (refit) fitMap(); renderPins(); }
}
document.addEventListener('mouseover', e => { const c = e.target.closest('.map-list .card'); if (c && !c.dataset.hv) { c.dataset.hv = 1; const mk = MAP.markers.get(c.dataset.id), el = mk && mk.getElement(), pin = el && $('.pin', el); if (pin) pin.classList.add('on'); } });
document.addEventListener('mouseout', e => { const c = e.target.closest('.map-list .card'); if (c && !c.contains(e.relatedTarget)) { delete c.dataset.hv; const mk = MAP.markers.get(c.dataset.id), el = mk && mk.getElement(), pin = el && $('.pin', el); if (pin) pin.classList.remove('on'); } });
function initInsights() {
const data = [52, 53, 52.5, 54, 55.5, 55, 57, 58.5, 58, 60, 61.5, 63], W = 400, Hh = 120, mn = 48, mx = 66;
const pts = data.map((v, i) => [i / (data.length - 1) * (W - 16) + 8, Hh - 10 - (v - mn) / (mx - mn) * (Hh - 28)]);
const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
const ch = $('#chart');
ch.insertAdjacentHTML('beforeend', `<path class="area" d="${d}L${pts.at(-1)[0]} ${Hh}L${pts[0][0]} ${Hh}Z"/><path class="line" d="${d}"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="5"/>`);
const line = $('.line', ch); line.style.setProperty('--len', Math.ceil(line.getTotalLength()) + 2);
const tx = [['11/2026', 'שינקין 18', 3, 3050000, 62], ['09/2026', 'שינקין 7', 4, 4100000, 88], ['08/2026', 'שינקין 41', 2, 2480000, 48], ['06/2026', 'שינקין 26', 3, 3300000, 66], ['04/2026', 'שינקין 12', 3, 2990000, 61], ['02/2026', 'שינקין 33', 4, 3900000, 85]];
$('#txBody').innerHTML = tx.map(r => `<tr><td><span class="num">${r[0]}</span></td><td>${r[1]}</td><td>${r[2]}</td><td><span class="num">${short(r[3])}</span></td><td><span class="num">${fmtPrice(Math.round(r[3] / r[4] / 1000) * 1000)}</span></td></tr>`).join('');
const yP = $('#yPrice'), yR = $('#yRent');
function y() {
const p = +yP.value, r = +yR.value, g = r * 12 / p * 100;
$('#yPriceO').textContent = short(p); $('#yRentO').textContent = fmtPrice(r);
$('#yOut').textContent = g.toFixed(1) + '%'; $('#yGauge').style.insetInlineStart = clamp((g - 2) / 4 * 100, 0, 100) + '%';
$('#yKv').innerHTML = `<div><span>שכירות שנתית</span><b class="num">${fmtPrice(r * 12)}</b></div><div><span>שנות החזר (ברוטו)</span><b class="num">${(p / (r * 12)).toFixed(1)}</b></div>${DEMO_MODE ? '<div><span>טווח שכירות באזור (דוגמה)</span><b class="num">₪7,200–8,900</b></div>' : ''}`;
}
yP.addEventListener('input', y); yR.addEventListener('input', y); y();
const mA = $('#mAmt'), mR = $('#mRate'), mY = $('#mYrs');
function mm() {
const A = +mA.value, rate = +mR.value, yrs = +mY.value, r = rate / 1200, n = yrs * 12, pm = A * r / (1 - Math.pow(1 + r, -n)), tot = pm * n;
$('#mAmtO').textContent = short(A); $('#mRateO').textContent = rate.toFixed(2) + '%'; $('#mYrsO').textContent = yrs;
$('#mOut').textContent = fmtPrice(Math.round(pm));
$('#mKv').innerHTML = `<div><span>סה״כ תשלום</span><b class="num">${short(Math.round(tot))}</b></div><div><span>מזה ריבית</span><b class="num">${short(Math.round(tot - A))}</b></div>${DEMO_MODE ? '<div><span>ריבית בנק ישראל · פריים (דוגמה)</span><b class="num"><bdi>3.75%</bdi> · <bdi>5.25%</bdi></b></div>' : ''}`;
}
[mA, mR, mY].forEach(i => i.addEventListener('input', mm)); mm();
}
const dlg = $('#dlg'), dlgBody = $('#dlgBody'); let view = null, prevView = null, mini = null;
const F = {
name:  { n: 'name', l: 'שם מלא', t: 'text', req: 1, ac: 'name' },
email: { n: 'email', l: 'אימייל', t: 'email', req: 1, ac: 'email' },
phone: { n: 'phone', l: 'טלפון', t: 'tel', ac: 'tel' }
};
const FORMS = {
register: { title: 'הצטרפות ל-NexIL', intro: 'ההרשמה והכניסה לחשבון ייפתחו עם ההשקה. השאירו פרטים ונעדכן אתכם ראשונים.', fields: [F.name, F.email, F.phone], mk: 1, submit: 'הצטרפות' },
publish: { title: 'פרסום נכס', intro: 'פרסום מודעות ייפתח בקרוב. כל מודעה נבדקת לפני עלייה לאוויר. השאירו פרטים ונחזור אליכם.', fields: [F.name, F.phone, F.email, { n: 'what', l: 'מה מפרסמים?', t: 'select', o: ['דירה למכירה', 'דירה להשכרה', 'נכס מסחרי', 'פרויקט חדש'] }], submit: 'שלחו פרטים' },
waitlist: { title: 'נדלן בחו״ל — בקרוב', intro: 'מחשבוני תשואה, פרטי היזם ואימות טאבו לנכסים בחו״ל. השאירו מייל ונעדכן כשנפתח.', fields: [F.email, { n: 'country', l: 'איזו מדינה מעניינת אתכם?', t: 'text' }], submit: 'עדכנו אותי' },
developers: { title: 'פרויקטים חדשים מקבלנים', intro: 'קטגוריית הפרויקטים החדשים בדרך. יזמים וקבלנים — השאירו פרטים ונחזור אליכם.', fields: [F.name, F.email, F.phone, { n: 'company', l: 'שם החברה', t: 'text' }], submit: 'שלחו פרטים' },
foreclosure: { title: 'כונס נכסים — בקרוב', intro: 'נכסים מכינוסי נכסים יופיעו כאן. השאירו מייל ונעדכן כשהקטגוריה נפתחת.', fields: [F.email], submit: 'עדכנו אותי' },
pro: { title: 'הצטרפות ל-NexIL Pro', intro: 'בתקופת ההשקה מתווכים ראשונים מצטרפים ללא עלות. השאירו פרטים ונחזור אליכם.', fields: [F.name, F.phone, F.email, { n: 'office', l: 'שם המשרד', t: 'text' }], submit: 'הצטרפות' },
contact: { title: 'צור קשר', intro: 'שאלה, הצעה או שיתוף פעולה? כתבו לנו.', fields: [F.name, F.email, { n: 'msg', l: 'הודעה', t: 'textarea', req: 1 }], submit: 'שליחה' },
visit: { title: 'קביעת ביקור בנכס', intro: '', fields: [F.name, Object.assign({}, F.phone, { req: 1 }), { n: 'when', l: 'מתי נוח לכם?', t: 'select', o: ['היום', 'מחר', 'השבוע', 'סוף שבוע'] }], submit: 'שלחו בקשה' },
alert: { title: 'התראות על נכסים', intro: '', fields: [F.email], submit: 'עדכנו אותי' }
};
const LEGAL_SHORT = '<p>זהו תקציר. הנוסח המלא והמחייב נטען אוטומטית. אם הוא לא מופיע תוך כמה שניות, בדקו את החיבור לאינטרנט ופתחו שוב את המסמך.</p>';
const LEGAL = {
terms: ['תקנון שימוש', LEGAL_SHORT + '<p>עיקרי הדברים: האתר מספק פלטפורמה לפרסום ולחיפוש נכסים ואינו צד לעסקאות בין המשתמשים. הנתונים והניתוחים באתר הם אומדן בלבד ואינם מהווים ייעוץ משפטי, כלכלי או שמאי. פרסום מודעות מותר לבעלי זכות בנכס ולמתווכים בעלי רישיון בתוקף.</p><p><b>מחירים:</b> בתקופת ההשקה השימוש באתר חינמי — לקונים, למפרסמים ולמקצוענים. אין כרגע מנויים או תשלומים באתר. אם יוצעו בעתיד שירותים בתשלום, המחיר והתנאים יפורסמו מראש, וחיוב יתבצע רק למי שבחר בכך במפורש.</p>'],
privacy: ['מדיניות פרטיות', LEGAL_SHORT + '<p>אנחנו אוספים רק מה שצריך כדי להפעיל את האתר: פרטי חשבון, מודעות, הודעות ופניות. המידע נשמר אצל Supabase, בשרתים בגרמניה. אין באתר תשלומים, עוגיות מעקב או עוגיות פרסום, ואיננו מוכרים מידע אישי.</p><p>המייל שלכם לא נחשף למשתמשים אחרים. הטלפון מוצג במודעה או בדף עסק רק אם בחרתם בכך, ורק למי שלוחץ "הצגת מספר טלפון".</p><p>מודעת נכס או רכב נמחקת לצמיתות 30 יום אחרי שנשלחה, החל מ-31.12.2026.</p><p>מועדפים, חיפושים שמורים וטיוטות סיור נשמרים רק בדפדפן שלכם. בחיפוש הקולי, בחלק מהדפדפנים ההקלטה נשלחת ליצרן הדפדפן לתמלול. אפשר לבקש בכל עת עיון, תיקון או מחיקה של המידע, ולבטל הסכמה לדיוור.</p><p><b>הודעות באתר:</b> כשאתם שולחים הודעה למפרסם, נשמרים תוכן ההודעה, מועד השליחה ומי השתתף בשיחה. רק שני הצדדים רואים את השיחה. אם אחד מהם מדווח עליה, מנהל האתר מקבל עותק של עד 30 ההודעות האחרונות. על הודעה חדשה נשלח מייל התראה קצר בלי תוכן ההודעה, ואפשר לכבות אותו בפרופיל.</p>'],
security: ['נוהל אבטחת מידע', LEGAL_SHORT + '<p>העקרונות: תקשורת מוצפנת (HTTPS), איסוף מינימלי של מידע, גישה לפניות למפעיל בלבד, ספקי שירות מוכרים, מחיקת נתוני מיקום מתמונות שמועלות, ופרסום מודעות וסיורים רק אחרי אישור.</p>'],
access: ['הצהרת נגישות', '<p>האתר נבנה בהתאם לתקן הישראלי ת״י 5568 (WCAG 2.0 ברמה AA) ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג-2013.</p>'
+ '<h4>מה עשינו</h4><ul><li>ניווט מלא במקלדת, קישור "דלג לתוכן", ומסגרת בולטת שמסמנת איפה נמצאים. Esc סוגר חלונות.</li><li>שמות לכל הכפתורים והאייקונים, תוויות לכל שדה, והודעות שגיאה בעברית.</li><li>ניגודיות צבעים לפי התקן, ותמונות להמחשה מסומנות כדקורטיביות.</li><li>תפריט נגישות (הכפתור הצף): הגדלת טקסט, ניגודיות גבוהה, הדגשת קישורים, עצירת אנימציות. האתר מכבד גם את הגדרת "הפחתת תנועה" במכשיר.</li></ul>'
+ '<h4>מה עדיין לא נגיש במלואו</h4><ul><li><b>סיורים וירטואליים והדמיות תלת־ממד:</b> אפשר להסתובב במקלדת, אבל התוכן לא מתואר לקורא מסך. כל פרטי הנכס מופיעים בכתב בעמוד הנכס, ואפשר לבקש תיאור מילולי דרך "שאלה על הנכס".</li><li><b>סימון תוכנית דירה:</b> דורש עכבר או מגע. אפשר לשלוח לנו את התוכנית ונכין את ההדמיה.</li><li><b>המפה:</b> כל הנכסים שבה מופיעים גם ברשימה.</li><li><b>סיורים משירותים חיצוניים:</b> הנגישות באחריות השירות החיצוני.</li></ul>'
+ '<p>עדיין לא נעשו בדיקה עם קוראי מסך וסקר של מורשה נגישות. נעדכן את ההצהרה לאחר הסקר, ולפחות פעם בשנה.</p>'
+ '<h4>נתקלתם בבעיה?</h4><p>כתבו לנו דרך <a href="?open=contact" data-open="contact">טופס יצירת הקשר</a> וציינו באיזה עמוד, מה ניסיתם לעשות ובאיזה מכשיר. פרטי רכז הנגישות (שם, טלפון, מייל וכתובת) יפורסמו כאן לפני פתיחת האתר לציבור.</p><p style="color:var(--muted);font-size:.85rem">עדכון אחרון: 2 בדצמבר 2026</p>']
};
const FORM_MIN_MS = 1500;
const TYPE_LABEL = { register: 'הצטרפות', publish: 'פרסום נכס', waitlist: 'רשימת המתנה — חו״ל', developers: 'פרויקטים חדשים', foreclosure: 'כונס נכסים', pro: 'הצטרפות ל-Pro', contact: 'צור קשר', visit: 'קביעת ביקור', alert: 'התראות', tour3d: 'ביקוש לסיור תלת־ממדי', advertise: 'בקשת פרסום', car: 'פנייה על רכב', carloan: 'הצעת מימון לרכב', unit: 'התעניינות בדירה בפרויקט', project_ad: 'בקשת הצעת מחיר לפרסום פרויקט' };
function formUrl() {
const v = String(CONFIG.formEndpoint || '').trim();
if (/^[a-z0-9]{6,12}$/i.test(v)) return 'https://formspree.io/f/' + v;
return /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(v) ? v : '';
}
async function submitLead(type, data, opened) {
const { _gotcha, ...clean } = data;
if (_gotcha || (opened && Date.now() - opened < FORM_MIN_MS)) return 'sent';   // נראה כמו בוט: "מצליחים" בשקט ולא שולחים
const HE = { name: 'שם', phone: 'טלפון', msg: 'הודעה', what: 'מה מפרסמים', when: 'מתי נוח', listing: 'נכס', company: 'חברה', office: 'משרד', country: 'מדינה', consent: 'אישר תקנון ופרטיות', marketing: 'מסכים לקבל עדכונים', advertiser: 'מפרסם', field: 'תחום', slots: 'מקומות מבוקשים', cities: 'ערים', start: 'מתאריך', duration: 'משך', budget: 'תקציב חודשי', headline: 'כותרת המודעה', text: 'טקסט המודעה', cta: 'כפתור', url: 'קישור', disclaimer: 'אזהרת אשראי', car: 'רכב', price: 'מחיר', down: 'מקדמה', months: 'חודשים', rate: 'ריבית שנתית (%)', balloon: 'בלון (%)', project: 'פרויקט', unit: 'דירה', pname: 'שם הפרויקט', city: 'עיר', units: 'מספר יחידות', adtype: 'סוג פרסום רצוי' };
const rec = { subject: 'NexIL — ' + (TYPE_LABEL[type] || type), 'סוג פנייה': TYPE_LABEL[type] || type };
for (const [k, v] of Object.entries(clean)) rec[HE[k] || k] = v === 'on' ? 'כן' : v;
rec['נשלח'] = new Date().toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' }); rec['עמוד'] = location.origin + location.pathname + location.hash;
const url = formUrl();
if (SRV === 'wait') await Promise.race([SRV_READY, new Promise(r => setTimeout(r, 10000))]);   // שלחו לפני שהחיבור לשרת מוכן
if (!url && (SRV === 'wait' || SRV === 'down')) return navigator.onLine === false ? 'offline' : 'error';   // באתר עם שרת לא "שומרים" פנייה בדפדפן בלבד
if (typeof Backend !== 'undefined' && backendLive()) {   // עם שרת: כל פנייה נשמרת במסד ומופיעה בניהול → פניות
try { await Backend.addLead(type, rec); if (!url) return 'sent'; } catch (e) { if (!url) return navigator.onLine === false ? 'offline' : 'error'; }
}
if (url) {
if (navigator.onLine === false) return 'offline';
const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
try {
const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(rec), signal: ac.signal });
return r.ok ? 'sent' : r.status === 429 ? 'busy' : 'error';
} catch (e) { return navigator.onLine === false ? 'offline' : 'error'; }
finally { clearTimeout(to); }
}
try { const k = 'nadlanplus_leads', a = JSON.parse(localStorage.getItem(k) || '[]'); a.push(rec); localStorage.setItem(k, JSON.stringify(a.slice(-50))); } catch (e) { /* ignore */ }
return 'demo';
}
const OK = { sent: 'תודה! קיבלנו את הפרטים ונחזור אליך בקרוב.', demo: 'תודה! זו גרסת הדגמה — הפרטים נשמרו רק בדפדפן הזה ועדיין לא נשלחו אלינו.' };
const FAIL = { offline: 'אין חיבור לאינטרנט. הפרטים לא נשלחו — בדקו את החיבור ונסו שוב.', busy: 'יש כרגע עומס. הפרטים לא נשלחו — נסו שוב בעוד דקה.', error: 'משהו השתבש והפרטים לא נשלחו. נסו שוב בעוד רגע.' };
const telOk = v => /^(\+972|0)(5\d|[23489]|7\d)\d{7}$/.test(v.replace(/[\s\-().]/g, ''));
function fieldMsg(el) {
const v = el.value.trim();
if (el.validity.valueMissing || (el.required && !v)) return el.type === 'checkbox' ? 'צריך לאשר כדי להמשיך' : 'זה שדה חובה';
if (el.type === 'email' && v && (el.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))) return 'כתובת המייל לא נראית תקינה (למשל name@gmail.com)';
if (el.type === 'tel' && v && !telOk(v)) return 'מספר הטלפון לא נראה תקין (למשל 050-1234567)';
if (el.name === 'name' && v && v.length < 2) return 'נא לכתוב שם מלא';
if (el.minLength > 0 && v && v.length < el.minLength) return el.type === 'password' || el.name === 'password' ? `הסיסמה צריכה להיות לפחות ${el.minLength} תווים` : `לפחות ${el.minLength} תווים`;
return '';
}
function bindValidation(f) {
const els = $$('input:not([type=hidden]):not([name=_gotcha]),textarea,select', f);
const check = el => { el.setCustomValidity(fieldMsg(el)); return el.validity.valid; };
els.forEach(el => { el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') { el.setAttribute('aria-invalid', String(!check(el))); } }); el.addEventListener('blur', () => { if (el.value) el.setAttribute('aria-invalid', String(!check(el))); }); });
return () => { let ok = true; els.forEach(el => { const v = check(el); el.setAttribute('aria-invalid', String(!v)); ok = ok && v; }); return ok; };
}
const HONEY = '<label class="hp" aria-hidden="true">אל תמלאו שדה זה<input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label>';
function fieldHTML(f) {
const lab = f.l + (f.req ? ' *' : ''), req = f.req ? ' required' : '', ac = f.ac ? ` autocomplete="${f.ac}"` : '';
if (f.t === 'select') return `<label>${lab}<select name="${f.n}">${f.o.map(o => `<option>${o}</option>`).join('')}</select></label>`;
if (f.t === 'textarea') return `<label>${lab}<textarea name="${f.n}" rows="3" maxlength="2000"${req}></textarea></label>`;
return `<label>${lab}<input type="${f.t}" name="${f.n}"${req}${ac}${f.t === 'tel' ? ' inputmode="tel" dir="ltr"' : f.t === 'email' ? ' dir="ltr"' : ''} maxlength="120"></label>`;
}
function formHTML(type, intro) {
const c = FORMS[type];
return `<form id="leadForm" novalidate>${c.fields.map(fieldHTML).join('')}${HONEY}
<label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>
${c.mk ? '<label class="chk"><input type="checkbox" name="marketing"><span>אשמח לקבל עדכונים והצעות במייל (אפשר לבטל בכל עת)</span></label>' : ''}
<div class="form-err" role="alert" hidden></div>
<button class="btn btn-primary btn-lg" type="submit">${c.submit}</button></form>`;
}
const legalHTML = (k, id) => `<h3 id="${id}">${LEGAL[k][0]}</h3>${LANG !== 'he' ? '<p class="a-flag"><i class="ti ti-info-circle"></i>המסמך זמין כרגע בעברית בלבד. הנוסח העברי הוא הנוסח המחייב.</p>' : ''}<div class="legal" data-doc="${k}"${HE_ONLY}>${LEGAL[k][1]}</div>`;
function openDlg(type, data = {}) {
prevView = view; view = { type, data };
let h = '';
if (type === 'legal') {
h = `<button class="x" aria-label="סגירה" data-close><i class="ti ti-x"></i></button>${legalHTML(data.k, 'dlgTitle')}${prevView && prevView.type !== 'legal' ? '<button class="btn btn-line" data-back>חזרה</button>' : ''}`;
} else if (type === 'listing') {
h = listingHTML(data.l);
} else if (type === 'html') {
h = `<button class="x${data.ovX ? ' x-ov' : ''}" aria-label="סגירה" data-close><i class="ti ti-x"></i></button>${data.html}`;
} else {
const c = FORMS[type === 'login' ? 'register' : type]; if (!c) return;
let intro = c.intro, title = c.title;
if (type === 'visit') intro = `ביקור בנכס: ${data.l.street}, ${data.l.city}. נחזור אליכם לתיאום.`;
if (type === 'alert') intro = 'נעדכן אתכם כשנכס מתאים עולה לאתר.';
if (type === 'contact' && data.l) { title = 'שאלה על הנכס'; intro = `${data.l.street}, ${data.l.city}. כתבו את השאלה ונחזור אליכם.`; }
h = `<button class="x" aria-label="סגירה" data-close><i class="ti ti-x"></i></button><h3 id="dlgTitle">${title}</h3>${intro ? `<p style="color:var(--muted)">${intro}</p>` : ''}${formHTML(type === 'login' ? 'register' : type)}`;
}
dlg.classList.toggle('wide', type === 'listing' || !!data.wide);
dlgBody.innerHTML = h;
if (!dlg.open) dlg.showModal();
if (type === 'listing') mountMini(data.l);
if (type === 'legal' && typeof loadLegal === 'function') loadLegal(data.k);   // תקציר → הנוסח המלא, גם כשהחלון כבר פתוח
if (data.after) data.after();
const f = $('#leadForm', dlgBody);
if (f) {
const opened = Date.now(), valid = bindValidation(f);
f.addEventListener('submit', async e => {
e.preventDefault();
const err = $('.form-err', f); err.hidden = true;
if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
const fd = Object.fromEntries(new FormData(f)), b = $('button[type=submit]', f), label = b.innerHTML;
if (data.l) fd.listing = `${data.l.street}, ${data.l.city} (${data.l.id})`;
b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
const res = await submitLead(type === 'login' ? 'register' : type, fd, opened);
if (FAIL[res]) { b.disabled = false; b.innerHTML = label; err.textContent = FAIL[res]; err.hidden = false; return; }
f.outerHTML = `<div class="ok" role="status" tabindex="-1">${OK[res] || OK.sent}</div>`;
const ok = $('.ok', dlgBody); if (ok) ok.focus();
});
}
}
function openLegalOver(k) {
let d = $('#dlg2');
if (!d) { d = document.createElement('dialog'); d.id = 'dlg2'; d.setAttribute('aria-labelledby', 'dlg2Title'); d.innerHTML = '<div class="dlg"></div>'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close2]')) d.close(); }); }
$('.dlg', d).innerHTML = `<button class="x" aria-label="סגירה" data-close2><i class="ti ti-x"></i></button>${legalHTML(k, 'dlg2Title')}<button class="btn btn-line" data-close2>חזרה לטופס</button>`;   // רק הפנים: toast() יכול לשבת בתוך החלון
if (!d.open) d.showModal();
d.scrollTop = 0; if (typeof loadLegal === 'function') loadLegal(k);
}
function closeDlg() { if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { const d2 = $('#dlg2'); if (d2 && d2.open && !dlg.open) d2.close(); if (mini) { mini.remove(); mini = null; } view = null; prevView = null; });
dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
function listingHTML(l) {
const [lab] = dateLabel(l.days), rent = l.mode === 'rent' || (l.mode === 'commercial' && l.sub === 'rent');
let insight;
if (l.user) {   // מודעה של משתמש: פרטים אמיתיים, בלי הערכות לדוגמה
const who = { broker: 'מתווך', developer: 'יזם / קבלן' }[l.owner_role] || 'בעל הנכס';
insight = `<div class="kv">${l.description ? `<p class="ld-desc"${UC(l.user)}>${escH(l.description)}</p>` : ''}<div><span>מפרסם</span><b>${who}${l.company ? ' · ' + escH(l.company) : ''}</b></div>${l.broker_license ? `<div><span>רישיון תיווך</span><b dir="ltr">${escH(l.broker_license)}</b></div>` : ''}${typeof agCardSlot === 'function' ? agCardSlot('home', String(l.id).slice(1), l.owner_role) : ''}${l.sqm ? `<div><span>מחיר למ״ר</span><b class="num">${fmtPrice(Math.round(l.price / l.sqm))}</b></div>` : ''}<div><span>מיקום במפה</span><b>${!l.approx ? 'מדויק' : l.locArea ? 'משוער (כ-300 מ׳)' : 'משוער, לפי העיר'}</b></div></div>`;
if (typeof msgBtnHTML === 'function') insight += msgBtnHTML('home', String(l.id).slice(1), `${l.street}, ${l.city}`);
if (l.mode === 'buy' && typeof offerBtnHTML === 'function') insight += offerBtnHTML('home', String(l.id).slice(1), `${l.street}, ${l.city}`, l.price);
} else if (l.mode === 'business') {   // עסק לדוגמה — בלי הערכת שכירות/תשואה
insight = `<div class="kv"><div><span>תחום העסק</span><b>${escH(kindOf(l))}</b></div><div><span>מחיר מבוקש</span><b class="num">${money(l)}</b></div><div><span>לפני קנייה</span><b>בודקים דוחות כספיים, חוזה שכירות ורישיון עסק</b></div></div>`;
} else if (rent) {
const same = LISTINGS.filter(x => x.mode === l.mode && x.sub === l.sub && x.id !== l.id && x.city === l.city), lo = Math.round(l.price * .9 / 100) * 100, hi = Math.round(l.price * 1.12 / 100) * 100;
insight = `<div class="kv"><div><span>שכירות דומה באזור (דוגמה)</span><b class="num">${fmtPrice(lo)}–${fmtPrice(hi)}</b></div><div><span>מחיר למ״ר</span><b class="num">₪${Math.round(l.price / l.sqm)}</b></div>${same.length ? `<div><span>עוד נכסים להשכרה בעיר</span><b>${same.length}</b></div>` : ''}</div>`;
} else {
const yl = 3.1 + (l.demand % 10) / 10, rentEst = Math.round(l.price * yl / 100 / 12 / 100) * 100;
insight = `<div class="kv"><div><span>אם זו דירה להשקעה — שכירות משוערת</span><b><span class="num">${fmtPrice(rentEst)}</span> לחודש</b></div><div><span>תשואה ברוטו משוערת</span><b class="num">${yl.toFixed(1)}%</b></div><div><span>מחיר למ״ר</span><b class="num">${fmtPrice(Math.round(l.price / l.sqm / 100) * 100)}</b></div><div><span>לעומת השוק באזור</span><b class="num">${l.deal > 0 ? '+' : ''}${l.deal}%</b></div></div>`;
}
const tb = typeof tourButtons === 'function' ? tourButtons(l) : { photo: '', tool: '' };
return `<button class="x x-ov" aria-label="סגירה" data-close><i class="ti ti-x"></i></button>
<div class="listing-dlg"><div style="display:grid;gap:12px;align-content:start">
<div class="ld-photo" style="position:relative;border-radius:20px;overflow:hidden;aspect-ratio:16/10">${art(l, 'd')}${l.photos && l.photos.length ? '' : '<span class="ld-ph-note">תמונה להמחשה</span>'}${tb.photo}</div>${phThumbs(l.photos)}${vidHTML(l)}
<div class="price" style="font-size:2rem"><span class="num">${money(l)}</span>${l.unit === 'month' ? '<small>לחודש</small>' : ''}</div>
<h3 id="dlgTitle"${UC(l.user)}>${escH(l.street)}</h3><div class="where" style="color:var(--muted)">${whereTxt(l)}</div><div><span class="tag">${lab}</span></div>
<div class="facts">${factsHTML(l)}</div>${l.community ? `<p class="ld-comm"><i class="ti ti-users-group" aria-hidden="true"></i>אזור קהילתי: ${escH(l.community)}</p>` : ''}<div class="tags">${l.tags.map(tagHTML).join('')}</div>
${typeof priceCheckHTML === 'function' ? priceCheckHTML(l) : ''}${typeof descCheckHTML === 'function' ? descCheckHTML(l) : ''}${typeof trueCostHTML === 'function' ? trueCostHTML(l) : ''}${typeof investCardHTML === 'function' ? investCardHTML(l) : ''}
${l.user ? '' : '<p class="sm" style="font-size:.8rem;color:var(--muted)">נכס לדוגמה להמחשה. הנתונים והחישובים בגרסת ההדגמה אינם אמיתיים.</p>'}</div>
<div style="display:grid;gap:12px;align-content:start"><div id="miniMap" aria-label="מיקום הנכס במפה"></div>${l.approx ? '<p class="sm loc-approx"><i class="ti ti-info-circle"></i>המיקום במפה משוער</p>' : ''}<div id="nearby" class="nearby"></div>${insight}
<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" data-visit="${l.id}"><i class="ti ti-calendar-event"></i>קביעת ביקור</button><button class="btn btn-line" data-fav="${l.id}" aria-pressed="${S.fav.has(l.id)}"><i class="ti ti-heart"></i>שמירה</button><button class="btn btn-line" data-ask="${l.id}"><i class="ti ti-message-question"></i>שאלה על הנכס</button></div>
<div class="ld-tools"><button class="tl" data-cmp="${l.id}" aria-pressed="${S.cmp.includes(l.id)}"><i class="ti ti-scale"></i>השוואה</button><button class="tl" data-shr="l:${l.id}"><i class="ti ti-share-3"></i>שיתוף</button><button class="tl" data-wa="${l.id}"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</button><button class="tl" data-print><i class="ti ti-printer"></i>הדפסה</button>${tb.tool}${rent ? '' : `<button class="tl" data-calc="${l.id}"><i class="ti ti-calculator"></i>חישוב משכנתא</button>`}</div></div></div>${listingExtras(l)}${listingDockHTML(l)}`;
}
function listingDockHTML(l) {
const id = String(l.id), uid = escH(id.slice(1)), title = escH(`${l.street}, ${l.city}`);
const main = l.user
? `<button type="button" class="btn btn-primary" data-phone="home:${uid}" data-phone-title="${title}"><i class="ti ti-phone"></i>התקשרו</button><button type="button" class="btn btn-line" data-msg-start="home:${uid}" data-msg-title="${title}"><i class="ti ti-message-2"></i>צ׳אט</button>`
: `<button class="btn btn-primary" data-visit="${l.id}"><i class="ti ti-calendar-event"></i>קביעת ביקור</button><button class="btn btn-line" data-wa="${l.id}"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</button>`;
return `<div class="ld-dock">${main}<button class="btn btn-line ic" data-fav="${l.id}" aria-pressed="${S.fav.has(l.id)}" aria-label="שמירה למועדפים"><i class="ti ti-heart"></i></button><button class="btn btn-line ic" data-shr="l:${l.id}" aria-label="שיתוף"><i class="ti ti-share-3"></i></button></div>`;
}
function mountMini(l) {
const el = $('#miniMap'); if (!el) return;
if (!window.L) { el.innerHTML = '<div class="map-fallback">המפה לא נטענה</div>'; return; }
requestAnimationFrame(() => {
mini = L.map(el, { center: [l.lat, l.lng], zoom: 15, scrollWheelZoom: false, attributionControl: true });
addBaseMap(mini);
if (l.approx) L.circle([l.lat, l.lng], { radius: 350, color: 'var(--brand)', weight: 1.5, fillColor: 'var(--brand-2)', fillOpacity: .12, interactive: false }).addTo(mini);
L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="pin on ${nonRes(l.mode) ? 'blue' : ''}"><span>${money(l)}</span></div>`, iconSize: [0, 0] }) }).addTo(mini);
setTimeout(() => mini && mini.invalidateSize(), 80);
});
loadNearby(l);
}
function openListing(id) { const l = LISTINGS.find(x => x.id === id); if (l) openDlg('listing', { l }); }
function initUI() {
const nav = $('#nav'), burger = $('#burger');
const closeNav = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; });
$('#navClose').addEventListener('click', closeNav);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
const hdr = $('#siteHeader'); const onScroll = () => hdr.classList.toggle('scrolled', scrollY > 8); addEventListener('scroll', onScroll, { passive: true }); onScroll();
document.addEventListener('click', e => {
const t = e.target;
const fav = t.closest('[data-fav]');
if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
const cmp = t.closest('[data-cmp]'); if (cmp) { e.stopPropagation(); toggleCmp(cmp.dataset.cmp); return; }
const vis = t.closest('[data-visit]'); if (vis) { openDlg('visit', { l: LISTINGS.find(x => x.id === vis.dataset.visit) }); return; }
if (t.closest('[data-close]')) { closeDlg(); return; }
if (t.closest('[data-back]')) { if (prevView) { const p = prevView; view = null; openDlg(p.type, p.data); } else closeDlg(); return; }
const lg = t.closest('[data-legal]'); if (lg) { e.preventDefault(); if (lg.closest('#dlg2') || (dlg.open && dlg.contains(lg) && $('form', dlgBody))) openLegalOver(lg.dataset.legal); else openDlg('legal', { k: lg.dataset.legal }); return; }
const card = t.closest('.card[data-id]'); if (card) { openListing(card.dataset.id); return; }
const op = t.closest('[data-open]'); if (op) { if (op.tagName === 'A') e.preventDefault(); closeNav(); openDlg(op.dataset.open === 'login' ? 'register' : op.dataset.open); return; }
const md = t.closest('[data-mode]');
if (md && !md.closest('#modeTabs')) { setMode(md.dataset.mode); closeNav(); if (md.tagName === 'BUTTON') goTo('listings'); return; }
const sc = t.closest('[data-scroll]'); if (sc) { e.preventDefault(); goTo(sc.dataset.scroll); return; }
if (t.closest('.nav a')) closeNav();
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card[data-id]')) { e.preventDefault(); openListing(e.target.dataset.id); } });
const cta = $('#ctaForm'), ctaOpened = Date.now();
cta.insertAdjacentHTML('beforeend', HONEY);
cta.addEventListener('submit', async e => {
e.preventDefault(); const f = e.currentTarget, inp = f.querySelector('input[type=email]'), hp = f.querySelector('[name=_gotcha]').value;
inp.setCustomValidity(fieldMsg(inp)); if (!inp.reportValidity()) return;
const b = $('button[type=submit]', f); b.disabled = true;
const res = await submitLead('alert', { email: inp.value.trim(), _gotcha: hp }, ctaOpened); b.disabled = false;
toast(FAIL[res] || (res === 'demo' ? 'תודה! (גרסת הדגמה — עדיין לא נשלח אלינו)' : 'תודה! נעדכן אותך.')); if (!FAIL[res]) f.reset();
});
cta.querySelector('input[type=email]').addEventListener('input', e => e.target.setCustomValidity(''));
const rv = $$('.reveal'), chart = $('#chart');
if (reduce || !('IntersectionObserver' in window)) { rv.forEach(r => r.classList.add('in')); chart.classList.add('in'); }
else {
const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
rv.forEach(r => io.observe(r));
const io2 = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io2.disconnect(); } }), { threshold: .4 }); io2.observe(chart);
}
}
function init() {
applyDemoMode();   // חבילה 3ג: דגל אחד (app46)
initTheme(); initCities(); initSearch(); renderAll(); initInsights(); initArticles(); initUI();
if (typeof initExtras === 'function') initExtras();
initV3(); initV4(); initV5();
if (typeof initTour === 'function') initTour();
if (typeof initTour3d === 'function') initTour3d();
if (typeof initPlan === 'function') initPlan();
if (typeof initV7 === 'function') initV7();
if (typeof initHomeFeed === 'function') initHomeFeed();
if (typeof initAdsSystem === 'function') initAdsSystem();
if (typeof initAdmin === 'function') initAdmin();
if (typeof initCars === 'function') initCars();
if (typeof initReels === 'function') initReels();
if (typeof initCarListings === 'function') initCarListings();
if (typeof initProjects === 'function') initProjects();
if (typeof initMessages === 'function') initMessages();
if (typeof initSubscriptions === 'function') initSubscriptions();
if (typeof initFcAccess === 'function') initFcAccess();
if (typeof initAbroadV2 === 'function') initAbroadV2();
if (typeof initLegalDocs === 'function') initLegalDocs();
if (typeof initMarket === 'function') initMarket();
if (typeof initShare === 'function') initShare();
if (typeof initCommunity === 'function') initCommunity(); if (typeof initSmartSearch === 'function') initSmartSearch(); if (typeof initAdvFilters === 'function') initAdvFilters();
if (typeof initBackend === 'function') initBackend();
const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); initMap(); } }, { rootMargin: '400px' });
io.observe($('#map-sec'));
}
const THEMES = [
{ id: 'bougainvillea', name: 'ורד עתיק', c: '#9B5470', c2: '#E2B47C' },
{ id: 'sea',           name: 'כחול אפור', c: '#44658C', c2: '#DDB273' },
{ id: 'sunset',        name: 'חול',      c: '#956850', c2: '#DFB46D' },
{ id: 'indigo',        name: 'לבנדר',    c: '#5F5A8A', c2: '#DDB574' }
];
function favIcon(c, c2) {
return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 40'><rect x='3' y='23' width='9' height='15' rx='3' fill='${c2}'/><rect x='15' y='14' width='9' height='24' rx='3' fill='${c}' opacity='.72'/><rect x='27' y='5' width='9' height='33' rx='3' fill='${c}'/></svg>`);
}
function applyTheme(id) {
const t = THEMES.find(x => x.id === id) || THEMES[0];
document.documentElement.dataset.theme = t.id;
const m = $('meta[name=theme-color]'); if (m) m.content = t.c;
const ic = $('link[rel=icon]'); if (ic) ic.href = favIcon(t.c, t.c2);
window.dispatchEvent(new CustomEvent('themechange'));
}
function initTheme() { applyTheme(CONFIG.theme); }   // צבעי האתר קבועים (כפתור הצבעים הוסר, חבילה 3ב)
const THREE_SRC = 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.min.js';
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#ff9ec4';
let THREE_NS = null;
const FAV_KEY = 'nadlanplus_fav';
const FAV_WAIT = new Set();   // מודעות של משתמשים מגיעות מהשרת אחרי שהדף עלה: עד אז השמירות שלהן ממתינות כאן ולא נמחקות
function loadFav() {
try { JSON.parse(localStorage.getItem(FAV_KEY) || '[]').forEach(id => { if (LISTINGS.some(l => l.id === id)) S.fav.add(id); else if (/^u\d+$/.test(id)) FAV_WAIT.add(id); }); } catch (e) { /* בלי שמירה */ }
}
function favArrived() {
let n = 0; FAV_WAIT.forEach(id => { if (LISTINGS.some(l => l.id === id)) { FAV_WAIT.delete(id); S.fav.add(id); n++; } });
if (n) { favSync(); if (S.favOnly) renderGrid(); if (view && view.type === 'html' && view.data.kind === 'favs') openFavs(); }
}
addEventListener('np:listings', favArrived);
function saveFav() { try { localStorage.setItem(FAV_KEY, JSON.stringify([...S.fav, ...[...FAV_WAIT].slice(-200)])); } catch (e) { /* בלי שמירה */ } }
function favSync() {
const n = S.fav.size;
$$('[data-favcount]').forEach(b => { b.textContent = n; b.hidden = !n; });
$$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', String(S.fav.has(b.dataset.fav))));
}
function toggleFav(id) {
const on = !S.fav.has(id); on ? S.fav.add(id) : S.fav.delete(id); saveFav(); favSync();
if (S.favOnly) renderGrid();
if (view && view.type === 'html' && view.data.kind === 'favs') openFavs();
toast(on ? 'נשמר במועדפים (במכשיר זה)' : 'הוסר מהמועדפים');
}
function openFavs() {
const ls = LISTINGS.filter(l => S.fav.has(l.id));
const rows = ls.map(l => `<li><button class="fav-open" data-open-listing="${l.id}"><b class="num">${money(l)}</b>${l.unit === 'month' ? '<small>לחודש</small>' : ''}<span>${escH(l.street)}, ${escH(l.city)}</span></button><button class="fav-del" data-fav="${l.id}" aria-label="הסרה מהמועדפים"><i class="ti ti-x"></i></button></li>`).join('');
openDlg('html', { kind: 'favs', html: `<h3 id="dlgTitle">המועדפים שלי</h3>${ls.length ? `<ul class="fav-list">${rows}</ul><p style="font-size:.82rem;color:var(--muted)">המועדפים נשמרים בדפדפן הזה בלבד.</p><button class="btn btn-line" data-show-favs><i class="ti ti-list-details"></i>הצג אותם ברשימה</button>` : '<div class="empty"><b>עוד לא שמרתם נכסים</b><br>לחצו על הלב בכרטיס נכס כדי לשמור אותו כאן.</div>'}` });
}
function toggleCmp(id) {
const l = LISTINGS.find(x => x.id === id), i = S.cmp.indexOf(id); if (!l) return;
if (i >= 0) S.cmp.splice(i, 1);
else {
const f = LISTINGS.find(x => x.id === S.cmp[0]);
if (f && (f.mode !== l.mode || f.sub !== l.sub)) { toast('אפשר להשוות רק נכסים מאותו סוג'); return; }
if (S.cmp.length >= 3) { toast('אפשר להשוות עד 3 נכסים'); return; }
S.cmp.push(id);
}
cmpSync();
}
function cmpSync() {
$$('[data-cmp][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', String(S.cmp.includes(b.dataset.cmp))));
const tray = $('#cmpTray'); if (!tray) return;
tray.hidden = !S.cmp.length;
$('#cmpItems').innerHTML = S.cmp.map(id => { const l = LISTINGS.find(x => x.id === id); return `<span class="cmp-chip">${escH(l.street)}<button type="button" data-cmp="${id}" aria-label="הסרה מההשוואה: ${escH(l.street)}"><i class="ti ti-x"></i></button></span>`; }).join('');
const go = $('#cmpGo'); go.disabled = S.cmp.length < 2; go.textContent = S.cmp.length < 2 ? 'בחרו עוד נכס' : `השוואה (${S.cmp.length})`;
}
function openCompare() {
const ls = S.cmp.map(id => LISTINGS.find(x => x.id === id)); if (ls.length < 2) return;
const rent = ls[0].unit === 'month', com = nonRes(ls[0].mode), ppm = l => Math.round(l.price / l.sqm);
const rows = [
['מחיר', l => money(l) + (rent ? ' לחודש' : ''), l => l.price, -1],
['מחיר למ״ר', l => fmtPrice(ppm(l)), ppm, -1],
['שטח', l => l.sqm + ' מ״ר', l => l.sqm, 1],
...(com ? [['סוג', l => l.kind, null, 0]] : [['חדרים', l => l.rooms, l => l.rooms, 1]]),
['קומה', l => l.floor ? l.floor : 'קרקע', null, 0],
['התאמה לחיפוש', l => l.match + '%', l => l.match, 1],
['פורסם', l => dateLabel(l.days)[0], l => -l.days, 1]
];
const body = rows.map(([lab, show, val, dir]) => {
const v = val ? ls.map(val) : [], best = val && dir ? (dir > 0 ? Math.max(...v) : Math.min(...v)) : null, tie = val && v.every(x => x === v[0]);
return `<tr><th scope="row">${lab}</th>${ls.map((l, i) => `<td class="${best !== null && !tie && v[i] === best ? 'best' : ''}"><span class="num">${show(l)}</span></td>`).join('')}</tr>`;
}).join('');
openDlg('html', { wide: true, kind: 'cmp', html: `<h3 id="dlgTitle">השוואת נכסים</h3><div class="cmp-wrap"><table class="cmp-table"><thead><tr><td></td>${ls.map(l => `<th scope="col"><button data-open-listing="${l.id}">${escH(l.street)}<small>${escH(l.hood)}, ${escH(l.city)}</small></button></th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><p style="font-size:.82rem;color:var(--muted)">הערך הטוב ביותר בכל שורה מסומן. נתוני הדגמה.</p>` });
}
function planSVG(l) {
const beds = Math.max(1, Math.min(4, Math.round(l.rooms) - 1)), rc = [], tx = [];
const R = (x, y, w, h, t) => { rc.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`); tx.push(`<text x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle">${t}</text>`); };
const cb = Math.min(beds, 3), bh = 170 / cb;
for (let i = 0; i < cb; i++) R(10, 10 + i * bh, 96, bh, i ? 'חדר שינה' : 'חדר שינה ראשי');
R(106, 10, 184, 100, 'סלון'); R(106, 110, 84, 70, 'מטבח'); R(190, 110, 46, 70, 'שירותים'); R(236, 110, 54, 70, beds > 3 ? 'חדר נוסף' : 'מרפסת');
return `<svg viewBox="0 0 300 190" class="fplan" role="img" aria-label="תכנית דירה סכמטית"><g style="fill:rgb(var(--brand-rgb) / .05);stroke:var(--ink-2)" stroke-width="2.2">${rc.join('')}</g><g class="pt">${tx.join('')}</g></svg>`;
}
function listingExtras(l) {
if (l.user) return listingPlanHTML(l);   // מודעה אמיתית: רק תוכנית אם המפרסם הוסיף, בלי גרפים לדוגמה
const r = rng([...l.id].reduce((a, c) => a + c.charCodeAt(0), 0) * 13 + 5), res = !nonRes(l.mode), n = 9, pts = []; let v = l.price * (.93 + r() * .05);
for (let i = 0; i < n; i++) { v *= 1 + (r() - .42) * .02 + .004; pts.push(v); } pts[n - 1] = l.price;
const mn = Math.min(...pts), mx = Math.max(...pts), X = i => 8 + i * 264 / (n - 1), Y = p => 60 - (p - mn) / (mx - mn || 1) * 46, line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(' '), chg = (pts[n - 1] / pts[0] - 1) * 100;
const hist = `<svg viewBox="0 0 280 72" class="spark" role="img" aria-label="גרף מחיר דומה באזור ב-12 החודשים האחרונים (דוגמה)"><polygon points="8,68 ${line} 272,68" style="fill:rgb(var(--brand-rgb) / .12)"/><polyline points="${line}" fill="none" style="stroke:var(--brand)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="272" cy="${Y(l.price).toFixed(1)}" r="4.5" style="fill:var(--brand)" stroke="#fff" stroke-width="2"/></svg>`;
const sc = [['תחבורה', 'ti-bus'], ['בתי ספר', 'ti-school'], ['שקט', 'ti-volume-3'], ['קניות ומסעדות', 'ti-shopping-bag']].map(([t, ic]) => `<div class="score"><i class="ti ${ic}"></i><span>${t}</span><div class="bar"><i style="width:${52 + Math.round(r() * 42)}%"></i></div></div>`).join('');
return `<div class="ld-more">
<section><h4>מחיר דומה באזור, 12 חודשים</h4>${hist}<div class="ld-chg"><b class="num">${chg >= 0 ? '+' : ''}${chg.toFixed(1)}%</b><small>נתוני דוגמה</small></div></section>
<section><h4>השכונה במספרים</h4><div class="scores">${sc}</div><small>הערכות לדוגמה, בסקאלה של 0 עד 100.</small></section></div>`;
}
const HOODS = [
{ n: 'פלורנטין', c: 'תל אביב-יפו', ppm: 40000, yoy: 3.1, dem: 92 },
{ n: 'נווה צדק', c: 'תל אביב-יפו', ppm: 61000, yoy: 1.8, dem: 78 },
{ n: 'לב העיר', c: 'תל אביב-יפו', ppm: 55000, yoy: 2.4, dem: 88 },
{ n: 'רמת אביב', c: 'תל אביב-יפו', ppm: 44600, yoy: 4.2, dem: 74 },
{ n: 'הבורסה', c: 'רמת גן', ppm: 31400, yoy: 5.0, dem: 83 },
{ n: 'גבעתיים', c: 'גבעתיים', ppm: 36000, yoy: 2.9, dem: 70 }
];
function initHoods() {
const host = $('#hoods'); if (!host) return;
host.innerHTML = HOODS.map(h => `<div class="hood reveal"><div class="h-name"><b>${h.n}</b><span>${h.c}</span></div><div class="h-price"><b class="num">${fmtPrice(h.ppm)}</b><span>למ״ר</span></div><div class="h-yoy"><i class="ti ti-trending-up"></i><b class="num">+${h.yoy}%</b><span>בשנה האחרונה</span></div><div class="h-dem"><div class="bar"><i style="width:${h.dem}%"></i></div><span>ביקוש <b class="num">${h.dem}</b></span></div><button class="btn btn-line" data-hood="${h.n}">נכסים בשכונה</button></div>`).join('');
}
function showHood(n) {
if (S.mode !== 'buy') setMode('buy');
smartApply(smartParse(n), n); S.q = n; S.limit = 6; S.area = null; resetAreaUI(); renderAll();
goTo('listings');
const k = filtered().length; toast(k ? `נמצאו ${k} נכסים ב${n}` : `אין כרגע נכסים לדוגמה ב${n}`);
}
function initExtras() {
loadFav(); favSync(); cmpSync(); initHoods(); renderGrid();
$('#sortSel').addEventListener('change', e => { S.sort = e.target.value; S.limit = 6; renderGrid(); });
$('#favOnly').addEventListener('click', e => { S.favOnly = !S.favOnly; e.currentTarget.setAttribute('aria-pressed', String(S.favOnly)); S.limit = 6; renderGrid(); });
$('#moreBtn').addEventListener('click', () => { S.limit += 6; renderGrid(); });
$('#cmpGo').addEventListener('click', openCompare);
$('#cmpClear').addEventListener('click', () => { S.cmp = []; cmpSync(); });
document.addEventListener('click', e => {
const t = e.target;
if (t.closest('#favBtn,#mbFav,#navFav')) { const nv = $('#nav'); if (nv && nv.classList.contains('open')) $('#navClose').click(); openFavs(); return; }   // #navFav — בתפריט ☰ באתר בטלפון
const ol = t.closest('[data-open-listing]'); if (ol) { openListing(ol.dataset.openListing); return; }
if (t.closest('[data-show-favs]')) { closeDlg(); S.favOnly = true; $('#favOnly').setAttribute('aria-pressed', 'true'); renderGrid(); goTo('listings'); return; }
const hd = t.closest('[data-hood]'); if (hd) { showHood(hd.dataset.hood); return; }
const ask = t.closest('[data-ask]'); if (ask) { openDlg('contact', { l: LISTINGS.find(x => x.id === ask.dataset.ask) }); return; }
const cc = t.closest('[data-calc]'); if (cc) {
const l = LISTINGS.find(x => x.id === cc.dataset.calc), inp = $('#mAmt'); closeDlg();
if (inp) { inp.value = clamp(Math.round(l.price * .7 / 50000) * 50000, +inp.min, +inp.max); inp.dispatchEvent(new Event('input', { bubbles: true })); }
goTo('calc'); toast('סכום ההלוואה הוגדר ל-70% ממחיר הנכס. אפשר לשנות.'); return;
}
});
const grid = $('#grid');
if (matchMedia('(hover:hover)').matches) grid.addEventListener('pointermove', e => { const c = e.target.closest('.card'); if (!c) return; const b = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - b.left) + 'px'); c.style.setProperty('--my', (e.clientY - b.top) + 'px'); });
const bar = $('#progress'), sky = $('#skyline'); let ticking = false;
const onScroll = () => { ticking = false; const h = document.documentElement.scrollHeight - innerHeight; if (bar) bar.style.transform = `scaleX(${h > 0 ? clamp(scrollY / h, 0, 1) : 0})`; if (sky && !reduce && scrollY < 900) sky.style.transform = `translateY(${(scrollY * .14).toFixed(1)}px)`; };
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();
}
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? escH(u) : '#';
const ART_CATS = [
{ id: 'market',     name: 'שוק ומחירים',     icon: 'ti-chart-line' },
{ id: 'mortgage',   name: 'משכנתאות וריבית', icon: 'ti-calculator' },
{ id: 'new',        name: 'פרויקטים ותכנון', icon: 'ti-building-skyscraper' },
{ id: 'rent',       name: 'שכירות',          icon: 'ti-key' },
{ id: 'commercial', name: 'מסחרי',           icon: 'ti-briefcase' },
{ id: 'law',        name: 'חוק ומיסוי',      icon: 'ti-gavel' },
{ id: 'cars',       name: 'רכב',             icon: 'ti-car' },
{ id: 'abroad',     name: 'נדל״ן בחו״ל',     icon: 'ti-world' },
{ id: 'guide',      name: 'מדריכים',         icon: 'ti-book-2' }
];
const VERIFY = {
confirmed:  { t: 'אומת',          i: 'ti-circle-check', k: 'ok' },
partial:    { t: 'אומת חלקית',    i: 'ti-alert-triangle', k: 'mid' },
unverified: { t: 'לא אומת',       i: 'ti-help-circle', k: 'no' }
};
const SAMPLE_ARTICLES = [
{ id: 's1', sample: true, category: 'law', date: '', title: 'מס רכישה: איך מחשבים אותו ומה כדאי לבדוק לפני החתימה', dek: 'המס מחושב במדרגות ולא באחוז אחד מהמחיר. כך קוראים את החישוב.',
body: [{ h: 'איך זה עובד', p: 'מס הרכישה לא נגבה כאחוז אחד מכל המחיר. הוא מחושב במדרגות: כל חלק מהמחיר מחויב בשיעור משלו. לכן ההפרש בין דירה יחידה לדירה נוספת גדול יותר ממה שנראה במבט ראשון.' }, { h: 'מה בודקים', p: 'לפני החתימה בודקים באתר רשות המסים מה המדרגות התקפות היום, האם הרכישה נחשבת דירה יחידה, ואם קיים פטור או הקלה. את החישוב הסופי עושה עורך הדין.' }],
claims: [{ text: 'מדרגות מס הרכישה לדירה יחידה תקפות מ-16.1.2024 עד 15.1.2028, והפטור הוא עד 1,978,745 ₪.', status: 'confirmed', note: 'מופיע במדריך רשות המסים ובאתר כל זכות. לדירה נוספת חלים שיעורים אחרים, והם נקבעו כהוראת שעה.', sources: [0, 1] }],
sources: [{ title: 'מדריך מיסוי מקרקעין 2026, טבלאות חישוב', publisher: 'gov.il', url: 'https://www.gov.il/BlobFolder/generalpage/guide-for-seller-right-in-land/he/Guides_knowrightinland_2026.pdf' }, { title: 'חישוב מס רכישה', publisher: 'כל זכות', url: 'https://www.kolzchut.org.il/he/%D7%97%D7%99%D7%A9%D7%95%D7%91_%D7%9E%D7%A1_%D7%A8%D7%9B%D7%99%D7%A9%D7%94' }], readMin: 3 },
{ id: 's2', sample: true, category: 'guide', date: '', title: 'מדריך: איך בודקים תשואה לפני שקונים דירה להשקעה', dek: 'שלוש בדיקות פשוטות שחוסכות טעויות יקרות, בלי להיות כלכלנים.',
body: [{ h: 'התשואה ברוטו', p: 'שכירות חודשית כפול 12, חלקי מחיר הדירה. דירה שנקנתה ב-2,000,000 ₪ ומושכרת ב-6,000 ₪ לחודש נותנת 3.6% ברוטו בשנה.' }, { h: 'מה מורידים', p: 'מהתשואה ברוטו מורידים ארנונה שמשלם הבעלים בתקופות ריקות, תחזוקה, ביטוח, ומס על השכירות אם הוא חל עליכם. כך מגיעים לתשואה נטו.' }, { h: 'מה משווים', p: 'משווים לשכירות של דירות דומות באותה שכונה, ולא לשכירות הכי גבוהה שראיתם במודעה אחת.' }],
claims: [{ text: '6,000 ₪ × 12 ÷ 2,000,000 ₪ = 3.6%', status: 'confirmed', note: 'חישוב אריתמטי.', sources: [] }], sources: [], readMin: 2 },
{ id: 's3', sample: true, category: 'mortgage', date: '', title: 'פריים, קבועה וצמודה: מה ההבדל בין מסלולי משכנתא', dek: 'הסבר קצר על שלושת המסלולים הנפוצים ועל השאלה הנכונה לשאול את היועץ.',
body: [{ h: 'מסלול פריים', p: 'הריבית משתנה לפי ריבית בנק ישראל. התשלום החודשי יכול לעלות או לרדת במהלך השנים.' }, { h: 'קבועה', p: 'הריבית נקבעת מראש ולא משתנה. התשלום ידוע, אבל לרוב מתחילים בריבית גבוהה יותר.' }, { h: 'צמודה למדד', p: 'הקרן מתעדכנת לפי מדד המחירים לצרכן. התשלום ההתחלתי נמוך יותר, וההתחייבות גדלה כשהמחירים עולים.' }],
claims: [], sources: [], readMin: 2 },
{ id: 's4', sample: true, category: 'rent', date: '', title: 'לפני שחותמים על חוזה שכירות: שבע בדיקות שקל לפספס', dek: 'רשימה קצרה לשוכרים: מה לבקש, מה לצלם ומה לא לוותר עליו.',
body: [{ h: 'מי המשכיר', p: 'מבקשים לוודא שהמשכיר הוא בעל הדירה או מוסמך להשכיר אותה, ומבקשים נסח טאבו עדכני.' }, { h: 'מצב הדירה', p: 'מצלמים את הדירה ביום הכניסה: קירות, רצפות, ברזים ומכשירים. התמונות עם תאריך חוסכות ויכוחים בסוף החוזה.' }, { h: 'מה כתוב בחוזה', p: 'בודקים מי משלם ועד בית וארנונה, מי מתקן תקלות, מה תקופת ההודעה המוקדמת, ומה גובה הערבות ומתי היא חוזרת.' }],
claims: [], sources: [], readMin: 2 },
{ id: 's5', sample: true, category: 'cars', date: '', title: 'קונים רכב יד שנייה: חמש בדיקות לפני שמעבירים כסף', dek: 'מה בודקים במאגר, במכון ובמסמכים — כדי לא לקנות רכב עם הפתעות.',
body: [{ h: 'מספר הרישוי', p: 'מזינים את מספר הרישוי במאגר הרכב הפתוח של משרד התחבורה ובודקים שהיצרן, הדגם והשנה תואמים למה שהמוכר אמר, ומה הייתה הבעלות הקודמת.' }, { h: 'בדיקה במכון', p: 'בדיקה במכון מורשה לפני הקנייה מגלה תאונות ותיקונים שלא רואים בעין. כדאי לתאם אותה מראש עם המוכר.' }, { h: 'שעבודים וחובות', p: 'לפני ההעברה בודקים שאין על הרכב שעבוד או עיקול, ומבצעים את העברת הבעלות יחד, בדואר או באתר משרד התחבורה.' }],
claims: [], sources: [], readMin: 3 },
{ id: 's6', sample: true, category: 'cars', date: '', title: 'הלוואה לרכב או ליסינג: שלוש שאלות שעוזרות להחליט', dek: 'ההחזר החודשי הוא רק חלק מהתמונה. כך משווים בין מסלולים.',
body: [{ h: 'כמה תשלמו בסך הכול', p: 'מחשבים את סך כל התשלומים לאורך התקופה, כולל מקדמה ותשלום בלון בסוף, ולא רק את ההחזר החודשי.' }, { h: 'של מי הרכב בסוף', p: 'בהלוואה הרכב שלכם. בליסינג תפעולי מחזירים אותו בסוף התקופה. זה משנה את ההחלטה.' }, { h: 'מה קורה אם רוצים לצאת', p: 'שואלים מראש מה העמלה על פירעון מוקדם או על החזרת רכב לפני הזמן.' }],
claims: [], sources: [], readMin: 2 }
];
let ARTS = { list: SAMPLE_ARTICLES, sample: true, updated: '' }, ART_CAT = 'all';
function daysSince(ds) { if (!ds) return 0; const d = new Date(ds + 'T00:00:00'); return Math.max(0, Math.round((Date.now() - d.getTime()) / 864e5)); }
function artDate(a) { return a.sample || !a.date ? 'דוגמה' : dateLabel(daysSince(a.date))[0]; }
function artCat(id) { return ART_CATS.find(c => c.id === id) || ART_CATS[ART_CATS.length - 1]; }
function artPhoto(a) {                          // תצלום אמיתי לכל כתבה: מהכתבה עצמה, ואם אין, תצלום לפי קטגוריה
if (a.image && a.image.url) return { url: a.image.url, by: a.image.credit || '' };
const B = CONFIG.buildings, C = CONFIG.cities, pick = { market: C[0], mortgage: B[3], new: B[1], rent: B[2], commercial: C[4], law: B[0], guide: C[2] }[a.category] || C[0];
return pick && pick.image ? { url: imgURL(pick.image, 800), by: pick.by } : null;
}
function artArt(a, i) {
const cols = [['var(--mint)', 'var(--brand-3)', 'var(--brand)'], ['var(--sand)', 'var(--mint-3)', 'var(--brand-2)'], ['var(--blue-soft)', 'rgb(var(--blue-rgb) / .5)', 'var(--blue)']];
const c = cols[ART_CATS.findIndex(x => x.id === a.category) % 3 || 0], r = rng(40 + i * 7); let bars = '';
for (let k = 0; k < 9; k++) { const h = 20 + r() * 70; bars += `<rect x="${20 + k * 34}" y="${100 - h}" width="22" height="${h}" rx="5" fill="${c[1 + (k % 2)]}" opacity="${.5 + r() * .5}"/>`; }
const ph = artPhoto(a);
return `<svg viewBox="0 0 340 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="340" height="100" fill="${c[0]}"/>${bars}</svg>${ph ? `<img class="art-ph" src="${safeUrl(ph.url)}" alt="" loading="lazy" decoding="async">` : ''}`;
}
function renderArticles() {
const tabs = $('#artTabs'), box = $('#posts'); if (!tabs || !box) return;
const have = new Set(ARTS.list.map(a => a.category));
tabs.innerHTML = [{ id: 'all', name: 'הכל', icon: 'ti-layout-grid' }, ...ART_CATS.filter(c => have.has(c.id))].map(c => `<button type="button" role="tab" class="ct" data-artcat="${c.id}" aria-selected="${c.id === ART_CAT}"><i class="ti ${c.icon}"></i>${c.name}</button>`).join('');
const list = ARTS.list.filter(a => ART_CAT === 'all' || a.category === ART_CAT).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
box.classList.toggle('few', list.length < 3);
box.innerHTML = (list.length && LANG !== 'he' ? '<p class="a-flag"><i class="ti ti-info-circle"></i>הכתבות באתר כתובות בעברית.</p>' : '') + (list.length ? list.map((a, i) => `<article class="post"><div class="art">${artArt(a, i)}</div>
<div class="body"><div class="meta"><span class="ccat"><i class="ti ${artCat(a.category).icon}"></i>${artCat(a.category).name}</span><span class="${a.sample ? 'sample' : ''}">${artDate(a)}</span><span>${a.readMin || 3} דקות קריאה</span></div>
<h3${HE_ONLY}><button type="button" class="post-link" data-art="${escH(a.id)}">${escH(a.title)}</button></h3><p${HE_ONLY}>${escH(a.dek || '')}</p>
<div class="acts"><span class="vbadge">${vSummary(a)}</span><span class="sp"><button class="act" data-share-art="${escH(a.id)}" data-k="wa" aria-label="שיתוף בוואטסאפ"><i class="ti ti-brand-whatsapp"></i></button><button class="act" data-share-art="${escH(a.id)}" data-k="copy" aria-label="העתקת קישור"><i class="ti ti-link"></i></button></span></div></div></article>`).join('')
: '<p class="empty">עוד אין כתבות בקטגוריה הזו.</p>');
const st = $('#artStatus');
if (ARTS.sample) { st.hidden = false; st.innerHTML = '<i class="ti ti-info-circle"></i>אלה כתבות לדוגמה, כדי להראות איך תיראה התצוגה. כשהמערכת היומית תופעל, כאן יופיעו כתבות אמיתיות עם מקורות.'; }
else if (ARTS.updated) { st.hidden = false; st.innerHTML = `<i class="ti ti-refresh"></i>עודכן ${dateLabel(daysSince(ARTS.updated.slice(0, 10)))[0]}. הכתבות נכתבות אוטומטית ונבדקות מול מקורות לפני פרסום.`; }
else st.hidden = true;
}
function vSummary(a) {
const c = a.claims || []; if (!c.length) return '<i class="ti ti-file-text"></i>ללא נתונים לבדיקה';
const ok = c.filter(x => x.status === 'confirmed').length, p = c.filter(x => x.status === 'partial').length;
return `<i class="ti ti-shield-check"></i>${ok === c.length ? 'כל הנתונים אומתו' : `${ok} מתוך ${c.length} נתונים אומתו${p ? `, ${p} חלקית` : ''}`}`;
}
function openArticle(id) {
const a = ARTS.list.find(x => x.id === id); if (!a) return;
const cat = artCat(a.category), src = a.sources || [];
const body = (a.body || []).map(b => typeof b === 'string' ? `<p>${escH(b)}</p>` : `${b.h ? `<h4>${escH(b.h)}</h4>` : ''}<p>${escH(b.p)}</p>`).join('');
const claims = (a.claims || []).map(c => { const v = VERIFY[c.status] || VERIFY.unverified;
return `<li class="cl ${v.k}"><span class="chip-v"><i class="ti ${v.i}"></i>${v.t}</span><div><b>${escH(c.text)}</b>${c.note ? `<small>${escH(c.note)}</small>` : ''}${(c.sources || []).length ? `<small>מקורות: ${(c.sources || []).map(n => `<a href="#a-src-${+n + 1}" data-jump>[${+n + 1}]</a>`).join(' ')}</small>` : ''}</div></li>`; }).join('');
const html = `<h3 id="dlgTitle">${escH(a.title)}</h3>
<div class="a-meta"><span class="ccat"><i class="ti ${cat.icon}"></i>${cat.name}</span><span class="${a.sample ? 'sample' : ''}">${artDate(a)}</span><span>${a.readMin || 3} דקות קריאה</span></div>
${a.sample ? '<p class="a-flag"><i class="ti ti-info-circle"></i>כתבה לדוגמה, כדי להראות את התצוגה. אין להסתמך עליה כייעוץ.</p>' : ''}
${LANG !== 'he' ? '<p class="a-flag"><i class="ti ti-info-circle"></i>הכתבות באתר כתובות בעברית.</p>' : ''}<div${HE_ONLY}><p class="a-dek">${escH(a.dek || '')}</p><div class="a-body">${body}</div></div>
<section class="a-verify"><h4><i class="ti ti-shield-check"></i>מה נבדק בכתבה</h4>${claims ? `<ul>${claims}</ul>` : '<p class="a-none">הכתבה לא כוללת נתונים מספריים שדורשים בדיקה.</p>'}</section>
${src.length ? `<section class="a-src"><h4><i class="ti ti-links"></i>מקורות</h4><ol>${src.map((s, n) => `<li id="a-src-${n + 1}"><a href="${safeUrl(s.url)}" target="_blank" rel="noopener noreferrer">${escH(s.title)}</a>${s.publisher ? `<span>${escH(s.publisher)}</span>` : ''}</li>`).join('')}</ol></section>` : ''}
<p class="a-note">${a.sample ? '' : 'הכתבה נכתבה אוטומטית על בסיס המקורות שלמעלה ונבדקה מולם. '}אין בה ייעוץ השקעות, משפטי או מיסוי. מצאתם טעות? <a href="?open=contact" data-open="contact">כתבו לנו</a> ונתקן.</p>
<div class="ld-tools"><button class="tl" data-share-art="${escH(a.id)}" data-k="wa"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</button><button class="tl" data-share-art="${escH(a.id)}" data-k="copy"><i class="ti ti-link"></i>העתקת קישור</button><button class="tl" data-print><i class="ti ti-printer"></i>הדפסה</button></div>`;
openDlg('html', { html, wide: true });
}
async function initArticles() {
const box = $('#posts'); if (!box) return;
renderArticles();
box.addEventListener('error', e => { if (e.target.classList && e.target.classList.contains('art-ph')) e.target.remove(); }, true);
document.addEventListener('click', e => {
const t = e.target, tab = t.closest('[data-artcat]'), op = t.closest('[data-art]'), sh = t.closest('[data-share-art]'), jp = t.closest('[data-jump]');
if (tab) { ART_CAT = tab.dataset.artcat; renderArticles(); }
if (op) { e.preventDefault(); openArticle(op.dataset.art); }
if (jp) { e.preventDefault(); const el = $(jp.getAttribute('href'), dlgBody); if (el) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
if (sh) {
const a = ARTS.list.find(x => x.id === sh.dataset.shareArt); if (!a) return; const url = location.href.split('#')[0] + '#blog';
if (sh.dataset.k === 'copy') { navigator.clipboard && navigator.clipboard.writeText(url).then(() => toast('הקישור הועתק'), () => toast('לא הצלחנו להעתיק')); }
else window.open(`https://wa.me/?text=${encodeURIComponent('NexIL: ' + a.title + ' ' + url)}`, '_blank', 'noopener');
}
});
if (location.protocol === 'file:') return;    // נפתח כקובץ מקומי: אין שרת, נשארות כתבות הדוגמה
try {                                         // קובץ הכתבות האמיתי. אם אין, נשארות הדוגמאות
const r = await fetch(CONFIG.articlesUrl + '?v=' + Math.floor(Date.now() / 36e5), { cache: 'no-cache' });
if (!r.ok) return; const j = await r.json();
const list = (j.articles || []).filter(a => a && a.id && a.title && Array.isArray(a.body) && a.body.length);
if (list.length) { ARTS = { list, sample: !!j.sample, updated: j.updated || '' }; ART_CAT = 'all'; renderArticles(); }
} catch (e) { /* נשארות כתבות הדוגמה */ }
}
const TAX = {
from: '16.1.2024',                                   // דירה יחידה: אומת מול מדריך רשות המסים (gov.il) ו"כל זכות": תקפות 16.1.2024-15.1.2028. דירה נוספת: 8%/10% הוראת שעה, בדוק הארכה אחרי 2.2027.
single: [[1978745, 0], [2347040, .035], [6055070, .05], [20183565, .08], [Infinity, .10]],
extra:  [[6055070, .08], [Infinity, .10]],
vat: .18, appraiser: 2000
};
function taxOn(price, br) { let prev = 0, t = 0; for (const [lim, rate] of br) { if (price > prev) t += (Math.min(price, lim) - prev) * rate; prev = lim; if (price <= lim) break; } return t; }
function initCost() {
const p = $('#cPrice'); if (!p) return; let type = 'single';
const bro = $('#cBroker'), broP = $('#cBrokerPct'), law = $('#cLawyer'), lawP = $('#cLawyerPct'), mor = $('#cMortgage');
function calc() {
const price = +p.value, vat = 1 + TAX.vat, tax = taxOn(price, TAX[type]);
const rows = [['מס רכישה', tax]];
if (law.checked) rows.push([`עורך דין (${lawP.value}% + מע״מ)`, price * (+lawP.value || 0) / 100 * vat]);
if (bro.checked) rows.push([`תיווך (${broP.value}% + מע״מ)`, price * (+broP.value || 0) / 100 * vat]);
if (mor.checked) rows.push(['שמאי למשכנתא (הערכה)', TAX.appraiser * vat]);
const tot = rows.reduce((s, r) => s + r[1], 0);
$('#cPriceO').textContent = short(price); $('#cTotal').textContent = fmtPrice(Math.round(tot / 100) * 100);
$('#cKv').innerHTML = rows.map(r => `<div><span>${r[0]}</span><b class="num">${fmtPrice(Math.round(r[1] / 10) * 10)}</b></div>`).join('') + `<div class="tot"><span>מחיר + עלויות</span><b class="num">${short(Math.round(price + tot))}</b></div><div><span>העלויות כאחוז מהמחיר</span><b class="num">${(tot / price * 100).toFixed(1)}%</b></div>`;
$('#cNote').textContent = `מס הרכישה מחושב לפי המדרגות שנכנסו לתוקף ב-${TAX.from}. ${type === 'extra' ? 'השיעורים לדירה נוספת (8% ו-10%) נקבעו כהוראת שעה, ויש לבדוק אם היא עדיין בתוקף בתאריך הרכישה. ' : ''}לפני החלטה בדקו בסימולטור של רשות המסים. אחוזי עורך הדין והתיווך אפשר לשנות. לא כולל שיפוץ, ריהוט והובלה.`;
}
[p, bro, broP, law, lawP, mor].forEach(i => i.addEventListener('input', calc));
$('#cType').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; type = b.dataset.t; $$('#cType button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); calc(); });
calc();
}
const CHECK = [
['לפני הביקור', ['לבקש נסח טאבו עדכני: בעלות, שעבודים והערות אזהרה', 'לבדוק מחירי עסקאות אמיתיות באותו רחוב', 'לברר שיש היתר בנייה, ובבניין חדש גם טופס 4', 'לשאול על דמי ועד בית, ארנונה וחובות קודמים']],
['בתוך הדירה', ['לפתוח את כל הברזים ולבדוק לחץ וניקוז', 'לחפש רטיבות ועובש: פינות, מתחת לחלונות, תקרת חדר הרחצה', 'להפעיל את המזגנים ואת הדוד ולבדוק את לוח החשמל', 'לבדוק חלונות, תריסים ודלתות: נסגרים, נאטמים ואין חריקות', 'לבדוק את הממ״ד: דלת, חלון וגודל אמיתי', 'לעמוד בחלון ולהקשיב לרעש מהרחוב']],
['בבניין ובסביבה', ['מעלית וחדר מדרגות במצב תקין', 'חניה: האם רשומה, מקורה ונגישה', 'לחזור בשעה אחרת ביום ולראות איך השכונה נראית', 'זמן הליכה לתחבורה, גן ילדים ובית ספר']],
['לפני החתימה', ['עורך דין בודק את החוזה לפני שמשלמים מקדמה', 'מועדי תשלום ופינוי כתובים במפורש', 'רשימה כתובה של מה נשאר בדירה ומה לא', 'חישוב מלא של עלות הרכישה, כולל מסים ושכר טרחה']]
];
function checkState() { try { return JSON.parse(localStorage.getItem('nadlanplus_check') || '{}'); } catch (e) { return {}; } }
function openChecklist() {
const st = checkState(); let n = 0, tot = 0;
const groups = CHECK.map(([g, items], gi) => `<fieldset class="chk"><legend>${g}</legend>${items.map((t, ii) => { const k = gi + '-' + ii; tot++; if (st[k]) n++; return `<label><input type="checkbox" data-ck="${k}" ${st[k] ? 'checked' : ''}><span>${t}</span></label>`; }).join('')}</fieldset>`).join('');
openDlg('html', { wide: true, html: `<h3 id="dlgTitle">צ׳קליסט ביקור בדירה</h3><p style="color:var(--muted)">מסמנים תוך כדי הביקור. הסימונים נשמרים במכשיר שלכם.</p><div class="chk-bar"><span id="ckOut">${n} מתוך ${tot}</span><div class="chk-prog"><i id="ckBar" style="width:${n / tot * 100}%"></i></div></div>${groups}<div class="ld-tools"><button class="tl" data-print><i class="ti ti-printer"></i>הדפסה</button><button class="tl" id="ckReset"><i class="ti ti-refresh"></i>איפוס</button></div>` });
}
document.addEventListener('change', e => {
const c = e.target.closest('[data-ck]'); if (!c) return; const st = checkState(); st[c.dataset.ck] = c.checked; try { localStorage.setItem('nadlanplus_check', JSON.stringify(st)); } catch (x) { /* בלי שמירה */ }
const all = $$('[data-ck]', dlgBody), n = all.filter(i => i.checked).length; $('#ckOut').textContent = `${n} מתוך ${all.length}`; $('#ckBar').style.width = (n / all.length * 100) + '%';
});
const A11Y = [['big', 'ti-letter-case', 'הגדלת טקסט'], ['bigger', 'ti-zoom-in', 'הגדלה נוספת'], ['contrast', 'ti-contrast-2', 'ניגודיות גבוהה'], ['links', 'ti-link', 'הדגשת קישורים'], ['still', 'ti-player-pause', 'עצירת אנימציות']];
function initA11y() {
let st = {}; try { st = JSON.parse(localStorage.getItem('nadlanplus_a11y') || '{}'); } catch (e) { /* ברירת מחדל */ }
const root = document.documentElement, box = document.createElement('div'); box.className = 'a11y'; box.id = 'a11y';
box.innerHTML = `<button type="button" class="a11y-fab" aria-expanded="false" aria-controls="a11yList" aria-label="תפריט נגישות"><i class="ti ti-accessible"></i></button><div class="a11y-list" id="a11yList" role="group" aria-label="התאמות נגישות">${A11Y.map(([k, i, t]) => `<button type="button" data-a11y="${k}" aria-pressed="false"><i class="ti ${i}"></i>${t}</button>`).join('')}<button type="button" data-a11y="reset"><i class="ti ti-refresh"></i>איפוס</button><a href="?doc=access" data-legal="access">הצהרת נגישות</a>${npVer() ? `<span class="a11y-ver" translate="no">v ${npVer().slice(0, 7)}</span>` : ''}</div>`;
document.body.appendChild(box);
function apply() {
A11Y.forEach(([k]) => { root.classList.toggle('a11y-' + k, !!st[k]); const b = $(`[data-a11y="${k}"]`, box); if (b) b.setAttribute('aria-pressed', String(!!st[k])); });
if (st.still) { clearInterval(initCities.t); if (window.__phHero) clearInterval(window.__phHero.timer); }
try { localStorage.setItem('nadlanplus_a11y', JSON.stringify(st)); } catch (e) { /* בלי שמירה */ }
}
const fab = $('.a11y-fab', box);
fab.addEventListener('click', () => { const o = box.classList.toggle('open'); fab.setAttribute('aria-expanded', String(o)); });
box.addEventListener('click', e => { const b = e.target.closest('[data-a11y]'); if (!b) return; if (b.dataset.a11y === 'reset') st = {}; else st[b.dataset.a11y] = !st[b.dataset.a11y]; apply(); });
document.addEventListener('click', e => { if (!box.contains(e.target)) { box.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { box.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); } });
apply();
}
function initVoice() {
const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('#micBtn'); if (!SR || !b) return; b.hidden = false; let rec = null;
b.addEventListener('click', () => {
if (rec) { rec.stop(); return; }
rec = new SR(); rec.lang = { he: 'he-IL', en: 'en-US', ar: 'ar-IL' }[LANG]; rec.interimResults = false; rec.maxAlternatives = 1;
rec.onresult = e => { const q = $('#q'); q.value = e.results[0][0].transcript.replace(/[.,!?]+$/, ''); q.dispatchEvent(new Event('input', { bubbles: true })); q.focus(); };
rec.onerror = () => toast('לא הצלחנו לשמוע. נסו שוב או הקלידו.');
rec.onend = () => { rec = null; b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); };
b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); try { rec.start(); } catch (e) { rec = null; b.classList.remove('on'); }
});
}
function initV3() {
initCost(); initA11y(); initVoice();
const cl = $('#openChecklist'); if (cl) cl.addEventListener('click', openChecklist);
document.addEventListener('click', e => {
const t = e.target, wa = t.closest('[data-wa]'), pr = t.closest('[data-print]'), rs = t.closest('#ckReset');
if (wa) { const l = LISTINGS.find(x => x.id === wa.dataset.wa); if (l) window.open('https://wa.me/?text=' + encodeURIComponent(`${l.street}, ${l.city}, ${money(l)} (נכס לדוגמה ב-NexIL) ${location.href.split('#')[0]}`), '_blank', 'noopener'); }
if (pr) window.print();
if (rs) { try { localStorage.removeItem('nadlanplus_check'); } catch (x) { /* ללא שמירה */ } openChecklist(); }
});
}
const COMMUTE_DEST = {
azrieli:  { name: 'מגדלי עזריאלי, תל אביב', short: 'עזריאלי',       lat: 32.0745, lng: 34.7920 },
hahayal:  { name: 'רמת החייל, תל אביב',     short: 'רמת החייל',     lat: 32.1110, lng: 34.8390 },
bursa:    { name: 'הבורסה, רמת גן',          short: 'הבורסה',        lat: 32.0840, lng: 34.8030 },
tau:      { name: 'אוניברסיטת תל אביב',      short: 'האוניברסיטה',   lat: 32.1133, lng: 34.8044 },
ichilov:  { name: 'בית החולים איכילוב',      short: 'איכילוב',       lat: 32.0800, lng: 34.7895 },
pituach:  { name: 'הרצליה פיתוח',            short: 'הרצליה פיתוח',  lat: 32.1620, lng: 34.8100 }
};
const COMMUTE_MODES = {
car:     { name: 'רכב',            icon: 'ti-car',     kmh: 24, fixed: 6 },
transit: { name: 'תחבורה ציבורית', icon: 'ti-bus',     kmh: 15, fixed: 11 },
bike:    { name: 'אופניים',        icon: 'ti-bike',    kmh: 14, fixed: 2 }
};
function commuteMin(l, c = S.commute) {
if (!c) return 0;
const d = COMMUTE_DEST[c.dest], m = COMMUTE_MODES[c.mode], R = 6371, rad = x => x * Math.PI / 180;
const a = Math.sin(rad(d.lat - l.lat) / 2) ** 2 + Math.cos(rad(l.lat)) * Math.cos(rad(d.lat)) * Math.sin(rad(d.lng - l.lng) / 2) ** 2;
const km = 2 * R * Math.asin(Math.sqrt(a)) * 1.35;                      // תוספת לעיקולי הדרך
return Math.max(4, Math.round(km / m.kmh * 60 + m.fixed));
}
function initCommute() {
const btn = $('#commuteBtn'), panel = $('#commutePanel'), sel = $('#cpDest'), seg = $('#cpMode'), rng = $('#cpMax'), out = $('#cpMaxO');
let mode = 'transit';
sel.innerHTML = Object.entries(COMMUTE_DEST).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('');
seg.innerHTML = Object.entries(COMMUTE_MODES).map(([k, m]) => `<button type="button" data-cm="${k}" aria-pressed="${k === mode}"><i class="ti ${m.icon}"></i>${m.name}</button>`).join('');
seg.addEventListener('click', e => { const b = e.target.closest('[data-cm]'); if (!b) return; mode = b.dataset.cm; $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b)); });
rng.addEventListener('input', () => out.textContent = rng.value);
btn.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; btn.setAttribute('aria-expanded', open); if (open) sel.focus(); });
$('#cpApply').addEventListener('click', () => {
S.commute = { dest: sel.value, mode, max: +rng.value }; S.limit = 6;
btn.setAttribute('aria-pressed', 'true'); $('#commuteLbl').textContent = `עד ${rng.value} דק׳ ל${COMMUTE_DEST[sel.value].short}`;
panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); renderAll();
const n = filtered().length; toast(n ? `${n} נכסים בטווח של ${rng.value} דקות (הערכה)` : 'אין נכסים בטווח הזה. נסו להגדיל את זמן הנסיעה.');
});
$('#cpClear').addEventListener('click', () => {
S.commute = null; btn.setAttribute('aria-pressed', 'false'); $('#commuteLbl').textContent = 'זמן נסיעה';
panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); renderAll();
});
}
function initAfford() {
const seg = $('#mMode'), eq = $('#aEq'), inc = $('#aInc'), sh = $('#aShare'), rate = $('#mRate'), yrs = $('#mYrs');
let maxPrice = 0;
seg.addEventListener('click', e => {
const b = e.target.closest('[data-m]'); if (!b) return;
$$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b));
$$('#calc .m-pay').forEach(x => x.hidden = b.dataset.m !== 'pay'); $$('#calc .m-aff').forEach(x => x.hidden = b.dataset.m !== 'aff');
calc();
});
function calc() {
const E = +eq.value, I = +inc.value, share = +sh.value, r = +rate.value / 1200, n = +yrs.value * 12;
const pm = I * share / 100, loanByPay = pm * (1 - Math.pow(1 + r, -n)) / r;
const byEquity = E / .25, byPay = E + loanByPay;
maxPrice = Math.floor(Math.min(byEquity, byPay) / 10000) * 10000;
const loan = Math.max(0, maxPrice - E), limit = byEquity < byPay ? 'ההון העצמי (מימון עד 75%)' : 'ההחזר החודשי';
$('#aEqO').textContent = short(E); $('#aIncO').textContent = fmtPrice(I); $('#aShareO').textContent = share + '%';
$('#aOut').textContent = short(maxPrice);
$('#aKv').innerHTML = `<div><span>משכנתא</span><b class="num">${short(Math.round(loan / 1000) * 1000)}</b></div><div><span>החזר חודשי</span><b class="num">${fmtPrice(Math.round(Math.min(pm, loan * r / (1 - Math.pow(1 + r, -n)))))}</b></div><div><span>מה מגביל אתכם</span><b>${limit}</b></div>`;
}
[eq, inc, sh, rate, yrs].forEach(i => i.addEventListener('input', calc)); calc();
$('#aGo').addEventListener('click', () => {
if (S.mode !== 'buy') setMode('buy');
const R = RANGES[rkey()].price; S.src.price = 'own'; rPrice.val(R[0], Math.min(maxPrice, R[1]));   // גם המינימום מתאפס: "מעל 3 מיליון" מחיפוש קודם לא נשאר
goTo('listings');
toast(`מוצגות דירות עד ${short(maxPrice)}`);
});
}
const SAVED_KEY = 'nadlanplus_saved';
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || []; } catch (e) { return []; } };
const storeSaved = v => { try { localStorage.setItem(SAVED_KEY, JSON.stringify(v.slice(0, 5))); } catch (e) { /* בלי שמירה */ } };
function savedVals(x) {   // S.mode ו-S.sub כבר של החיפוש
const t = smartVals(smartParse(x.q)), old = x.kind === undefined;
return { kind: old ? t.kind : x.kind, price: x.price || (old && t.price) || null, size: x.size || (old && t.size) || null, rooms: x.rooms || [] };
}
function withSaved(x, fn) {   // כאילו החיפוש השמור פעיל עכשיו, ובסוף הכול חוזר למקום
const keep = { mode: S.mode, sub: S.sub, q: S.q, kind: S.kind, price: S.price, size: S.size, rooms: S.rooms, area: S.area, commute: S.commute };
Object.assign(S, { mode: x.mode, sub: x.sub || S.sub, q: x.q, area: null, commute: x.commute });
try { const v = savedVals(x); Object.assign(S, v, { rooms: new Set(v.rooms) }); return fn(v); } finally { Object.assign(S, keep); }
}
const sameRooms = (a, b) => [...(a || [])].sort().join() === [...(b || [])].sort().join();
const sameRng = (k, a, b) => (!a && !b) || (!!a && !!b && [0, 1].every(i => Math.abs(a[i] - b[i]) < RANGES[rkey()][k][2]));   // המחוון מעגל לפי הצעד שלו
const searchParts = x => withSaved(x, v => {   // מה שכבר כתוב בטקסט לא חוזר פעמיים. כל חלק ב-span משלו, כדי שיתורגם לאנגלית ולערבית
const t = smartVals(smartParse(x.q)), m = { buy: 'למכירה', rent: 'להשכרה', commercial: S.sub === 'sale' ? 'מסחרי למכירה' : 'מסחרי להשכרה', business: 'עסקים למכירה' }[x.mode], parts = x.q.includes(m) ? [] : [m]; if (x.q) parts.push(x.q);
if (v.kind && v.kind !== t.kind) parts.push(v.kind);
['price', 'size'].forEach(k => { if (v[k] && !sameRng(k, v[k], t[k])) parts.push(rngTxt(k, ...openRng(k, v[k]))); });
if (v.rooms.length && !sameRooms(v.rooms, t.rooms)) parts.push(x.rooms.map(r => ({ 1: '1-2', 5: '5+' })[r] || r).join('/') + ' חד׳');
if (x.commute) parts.push(`עד ${x.commute.max} דק׳ ל${COMMUTE_DEST[x.commute.dest].short}`);
return parts;
}), searchLabel = x => searchParts(x).join(', ');
function snapshot() {
const rng = k => narrowed(k) ? S[k] : null;
return { id: Date.now().toString(36), mode: S.mode, sub: S.sub, q: S.q.trim(), kind: S.kind || '', price: rng('price'), size: rng('size'), rooms: [...S.rooms], commute: S.commute, seen: filtered().map(l => l.id) };
}
const matchesFor = x => withSaved(x, () => filtered().map(l => l.id));
function renderSaved() {
const host = $('#savedStrip'), list = loadSaved();
host.hidden = !list.length; if (!list.length) return;
host.innerHTML = `<i class="ti ti-bell"></i><span class="ss-t">החיפושים השמורים שלך:</span>` + list.map(x => {
const ids = matchesFor(x), fresh = ids.filter(id => !x.seen.includes(id)).length;
return `<span class="ss-chip"><button type="button" data-run="${x.id}"><span>${searchParts(x).map(p => `<span>${escH(p)}</span>`).join(', ')}</span> <b class="num">${ids.length}</b>${fresh ? `<em>${fresh} חדשים</em>` : ''}</button><button type="button" class="ss-x" data-del="${x.id}" aria-label="מחיקת החיפוש"><i class="ti ti-x"></i></button></span>`;
}).join('');
}
function initSaved() {
$('#saveSearch').addEventListener('click', () => {
const snap = snapshot(), list = loadSaved().filter(x => searchLabel(x) !== searchLabel(snap));
list.unshift(snap); storeSaved(list); renderSaved();
toast('החיפוש נשמר. בביקור הבא נסמן כאן נכסים חדשים שמתאימים לו.');
});
$('#savedStrip').addEventListener('click', e => {
const del = e.target.closest('[data-del]'), run = e.target.closest('[data-run]');
if (del) { storeSaved(loadSaved().filter(x => x.id !== del.dataset.del)); renderSaved(); return; }
if (!run) return;
const list = loadSaved(), x = list.find(y => y.id === run.dataset.run); if (!x) return;
if (x.sub && x.mode === 'commercial' && x.sub !== S.sub) { S.sub = x.sub; $$('#subWrap [data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === x.sub)); setMode(x.mode); }
else if (S.mode !== x.mode) setMode(x.mode);
const v = savedVals(x), t = smartVals(smartParse(x.q)), R = RANGES[rkey()];   // קובעים את כל המסננים, כך ששום דבר מחיפוש קודם לא נשאר
S.q = x.q; $$('#q, #q2').forEach(i => { i.value = x.q; }); S.commute = x.commute; S.area = null; resetAreaUI(); S.kind = v.kind; fillKindSel(); setRooms(v.rooms);
rPrice.val(...(v.price || R.price)); rSize.val(...(v.size || R.size));
S.src = { rooms: sameRooms(v.rooms, t.rooms) ? 'text' : 'own', price: sameRng('price', v.price, t.price) ? 'text' : 'own', size: sameRng('size', v.size, t.size) ? 'text' : 'own' }; renderAll();
$('#commuteBtn').setAttribute('aria-pressed', String(!!x.commute)); $('#commuteLbl').textContent = x.commute ? `עד ${x.commute.max} דק׳ ל${COMMUTE_DEST[x.commute.dest].short}` : 'זמן נסיעה';
x.seen = matchesFor(x); storeSaved(list); renderSaved();
});
renderSaved();
}
const RECENT_KEY = 'nadlanplus_recent';
const loadRecent = () => { try { return (JSON.parse(localStorage.getItem(RECENT_KEY)) || []).filter(id => LISTINGS.some(l => l.id === id)); } catch (e) { return []; } };
function renderRecent() {
const ids = loadRecent(), wrap = $('#recentWrap'); wrap.hidden = !ids.length; if (!ids.length) return;
$('#recentRow').innerHTML = ids.map(id => { const l = LISTINGS.find(x => x.id === id);
return `<button type="button" class="rc" data-open="${l.id}"><span class="rc-art">${art(l, 'rc')}</span><span class="rc-t"><b class="num">${money(l)}</b><span>${escH(l.street)}</span><small>${escH(l.hood)}</small></span></button>`; }).join('');
}
function noteRecent(id) {
const ids = [id, ...loadRecent().filter(x => x !== id)].slice(0, 8);
try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)); } catch (e) { /* בלי שמירה */ }
renderRecent();
}
function initRecent() {
const orig = openListing;
openListing = function (id) { orig(id); if (LISTINGS.some(l => l.id === id)) noteRecent(id); };
$('#recentRow').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openListing(b.dataset.open); });
$('#recentClear').addEventListener('click', () => { try { localStorage.removeItem(RECENT_KEY); } catch (e) { /* */ } renderRecent(); });
renderRecent();
}
function initV4() { initCommute(); initAfford(); initSaved(); initRecent(); }
const VIEWS = { home: 'NexIL', listings: 'נכסים', insights: 'מחשבונים ומידע', yield: 'תשואה', foreclosure: 'כונס נכסים', abroad: 'נדל״ן בחו״ל', pro: 'מתווכים ויזמים', blog: 'בלוג', advertise: 'פרסום באתר', agents: 'משרדי תיווך וסוכנויות רכב' };
let curView = null;
const NAV = { on: false, at: 0, y: 0 };
const navMark = () => { NAV.on = true; NAV.at = performance.now(); if (curView === 'home') NAV.y = scrollY; };
function viewOf(id) {
if (id && /^(confirm\?|access_token=|error=)/.test(id)) return 'account';   // קישורים ממייל
if (!id || id === 'top' || id === 'main') return 'home';
if (VIEWS[id]) return id;
const el = document.getElementById(id), v = el && el.closest('[data-view]');
return v ? v.dataset.view : null;
}
function route(id, smooth) {
const v = viewOf(id); if (!v) return;            // עוגן שאינו עמוד (למשל בתוך חלון): לא נוגעים
const y = v === 'home' && curView && curView !== 'home' && !(NAV.on && performance.now() - NAV.at < 3000) ? NAV.y : 0; NAV.on = false;
if (v !== curView) {
$$('[data-view]').forEach(s => s.hidden = s.dataset.view !== v);
$$('.nav a, .mbar a, footer a').forEach(a => {
const h = (a.getAttribute('href') || '').slice(1), on = h && viewOf(h) === v && !a.dataset.mode && (v !== 'home' || a.closest('.mbar'));   // בסרגל התחתון גם "בית" מסומן
if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
});
const me = $('.mb-me'); if (me) { if (v === 'account') me.setAttribute('aria-current', 'page'); else me.removeAttribute('aria-current'); }
const np = window.NP_PAGE || {};   // בדף עיר שומרים על הכותרת של העיר
document.title = np.title && (v === 'listings' || v === 'home') ? np.title : v === 'home' ? HOME_TITLE : VIEWS[v] + ' | NexIL';
curView = v;
if (v === 'listings' && MAP.map) setTimeout(() => MAP.map.invalidateSize(), 60);
$$(`[data-view="${v}"] .reveal`).forEach(r => r.classList.add('in'));
}
const el = id && id !== v && id !== 'top' && document.getElementById(id);
requestAnimationFrame(() => {
if (el) el.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
else window.scrollTo({ top: y, behavior: 'auto' });
});
}
function goTo(id) {
if (location.hash.slice(1) === id) route(id, true);
else { navMark(); location.hash = id; }          // hashchange יפעיל את route
}
function initRouter() {
window.addEventListener('hashchange', () => route(location.hash.slice(1), true));
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash !== location.hash) navMark(); }, true);
document.addEventListener('click', e => {
const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); if ($('#nav').classList.contains('open')) $('#navClose').click(); goTo(g.dataset.go); }
});
$$('.reveal').forEach(r => { if (!r.closest('[data-view]')) r.classList.add('in'); });
route(location.hash.slice(1), false);
}
const ADS = {
mortgage: { icon: 'ti-building-bank', who: 'בנק או יועץ משכנתאות', t: 'כאן תופיע המודעה של הבנק או יועץ המשכנתאות שלכם', d: 'מול אנשים שבודקים עכשיו דירה ומשכנתא, לפי עיר ותקציב.' },
lawyer:   { icon: 'ti-scale', who: 'עורך דין מקרקעין', t: 'עורך דין מקרקעין? כאן פוגשים קונים לפני החתימה', d: 'מקום קבוע בעמודי כונס נכסים ובבלוג.' },
abroad:   { icon: 'ti-plane-departure', who: 'נדל״ן בחו״ל', t: 'משווקים נדל״ן בחו״ל? כאן נמצאים הקונים מישראל', d: 'חסות על מדור חו״ל, לפי מדינה ותקציב.' },
cars:     { icon: 'ti-car', who: 'יבואן, סוכנות או מימון רכב', t: 'כאן תופיע המודעה של הסוכנות או חברת המימון שלכם', d: 'מול אנשים שמחפשים עכשיו רכב ובודקים מימון.' }
};
function renderAds() { $$('.ad-slot').forEach(el => { el.innerHTML = ''; }); }   // ריק עד שהמודעות נטענות (renderAdsLive ב-app16)
function lineChart(el, { xs, series, fmt, label }) {
const W = 640, H = 270, L = 58, R = 18, T = 16, B = 34;
const all = series.flatMap(s => s.vals);
let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .12 || 1; lo -= pad; hi += pad;
const X = i => L + i * (W - L - R) / (xs.length - 1), Y = v => T + (hi - v) * (H - T - B) / (hi - lo);
const ticks = 4, grid = Array.from({ length: ticks + 1 }, (_, i) => lo + (hi - lo) * i / ticks);
const step = Math.ceil(xs.length / 6);
let s = `<svg viewBox="0 0 ${W} ${H}" aria-label="${label || ''}">`;
s += grid.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L - 8}" y="${Y(v) + 4}" class="ax" text-anchor="end">${fmt(v)}</text>`).join('');
s += xs.map((x, i) => i % step === 0 || i === xs.length - 1 ? `<text x="${X(i)}" y="${H - 10}" class="ax" text-anchor="middle">${x}</text>` : '').join('');
series.forEach(se => {
const pts = se.vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
if (se.area) s += `<polygon points="${X(0)},${H - B} ${pts} ${X(se.vals.length - 1)},${H - B}" style="fill:${se.color}" opacity=".08"/>`;
s += `<polyline points="${pts}" fill="none" style="stroke:${se.color}" stroke-width="${se.w || 2.4}" stroke-linejoin="round" stroke-linecap="round"${se.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
const li = se.vals.length - 1; s += `<circle cx="${X(li)}" cy="${Y(se.vals[li])}" r="4" style="fill:${se.color}"/>`;
});
el.innerHTML = s + '</svg>';
}
const Y_YEARS = Array.from({ length: 11 }, (_, i) => 2016 + i);
const Y_CITIES = [
['תל אביב', 60000, 125, .75, .40], ['רמת גן', 38000, 95, .80, .42], ['גבעתיים', 42000, 100, .78, .40], ['הרצליה', 42000, 100, .70, .38],
['חולון', 30000, 80, .85, .45], ['בת ים', 29000, 82, .90, .48], ['ראשון לציון', 28000, 72, .80, .42], ['פתח תקווה', 27000, 72, .85, .45],
['חיפה', 19000, 58, .65, .40], ['באר שבע', 15000, 50, .70, .45]
].map(([name, p, r, gp, gr]) => ({ name, p, r, gp, gr }));
const P_SHAPE = [.04, .03, .02, .04, .10, .16, .01, .04, .05, .04], R_SHAPE = [.04, .04, .03, .02, .05, .07, .06, .05, .04, .03];
function series(end, total, shape) {                // בונה סדרה שמסתיימת ב-end ועולה בסך total לפי צורת השנים
const raw = shape.map(x => 1 + x), prod = raw.reduce((a, b) => a * b, 1), k = Math.log(1 + total) / Math.log(prod);
const steps = raw.map(x => Math.pow(x, k)); const out = [end];
for (let i = steps.length - 1; i >= 0; i--) out.unshift(out[0] / steps[i]);
return out;
}
const cityData = c => { const P = series(c.p, c.gp, P_SHAPE), R = series(c.r, c.gr, R_SHAPE); return { P, R, Y: P.map((p, i) => R[i] * 12 / p * 100) }; };
const NAT = (() => { const ds = Y_CITIES.map(cityData); return { Y: Y_YEARS.map((_, i) => ds.reduce((a, d) => a + d.Y[i], 0) / ds.length) }; })();
const pct = (v, d = 1) => v.toFixed(d) + '%';
const cagr = (a, b, n) => Math.pow(b / a, 1 / n) - 1;
function initYield() {
const sel = $('#yCity'); sel.innerHTML = Y_CITIES.map((c, i) => `<option value="${i}">${c.name}</option>`).join('');
let metric = 'yield', hor = 10, scen = null;
const city = () => Y_CITIES[+sel.value], cs = () => getComputedStyle(document.documentElement);
function past() {
const c = city(), d = cityData(c), brand = 'var(--brand)', sun = 'var(--sun)', muted = 'var(--muted)';
const y0 = d.Y[0], y1 = d.Y[10];
$('#yKpis').innerHTML = `
<div><span>תשואה ברוטו היום</span><b class="num">${pct(y1, 2)}</b><small>לפני 10 שנים: ${pct(y0, 2)}</small></div>
<div><span>עליית מחירים בשנה</span><b class="num">${pct(cagr(d.P[0], d.P[10], 10) * 100)}</b><small>ממוצע 10 שנים</small></div>
<div><span>עליית שכירות בשנה</span><b class="num">${pct(cagr(d.R[0], d.R[10], 10) * 100)}</b><small>ממוצע 10 שנים</small></div>
<div><span>תשואה כוללת בשנה</span><b class="num">${pct((cagr(d.P[0], d.P[10], 10) * 100) + (d.Y.reduce((a, b) => a + b, 0) / 11) * .78)}</b><small>עליית ערך + שכירות נטו (הערכה)</small></div>`;
if (metric === 'yield') {
lineChart($('#yPast'), { xs: Y_YEARS, label: 'תשואה ברוטו לאורך השנים', fmt: v => v.toFixed(1) + '%', series: [{ vals: d.Y, color: brand, area: true }, { vals: NAT.Y, color: muted, dash: true, w: 1.6 }] });
$('#yLegend').innerHTML = `<span><i style="background:var(--brand)"></i>${c.name}</span><span><i class="dash"></i>ממוצע הערים בטבלה</span>`;
} else {
const ip = d.P.map(v => v / d.P[0] * 100), ir = d.R.map(v => v / d.R[0] * 100);
lineChart($('#yPast'), { xs: Y_YEARS, label: 'מדד מחירים מול מדד שכירות', fmt: v => Math.round(v), series: [{ vals: ip, color: brand, area: true }, { vals: ir, color: sun }] });
$('#yLegend').innerHTML = `<span><i style="background:var(--brand)"></i>מחירים (2016 = 100)</span><span><i style="background:var(--sun)"></i>שכירות (2016 = 100)</span>`;
}
}
function table() {
const rows = Y_CITIES.map((c, i) => { const d = cityData(c); return { i, c, y: d.Y[10], p5: d.P[10] / d.P[5] - 1, r5: d.R[10] / d.R[5] - 1 }; }).sort((a, b) => b.y - a.y);
$('#yTable').innerHTML = `<thead><tr><th>עיר</th><th>מחיר למ״ר</th><th>שכ״ד למ״ר לחודש</th><th>תשואה ברוטו</th><th>מחירים, 5 שנים</th><th>שכירות, 5 שנים</th></tr></thead><tbody>` +
rows.map(r => `<tr data-i="${r.i}"${r.i === +sel.value ? ' class="on"' : ''}><td><button type="button" class="link-btn">${r.c.name}</button></td><td class="num">${fmtPrice(r.c.p)}</td><td class="num">₪${r.c.r}</td><td class="num"><b>${pct(r.y, 2)}</b></td><td class="num">+${pct(r.p5 * 100, 0)}</td><td class="num">+${pct(r.r5 * 100, 0)}</td></tr>`).join('') + '</tbody>';
}
$('#yTable').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) { sel.value = tr.dataset.i; onCity(); } });
const ids = ['ydPrice', 'ydRent', 'ydBuy', 'ydMaint', 'ydIns', 'ydVac', 'ydMgmt', 'ydTax'], val = id => +$('#' + id).value || 0;
let deal = {};
function calcDeal() {
const P = val('ydPrice'), R = val('ydRent'), buy = P * val('ydBuy') / 100, occ = Math.max(0, 12 - val('ydVac'));
const grossYr = R * occ, exp = grossYr * (val('ydMaint') + val('ydMgmt')) / 100 + val('ydIns'), tax = R * 12 * val('ydTax') / 100;
const net = grossYr - exp - tax, inv = P + buy;
deal = { P, inv, net, R };
$('#ydOut').innerHTML = `
<div><span>תשואה ברוטו</span><b class="num">${P ? pct(R * 12 / P * 100, 2) : '—'}</b></div>
<div class="hl"><span>תשואה נטו</span><b class="num">${inv ? pct(net / inv * 100, 2) : '—'}</b></div>
<div><span>נשאר בכיס בחודש</span><b class="num">${fmtPrice(Math.round(net / 12))}</b></div>
<div><span>שנים להחזר ההשקעה משכירות</span><b class="num">${net > 0 ? (inv / net).toFixed(0) : '—'}</b></div>`;
future();
}
ids.forEach(id => $('#' + id).addEventListener('input', calcDeal));
function defaults() {
const d = cityData(city()), g = cagr(d.P[0], d.P[10], 10) * 100;
scen = [{ k: 'שמרני', g: 0.5, r: 1.5, c: 'var(--muted)' }, { k: 'בסיסי', g: +(g * .55).toFixed(1), r: 3, c: 'var(--brand)' }, { k: 'אופטימי', g: +(g * .9).toFixed(1), r: 4, c: 'var(--sun)' }];
$('#yScen').innerHTML = scen.map((s, i) => `<div class="sc"><b style="color:${s.c}">${s.k}</b>
<label><span>עליית ערך בשנה</span><input type="number" step="0.1" data-sc="${i}" data-f="g" value="${s.g}">%</label>
<label><span>עליית שכירות בשנה</span><input type="number" step="0.1" data-sc="${i}" data-f="r" value="${s.r}">%</label></div>`).join('');
}
$('#yScen').addEventListener('input', e => { const t = e.target.closest('[data-sc]'); if (!t) return; scen[+t.dataset.sc][t.dataset.f] = +t.value || 0; future(); });
$('#yHor').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; hor = +b.dataset.h; $$('#yHor button').forEach(x => x.setAttribute('aria-pressed', x === b)); future(); });
function future() {
if (!scen || !deal.P) return;
const xs = Array.from({ length: hor + 1 }, (_, i) => i === 0 ? 'היום' : 'שנה ' + i);
const res = scen.map(s => {
let cum = 0; const vals = [deal.inv];
for (let t = 1; t <= hor; t++) { cum += deal.net * Math.pow(1 + s.r / 100, t - 1); vals.push(deal.P * Math.pow(1 + s.g / 100, t) + cum); }
const end = vals[hor], value = deal.P * Math.pow(1 + s.g / 100, hor);
return { s, vals, end, value, cum, ann: cagr(deal.inv, end, hor) };
});
lineChart($('#yFut'), { xs: xs.map((x, i) => i === 0 ? 'היום' : i), label: 'שווי כולל לפי תרחיש', fmt: v => short(Math.round(v / 1000) * 1000), series: res.map(r => ({ vals: r.vals, color: r.s.c, dash: r.s.k === 'שמרני' })) });
$('#yFutTbl').innerHTML = `<thead><tr><th>תרחיש</th><th>שווי הדירה בעוד ${hor} שנים</th><th>שכירות נטו שנצברה</th><th>רווח כולל</th><th>תשואה שנתית כוללת</th></tr></thead><tbody>` +
res.map(r => `<tr><td><b style="color:${r.s.c}">${r.s.k}</b></td><td class="num">${short(Math.round(r.value / 1000) * 1000)}</td><td class="num">${short(Math.round(r.cum / 1000) * 1000)}</td><td class="num">${short(Math.round((r.end - deal.inv) / 1000) * 1000)}</td><td class="num"><b>${pct(r.ann * 100)}</b></td></tr>`).join('') + '</tbody>';
}
function onCity() {
const c = city(); $('#ydPrice').value = Math.round(c.p * 75 / 10000) * 10000; $('#ydRent').value = Math.round(c.r * 75 / 100) * 100;
defaults(); past(); table(); calcDeal();
}
sel.addEventListener('change', onCity);
$('#yMetric').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; metric = b.dataset.m; $$('#yMetric button').forEach(x => x.setAttribute('aria-pressed', x === b)); past(); });
onCity();
}
const dayISO = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const FC = [
{ id: 'f1', city: 'חולון', street: 'רחוב סוקולוב 40', rooms: 4, sqm: 98, floor: 3, appr: 2650000, min: 2150000, status: 'offers', days: 12, occ: 'פנוי', note: 'נמכר במצבו. דרוש שיפוץ במטבח ובחדרי הרחצה.' },
{ id: 'f2', city: 'בת ים', street: 'שדרות העצמאות 12', rooms: 3, sqm: 74, floor: 6, appr: 2100000, min: 1690000, status: 'auction', days: 4, occ: 'מושכר', note: 'יש שוכר עם חוזה עד סוף השנה. נוף לים מהסלון.' },
{ id: 'f3', city: 'פתח תקווה', street: 'רחוב ההגנה 7', rooms: 5, sqm: 120, floor: 2, appr: 2900000, min: 2400000, status: 'offers', days: 21, occ: 'מאוכלס', note: 'בעלי הנכס גרים בו. יש לבדוק בתנאי המכר את מועד הפינוי.' },
{ id: 'f4', city: 'ראשון לציון', street: 'רחוב ז׳בוטינסקי 88', rooms: 3, sqm: 80, floor: 1, appr: 2050000, min: 1750000, status: 'offers', days: 9, occ: 'פנוי', note: 'דירת קרקע עם חצר קטנה. חריגת בנייה במרפסת.' },
{ id: 'f5', city: 'חיפה', street: 'רחוב הרצל 33', rooms: 3.5, sqm: 86, floor: 4, appr: 1350000, min: 1050000, status: 'auction', days: 2, occ: 'פנוי', note: 'בניין ללא מעלית. בניין לשימור.' },
{ id: 'f6', city: 'רמת גן', street: 'רחוב ביאליק 51', rooms: 4, sqm: 95, floor: 5, appr: 3300000, min: 2800000, status: 'sold', days: -18, sold: 3060000, occ: 'פנוי', note: 'נמכר אחרי התמחרות בין שלושה מציעים.' }
];
const FC_ST = { offers: 'פתוח להצעות', auction: 'התמחרות קרובה', sold: 'נמכר' };
function fcCard(f) {
if (typeof fcLocked === 'function' && fcLocked()) return fcTeaserCard(f);
const disc = Math.round((1 - (f.sold || f.min) / f.appr) * 100), d = dayISO(f.days), dd = d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'numeric' });
const when = f.status === 'sold' ? `נמכר ב-${dd}` : f.status === 'auction' ? `התמחרות ב-${dd} · עוד ${f.days} ימים` : `הצעות עד ${dd} · עוד ${f.days} ימים`;
const ph = LISTING_PHOTOS[[...f.id].reduce((a, c) => a + c.charCodeAt(0) * 5, 0) % LISTING_PHOTOS.length];
return `<article class="fc st-${f.status}">
<div class="fc-ph"><img src="${imgURL(ph, 640, 66)}" alt="" loading="lazy" data-err="rm"><span class="fc-st">${FC_ST[f.status]}</span><span class="fc-disc">${f.status === 'sold' ? 'נמכר ' : ''}${disc}% מתחת לשומה</span></div>
<div class="fc-b">
<div class="fc-pr"><span class="num">${short(f.sold || f.min)}</span><small>${f.status === 'sold' ? 'מחיר מכירה' : 'הצעה מינימלית'}</small></div>
<div class="fc-ap">שומת שמאי: <b class="num">${short(f.appr)}</b></div>
<h3>${f.street}</h3><div class="where">${f.city}</div>
<div class="facts"><span><i class="ti ti-bed"></i>${f.rooms} חד׳</span><span><i class="ti ti-ruler-2"></i>${f.sqm} מ״ר</span><span><i class="ti ti-stairs"></i>קומה ${f.floor}</span><span class="occ">${f.occ}</span></div>
<div class="fc-when ${f.days >= 0 && f.days <= 5 && f.status !== 'sold' ? 'urgent' : ''}"><i class="ti ti-clock"></i>${when}</div>
<button type="button" class="btn btn-line" data-fc="${f.id}">תיק הנכס</button>
</div></article>`;
}
function initForeclosure() {
let st = 'all';
const citySel = $('#fcCity'); citySel.innerHTML += [...new Set(FC.map(f => f.city))].map(c => `<option>${c}</option>`).join('');
const render = () => {
const list = FC.filter(f => (st === 'all' || f.status === st) && (!citySel.value || f.city === citySel.value));
$('#fcGrid').innerHTML = list.length ? list.map(fcCard).join('') : '<p class="empty">אין נכסים שמתאימים לסינון הזה.</p>';
};
$('#fcStatus').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; st = b.dataset.s; $$('#fcStatus button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
citySel.addEventListener('change', render);
addEventListener('np:fc', render);
$('#fcAlert').addEventListener('click', () => openDlg('alert'));
$('#fcGrid').addEventListener('click', e => {
if (e.target.closest('[data-fc-sub]')) { if (typeof openFcSubscribe === 'function') openFcSubscribe(); return; }
const b = e.target.closest('[data-fc]'); if (!b) return; const f = FC.find(x => x.id === b.dataset.fc);
if (typeof fcLocked === 'function' && fcLocked()) { openFcSubscribe(); return; }
openDlg('html', { wide: true, html: `<div class="a-head"><span class="ccat">כונס נכסים · נכס לדוגמה</span><h2 id="dlgTitle">${f.street}, ${f.city}</h2></div>
<div class="fc-dl">
<div class="kv"><div><span>שומת שמאי</span><b class="num">${short(f.appr)}</b></div><div><span>${f.status === 'sold' ? 'נמכר ב' : 'הצעה מינימלית'}</span><b class="num">${short(f.sold || f.min)}</b></div><div><span>סטטוס</span><b>${FC_ST[f.status]}</b></div><div><span>מצב תפוסה</span><b>${f.occ}</b></div></div>
<p>${f.note}</p>
<h3>מה יש בתיק הנכס</h3>
<ul class="chk-list static"><li>תנאי המכר וההחלטה על המכירה</li><li>נסח טאבו עדכני</li><li>שומת שמאי</li><li>תיק בניין ומידע תכנוני מהוועדה המקומית</li><li>טופס הגשת הצעה ופרטי הערבות הנדרשת</li></ul>
<h3>לפני שמגישים הצעה</h3>
<ul class="chk-list static"><li>עורך דין קרא את תנאי המכר</li><li>יש אישור עקרוני למשכנתא</li><li>ביקור בנכס או סיור עם הכונס</li><li>בדיקה אילו חובות ומיסים יחולו על הקונה</li></ul>
<p class="sm">בגרסת ההדגמה אין קבצים להורדה ואין הגשת הצעות דרך האתר.</p>
</div>` });
});
render();
}
const AB = [
{ code: 'GR', name: 'יוון', where: 'אתונה, סלוניקי', budget: [90, 250], cur: '€', yld: '4–6%', fly: 'כשעתיים', cx: 2, goals: ['yield', 'holiday'], pros: ['קרוב וזמין בטיסות', 'ביקוש לשכירות בעיר ולתיירות'], cons: ['בניינים ישנים רבים', 'ביורוקרטיה ברישום'] },
{ code: 'CY', name: 'קפריסין', where: 'לרנקה, לימסול', budget: [120, 300], cur: '€', yld: '4–6%', fly: 'כשעה', cx: 2, goals: ['holiday', 'move', 'yield'], pros: ['הכי קרוב לישראל', 'קהילה ישראלית גדולה'], cons: ['מחירים עלו בלימסול', 'לבדוק היטב רישום קרקע'] },
{ code: 'PT', name: 'פורטוגל', where: 'ליסבון, פורטו', budget: [200, 450], cur: '€', yld: '3.5–5%', fly: 'כ-5.5 שעות', cx: 2, goals: ['move', 'holiday'], pros: ['איכות חיים', 'שוק יציב יחסית'], cons: ['מחירי כניסה גבוהים', 'מגבלות על השכרה לטווח קצר'] },
{ code: 'RO', name: 'רומניה', where: 'בוקרשט', budget: [70, 180], cur: '€', yld: '5–7%', fly: 'כ-2.5 שעות', cx: 2, goals: ['yield'], pros: ['מחירי כניסה נמוכים', 'הרבה פרויקטים חדשים'], cons: ['תלות ביזם', 'נזילות נמוכה במכירה'] },
{ code: 'GE', name: 'גאורגיה', where: 'טביליסי, בטומי', budget: [40, 120], cur: '$', yld: '6–9%', fly: 'כ-2.5 שעות', cx: 3, goals: ['yield', 'holiday'], pros: ['תקציב נמוך', 'רישום פשוט יחסית'], cons: ['מטבע תנודתי', 'סיכון יזם ובנייה'] },
{ code: 'DE', name: 'גרמניה', where: 'לייפציג, ברלין', budget: [120, 350], cur: '€', yld: '3–4.5%', fly: 'כ-4.5 שעות', cx: 2, goals: ['yield'], pros: ['שוק מוסדר ושקוף', 'ביקוש גבוה לשכירות'], cons: ['תשואה נמוכה', 'הגנה חזקה על שוכרים'] },
{ code: 'AE', name: 'איחוד האמירויות', where: 'דובאי', budget: [200, 600], cur: '$', yld: '5–7%', fly: 'כ-3.5 שעות', cx: 2, goals: ['yield', 'holiday'], pros: ['ביקוש בינלאומי', 'הרבה פרויקטים בשלבי בנייה'], cons: ['תנודתיות מחירים', 'קנייה על הנייר מחייבת בדיקת יזם'] },
{ code: 'US', name: 'ארה״ב', where: 'אוהיו, מישיגן', budget: [80, 200], cur: '$', yld: '7–10% ברוטו', fly: 'כ-12 שעות', cx: 3, goals: ['yield'], pros: ['תשואה ברוטו גבוהה', 'שוק גדול ונזיל'], cons: ['הוצאות ניהול ותיקון גבוהות', 'פער בין ברוטו לנטו'] }
];
const AB_CHECK = ['עורך דין מקומי שעובד בשבילכם ולא בשביל המוכר', 'בדיקת רישום הבעלות במרשם המקרקעין המקומי', 'בדיקת היזם: פרויקטים קודמים, דוחות ותביעות', 'הכסף עובר לחשבון נאמנות או לעורך הדין, לא לחשבון פרטי', 'ביקור בנכס או סיור וידאו חי עם מישהו שאתם סומכים עליו', 'חוזה בשפה שאתם מבינים, או תרגום מאושר', 'הבנה של כל המסים והעלויות במדינה, כולל בזמן מכירה', 'מי ינהל את הנכס, כמה זה עולה ומה כלול'];
function initAbroad() {
let goal = '';
const render = () => {
const b = +$('#abBudget').value || 0;
const list = AB.filter(c => (!goal || c.goals.includes(goal)) && (!b || (b === 999 ? c.budget[1] > 250 : c.budget[0] <= b)));
$('#abGrid').innerHTML = list.length ? list.map(c => `<article class="ab">
<div class="ab-h"><span class="ab-code">${c.code}</span><div><h3>${c.name}</h3><span class="where">${c.where}</span></div><span class="ab-cx" title="רמת מורכבות">${'<i></i>'.repeat(c.cx)}${'<i class="off"></i>'.repeat(3 - c.cx)}</span></div>
<div class="ab-kv"><div><span>תקציב כניסה</span><b class="num">${c.cur}${c.budget[0]}K–${c.budget[1]}K</b></div><div><span>תשואה ברוטו</span><b class="num">${c.yld}</b></div><div><span>טיסה</span><b>${c.fly}</b></div></div>
<ul class="ab-pc">${c.pros.map(p => `<li class="p"><i class="ti ti-plus"></i>${p}</li>`).join('')}${c.cons.map(p => `<li class="m"><i class="ti ti-minus"></i>${p}</li>`).join('')}</ul>
<button type="button" class="btn btn-line" data-ab="${c.code}">מה לבדוק ב${c.name}</button></article>`).join('') : '<p class="empty">אין מדינות שמתאימות לסינון הזה.</p>';
};
$('#abGoal').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; goal = b.dataset.g; $$('#abGoal button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
$('#abBudget').addEventListener('change', render);
$('#abGrid').addEventListener('click', e => {
const b = e.target.closest('[data-ab]'); if (!b) return; const c = AB.find(x => x.code === b.dataset.ab);
openDlg('html', { wide: true, html: `<div class="a-head"><span class="ccat">נדל״ן בחו״ל</span><h2 id="dlgTitle">${c.name}: מה לבדוק לפני קנייה</h2></div>
<div class="fc-dl"><div class="kv"><div><span>אזורים נפוצים</span><b>${c.where}</b></div><div><span>תקציב כניסה (המחשה)</span><b class="num">${c.cur}${c.budget[0]}K–${c.budget[1]}K</b></div><div><span>תשואה ברוטו (המחשה)</span><b class="num">${c.yld}</b></div><div><span>זמן טיסה</span><b>${c.fly}</b></div></div>
<h3>יתרונות וחסרונות</h3><ul class="ab-pc">${c.pros.map(p => `<li class="p"><i class="ti ti-plus"></i>${p}</li>`).join('')}${c.cons.map(p => `<li class="m"><i class="ti ti-minus"></i>${p}</li>`).join('')}</ul>
<h3>לבדוק במיוחד</h3><ul class="chk-list static">${AB_CHECK.slice(0, 5).map(x => `<li>${x}</li>`).join('')}<li>מסים ועלויות רכישה ב${c.name}: לקבל פירוט בכתב מעורך הדין המקומי</li></ul>
<p class="sm">הטווחים להמחשה בלבד. בגרסה החיה יוצגו נכסים ומשווקים שנבדקו.</p>
<button type="button" class="btn btn-primary" data-open="contact"><i class="ti ti-message-circle"></i>שיחת התייעצות בעברית</button></div>` });
});
$('#abCheck').innerHTML = AB_CHECK.map((x, i) => `<li><label><input type="checkbox" id="abc${i}"><span>${x}</span></label></li>`).join('');
const calc = () => {
const v = id => +$('#' + id).value || 0, rate = v('axRate'), P = v('axPrice'), R = v('axRent'), sym = { EUR: '€', USD: '$', AED: 'AED ' }[$('#axCur').value];
const gross = R * 12, net = gross * (1 - v('axExp') / 100) * (1 - v('axTax') / 100), inv = P * (1 + v('axBuy') / 100);
$('#axOut').innerHTML = `<div><span>תשואה ברוטו</span><b class="num">${P ? pct(gross / P * 100) : '—'}</b></div>
<div class="hl"><span>תשואה נטו</span><b class="num">${inv ? pct(net / inv * 100) : '—'}</b></div>
<div><span>בחודש, במטבע מקומי</span><b class="num">${sym}${nf.format(Math.round(net / 12))}</b></div>
<div><span>בחודש, בשקלים</span><b class="num">${fmtPrice(Math.round(net / 12 * rate))}</b><small>אם המטבע יירד 10%: ${fmtPrice(Math.round(net / 12 * rate * .9))}</small></div>
<div><span>השקעה כוללת בשקלים</span><b class="num">${short(Math.round(inv * rate / 1000) * 1000)}</b></div>`;
};
$$('.ab-calc input, .ab-calc select').forEach(i => i.addEventListener('input', calc));
render(); calc();
}
function initAdvertise() {
$('#advForm').addEventListener('submit', e => {
e.preventDefault();
if (!$('#advName').value.trim() || !$('#advContact').value.trim()) { toast('מלאו שם עסק ופרטי קשר.'); return; }
toast('הבקשה התקבלה. (גרסת הדגמה: הפרטים לא נשלחו)'); e.currentTarget.reset();
});
}
function initV5() { renderAds(); initYield(); initForeclosure(); initAbroad(); initAdvertise(); initRouter(); }
const TOUR_HOSTS = {          // דומיינים מותרים להטמעה. להוספת שירות: להוסיף כאן
'my.matterport.com': 'Matterport', 'poly.cam': 'Polycam', 'lumalabs.ai': 'Luma',
'kuula.co': 'Kuula', 'momento360.com': 'Momento360'
};
const TOUR_MAX_ROOMS = 12;
const deg = Math.PI / 180;
const DEMO_ROOMS = {
living:  { name: 'סלון', hx: 2.6, hz: 2.0, wall: [236, 228, 218], tile: [222, 214, 204], rug: { x: 0, z: .2, w: 1.1, d: .8, c: [150, 110, 100] },
win: [{ wall: '-z', at: 0, w: 2 }], doors: [{ wall: '+x', at: .5, to: 'kitchen' }, { wall: '-x', at: -.8, to: 'bed' }] },
kitchen: { name: 'מטבח', hx: 1.7, hz: 1.5, wall: [240, 238, 232], tile: [205, 200, 195],
win: [{ wall: '+z', at: -.4, w: 1 }], doors: [{ wall: '-x', at: 0, to: 'living' }],
bands: [{ wall: '+x', from: -1.4, to: 1.4, y0: -1.5, y1: -.6, c: [92, 84, 80] }, { wall: '+x', from: -1.4, to: 1.4, y0: .1, y1: .9, c: [214, 206, 196] }] },
bed:     { name: 'חדר שינה', hx: 1.8, hz: 1.7, wall: [226, 230, 236], tile: [190, 160, 130], wood: 1, rug: { x: .4, z: 0, w: .9, d: 1, c: [236, 236, 240] },
win: [{ wall: '-z', at: .2, w: 1.4 }], doors: [{ wall: '+x', at: -.3, to: 'living' }] }
};
const DEMO_TOURS = { b1: ['living', 'kitchen', 'bed'], r1: ['living', 'bed'] };
const FLOOR = -1.5, CEIL = 1.2;     // גובה עין 1.5 מ׳, תקרה 2.7 מ׳
function wallAlong(w, p) { return w[1] === 'x' ? p[2] : p[0]; }
function doorDir(R, d) {            // כיוון (yaw/pitch) לאמצע הדלת — שם יושבת נקודת המעבר
const s = d.wall[0] === '+' ? 1 : -1, x = d.wall[1] === 'x' ? s * R.hx : d.at, z = d.wall[1] === 'z' ? s * R.hz : d.at, y = FLOOR + 1;
return { yaw: Math.atan2(z, x) / deg, pitch: Math.atan2(y, Math.hypot(x, z)) / deg };
}
function demoPano(R, W = 2048) {    // מרנדר חדר-קופסה לתמונת equirectangular
const H = W / 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), px = im.data;
const wallOf = (ax, s) => (s > 0 ? '+' : '-') + ax;
for (let j = 0; j < H; j++) {
const lat = (.5 - (j + .5) / H) * Math.PI, sl = Math.sin(lat), cl = Math.cos(lat);
for (let i = 0; i < W; i++) {
const lon = 2 * Math.PI * (i + .5) / W, d = [cl * Math.cos(lon), sl, cl * Math.sin(lon)];
const tx = d[0] ? R.hx / Math.abs(d[0]) : 1e9, tz = d[2] ? R.hz / Math.abs(d[2]) : 1e9, ty = d[1] > 0 ? CEIL / d[1] : d[1] < 0 ? FLOOR / d[1] : 1e9;
const t = Math.min(tx, ty, tz), p = [d[0] * t, d[1] * t, d[2] * t];
let c, edge;
if (t === ty) {
edge = Math.min(R.hx - Math.abs(p[0]), R.hz - Math.abs(p[2]));
if (d[1] > 0) { const r = Math.hypot(p[0], p[2]); c = r < .22 ? [255, 250, 236] : [246, 244, 240]; }
else {
const g = R.wood ? .18 : .6, gx = (p[0] + 50) / (R.wood ? 1.2 : g), gz = (p[2] + 50) / g, fx = gx % 1, fz = gz % 1;
const k = ((Math.floor(gx) + Math.floor(gz)) & 1) ? 1 : .955;
c = (fx < .025 || fz < (R.wood ? .06 : .025)) ? R.tile.map(v => v * .8) : R.tile.map(v => v * k);
const rg = R.rug; if (rg && Math.abs(p[0] - rg.x) < rg.w && Math.abs(p[2] - rg.z) < rg.d) c = rg.c;
}
} else {
const ax = t === tx ? 'x' : 'z', w = wallOf(ax, ax === 'x' ? p[0] : p[2]), a = wallAlong(w, p), half = ax === 'x' ? R.hz : R.hx;
edge = Math.min(half - Math.abs(a), p[1] - FLOOR, CEIL - p[1]);
c = R.wall; if (p[1] < FLOOR + .1) c = R.wall.map(v => v * .82);
for (const b of R.bands || []) if (b.wall === w && a > b.from && a < b.to && p[1] > b.y0 && p[1] < b.y1) c = b.c;
for (const wi of R.win || []) if (wi.wall === w && Math.abs(a - wi.at) < wi.w / 2 && p[1] > -.4 && p[1] < .9) {
const fr = Math.abs(a - wi.at) > wi.w / 2 - .05 || p[1] < -.35 || p[1] > .85 || Math.abs(a - wi.at) < .025;
c = fr ? [250, 250, 250] : [150 + (p[1] + .4) * 50, 196 + (p[1] + .4) * 30, 236];
}
for (const dr of R.doors) if (dr.wall === w && Math.abs(a - dr.at) < .45 && p[1] < FLOOR + 2.1) {
const fr = Math.abs(a - dr.at) > .4 || p[1] > FLOOR + 2.05; c = fr ? [250, 248, 244] : [176, 136, 98];
if (!fr && Math.abs(a - dr.at - (dr.at > 0 ? -.3 : .3)) < .03 && Math.abs(p[1] - (FLOOR + 1)) < .03) c = [80, 80, 80];
}
}
const sh = (1 - Math.min(.3, t * .035)) * (1 - .22 * Math.exp(-edge * 7)), o = (j * W + i) * 4;
px[o] = c[0] * sh; px[o + 1] = c[1] * sh; px[o + 2] = c[2] * sh; px[o + 3] = 255;
}
}
ctx.putImageData(im, 0, 0); return cv;
}
function demoTour(id) {
const keys = DEMO_TOURS[id]; if (!keys) return null;
return { kind: '360', demo: true, start: keys[0], rooms: keys.map(k => {
const R = DEMO_ROOMS[k];
return { id: k, name: R.name, make: () => demoPano(R), links: R.doors.filter(d => keys.includes(d.to)).map(d => ({ ...doorDir(R, d), to: d.to })) };
}) };
}
const TourStore = {
db: null,
open() {
if (this.db) return this.db;
return this.db = new Promise((res, rej) => {
if (!window.indexedDB) return rej(new Error('no idb'));
const r = indexedDB.open('nadlanplus_tours', 1);
r.onupgradeneeded = () => r.result.createObjectStore('tours');
r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
},
async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('tours', mode), q = fn(t.objectStore('tours')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
get(id) { return this.tx('readonly', s => s.get(id)).catch(() => null); },
put(id, tour) { return this.tx('readwrite', s => s.put(tour, id)); },
del(id) { return this.tx('readwrite', s => s.delete(id)); }
};
const TOUR_KNOWN = new Set();     // נכסים שיש להם טיוטה בדפדפן הזה
async function tourFor(id) {
const own = await TourStore.get(id);
if (own) { TOUR_KNOWN.add(id); return own; }
return demoTour(id);
}
async function toBitmap(file) {
if (window.createImageBitmap) { try { return await createImageBitmap(file); } catch (e) { /* ננסה בדרך השנייה */ } }
return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
}
function encode(src, w, jpg) {   // jpg: תמיד JPEG
const sw = src.width, sh = src.height, W = Math.min(w, sw), H = Math.round(W * sh / sw);
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); if (jpg) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); } x.drawImage(src, 0, 0, W, H);   // ב-JPEG אין שקיפות: רקע לבן ולא שחור
if (jpg) return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('jpeg')), 'image/jpeg', .8));
return new Promise(res => cv.toBlob(b => {
if (b && b.type === 'image/webp') return res(b);
cv.toBlob(res, 'image/jpeg', .85);
}, 'image/webp', .85));
}
async function compressPano(file) {
const bm = await toBitmap(file), w = bm.width, h = bm.height;
const [big, small] = await Promise.all([encode(bm, 4096), encode(bm, 2048)]);
if (bm.close) bm.close();
return { big, small, ratio: w / h, w, h };
}
const lowEnd = () => innerWidth < 768 || (navigator.deviceMemory && navigator.deviceMemory < 4);
let TOUR_VIEW = null;
class TourViewer {
constructor(host, tour, o = {}) {
this.host = host; this.tour = tour; this.o = o; this.lon = 0; this.lat = 0; this.fov = 75; this.cache = new Map(); this.urls = [];
this.stage = $('.tv-stage', host); this.hsLayer = $('.tv-hs', host); this.loading = $('.tv-load', host);
this.vel = 0; this.dirty = true; this.alive = true; this.ptrs = new Map();
const T = this.T = THREE_NS;
this.renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
this.renderer.outputColorSpace = T.LinearSRGBColorSpace;      // מעבר ישיר של צבעי התמונה
this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
this.stage.prepend(this.renderer.domElement);
this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(this.fov, 1, 1, 1100);
const g = new T.SphereGeometry(500, 64, 32); g.scale(-1, 1, 1);
this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff })); this.scene.add(this.mesh);
this.maxTex = this.renderer.capabilities.maxTextureSize;
this.bind(); this.resize();
this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
}
roomById(id) { return this.tour.rooms.find(r => r.id === id); }
async texture(room) {
if (this.cache.has(room.id)) return this.cache.get(room.id);
const p = (async () => {
let src;
if (room.make) src = room.make();
else {
const blob = lowEnd() || this.maxTex < 4096 ? (room.small || room.big) : (room.big || room.small);
const url = URL.createObjectURL(blob); this.urls.push(url);
src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
}
if (src.width > this.maxTex) { const c = document.createElement('canvas'); c.width = this.maxTex; c.height = this.maxTex / 2; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src = c; }
const tex = new this.T.Texture(src); tex.needsUpdate = true; tex.generateMipmaps = false; tex.minFilter = this.T.LinearFilter;
return tex;
})();
this.cache.set(room.id, p); return p;
}
async go(id, keepView) {
const room = this.roomById(id); if (!room) return;
this.cur = room; this.loading.hidden = false;
if (!reduce && this.mesh.material.map) this.host.classList.add('tv-fade');
try {
const tex = await this.texture(room);
if (!this.alive || this.cur !== room) return;
this.mesh.material.map = tex; this.mesh.material.needsUpdate = true;
if (!keepView) { this.lat = 0; this.fov = 75; }
} catch (e) { toast('התמונה של החדר לא נטענה'); }
this.loading.hidden = true; this.dirty = true; this.drawHotspots();
setTimeout(() => this.host.classList.remove('tv-fade'), 60);
$$('[data-room]', this.host).forEach(b => b.setAttribute('aria-current', b.dataset.room === id));
const lab = $('.tv-room', this.host); if (lab) lab.textContent = room.name;
if (this.o.onRoom) this.o.onRoom(room);
const pre = () => room.links.forEach(l => { const r = this.roomById(l.to); if (r) this.texture(r); });
if (window.requestIdleCallback) requestIdleCallback(pre, { timeout: 1500 }); else setTimeout(pre, 400);
}
drawHotspots() {
const r = this.cur; if (!r) return;
this.hsLayer.innerHTML = r.links.map((l, i) => {
const to = this.roomById(l.to); if (!to) return '';
return `<button class="tv-spot" data-i="${i}" data-to="${escH(l.to)}" aria-label="מעבר אל ${escH(to.name)}"><i class="ti ti-arrow-big-up-lines"></i><span>${escH(to.name)}</span>${this.o.edit ? `<b class="tv-del" data-del="${i}" role="button" aria-label="מחיקת המעבר"><i class="ti ti-x"></i></b>` : ''}</button>`;
}).join('');
this.placeSpots();
}
dir(yaw, pitch) { const T = this.T, la = pitch * deg, lo = yaw * deg; return new T.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)); }
placeSpots() {
const r = this.cur; if (!r) return;
const W = this.stage.clientWidth, H = this.stage.clientHeight, fwd = this.dir(this.lon, this.lat);
$$('.tv-spot', this.hsLayer).forEach(b => {
const l = r.links[+b.dataset.i], v = this.dir(l.yaw, l.pitch);
if (v.dot(fwd) < .15) { b.style.visibility = 'hidden'; return; }
v.multiplyScalar(400).project(this.camera);
b.style.visibility = ''; b.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`;
});
}
pick(cx, cy) {         // נקודה על המסך -> yaw/pitch
const rc = this.stage.getBoundingClientRect(), v = new this.T.Vector3((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1, .5).unproject(this.camera).normalize();
return { yaw: Math.round(Math.atan2(v.z, v.x) / deg * 10) / 10, pitch: Math.round(Math.asin(v.y) / deg * 10) / 10 };
}
bind() {
const st = this.stage;
st.addEventListener('pointerdown', e => {
if (e.target.closest('.tv-spot')) return;
st.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
this.drag = { x: e.clientX, y: e.clientY, lon: this.lon, lat: this.lat, moved: 0, t: performance.now() }; this.vel = 0;
if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: this.fov }; }
});
st.addEventListener('pointermove', e => {
if (!this.ptrs.has(e.pointerId)) return;
this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
if (this.pinch && this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.setFov(this.pinch.fov * this.pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))); return; }
const d = this.drag; if (!d) return;
const k = this.fov / st.clientHeight, nl = d.lon - (e.clientX - d.x) * k;
this.vel = (nl - this.lon); this.lon = nl;
this.lat = clamp(d.lat + (e.clientY - d.y) * k, -85, 85);
d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y)); this.dirty = true;
});
const up = e => {
if (!this.ptrs.has(e.pointerId)) return;
this.ptrs.delete(e.pointerId); if (this.ptrs.size < 2) this.pinch = null;
const d = this.drag; this.drag = null;
if (reduce) this.vel = 0;
if (d && d.moved < 6 && this.o.onPick && e.type === 'pointerup') { this.vel = 0; this.o.onPick(this.pick(e.clientX, e.clientY)); }
};
st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
st.addEventListener('wheel', e => { e.preventDefault(); this.setFov(this.fov + e.deltaY * .05); }, { passive: false });
st.addEventListener('keydown', e => {
const m = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
if (m) { e.preventDefault(); this.lon += m[0]; this.lat = clamp(this.lat + m[1], -85, 85); this.dirty = true; }
else if (e.key === '+' || e.key === '=') this.setFov(this.fov - 5);
else if (e.key === '-') this.setFov(this.fov + 5);
});
this.hsLayer.addEventListener('click', e => {
const del = e.target.closest('[data-del]');
if (del && this.o.onDelete) { e.stopPropagation(); this.o.onDelete(+del.dataset.del); return; }
const b = e.target.closest('.tv-spot'); if (b && !this.o.edit) this.go(b.dataset.to);
});
}
setFov(f) { this.fov = clamp(f, 35, 95); this.dirty = true; }
resize() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true; }
loop() {
if (!this.alive) return;
if (!this.host.isConnected) { this.dispose(); return; }
if (!this.drag && Math.abs(this.vel) > .01) { this.lon += this.vel; this.vel *= .92; this.dirty = true; }
if (this.dirty) {
this.dirty = false;
if (this.camera.fov !== this.fov) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
this.camera.lookAt(this.dir(this.lon, this.lat));
this.renderer.render(this.scene, this.camera); this.placeSpots();
}
requestAnimationFrame(this.loop);
}
dispose() {
if (!this.alive) return; this.alive = false; this.ro.disconnect();
this.cache.forEach(p => p.then(t => t.dispose()).catch(() => {}));
this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.renderer.dispose();
if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
this.urls.forEach(u => URL.revokeObjectURL(u));
if (TOUR_VIEW === this) TOUR_VIEW = null;
}
}
function viewerShell(tour, extra = '') {
return `<div class="tv" dir="${DIR}">
<div class="tv-stage" tabindex="0" aria-label="תצוגת 360 מעלות. גוררים או משתמשים בחצים כדי להסתובב, + ו- לזום"><div class="tv-hs"></div>
<div class="tv-load" role="status"><span class="tv-spin"></span>טוען חדר…</div>
<div class="tv-top"><span class="tv-room"></span>${tour.demo ? '<span class="tv-badge">הדמיה לדוגמה</span>' : ''}${tour.status === 'pending' ? '<span class="tv-badge warn">טיוטה — ממתין לאישור</span>' : ''}</div>
<button class="tv-fs" type="button" aria-label="מסך מלא"><i class="ti ti-maximize"></i></button>
${extra}</div>
<div class="tv-rooms" role="group" aria-label="חדרים">${tour.rooms.map(r => `<button type="button" data-room="${escH(r.id)}">${escH(r.name)}</button>`).join('')}</div></div>`;
}
function loadThree() { return THREE_NS ? Promise.resolve(THREE_NS) : import(THREE_SRC).then(ns => (THREE_NS = ns)); }
async function mountViewer(host, tour, o) {
if (TOUR_VIEW) TOUR_VIEW.dispose();
try { await loadThree(); } catch (e) { $('.tv-load', host).textContent = 'הצופה לא נטען. בדקו חיבור לאינטרנט ונסו שוב.'; return null; }
let v;
try { v = new TourViewer(host, tour, o); } catch (e) { $('.tv-load', host).textContent = 'הדפדפן הזה לא תומך בתצוגת 360 (WebGL).'; return null; }
TOUR_VIEW = v;
host.onclick = e => {
const r = e.target.closest('[data-room]'); if (r) { v.go(r.dataset.room); return; }
if (e.target.closest('.tv-fs')) { const el = $('.tv', host) || host; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
};
await v.go(o.start || tour.start || tour.rooms[0].id);
return v;
}
function parseTourUrl(s) {
let u; try { u = new URL(String(s).trim()); } catch (e) { return null; }
if (u.protocol !== 'https:') return null;
const host = u.hostname.replace(/^www\./, '');
const name = TOUR_HOSTS[host] || Object.entries(TOUR_HOSTS).find(([h]) => host.endsWith('.' + h))?.[1];
return name ? { url: u.href, name } : null;
}
const embedHTML = t => `<div class="tv-embed"><iframe src="${escH(t.url)}" title="סיור וירטואלי (${escH(t.name)})" loading="lazy" allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"></iframe></div>`;
async function openTour(id) {
const l = LISTINGS.find(x => x.id === id), tour = await tourFor(id);
if (!l || !tour) { toast('אין עדיין סיור לנכס הזה'); return; }
const head = `<h3 id="dlgTitle">סיור וירטואלי — ${escH(l.street)}</h3>`;
const notes = [];
if (tour.demo) notes.push('זו הדמיה שצוירה במחשב להמחשת היכולת, ולא צילום של הנכס.');
if (tour.status === 'pending') notes.push('הטיוטה נשמרה רק בדפדפן הזה. היא תוצג לגולשים רק אחרי אישור, כשיחובר השרת.');
const foot = `${notes.length ? `<p class="tv-note">${notes.join(' ')}</p>` : ''}<div class="tv-actions"><button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה לנכס</button>${tour.demo ? '' : `<button class="btn btn-line" data-tour-edit="${escH(id)}"><i class="ti ti-pencil"></i>עריכת הסיור</button>`}</div>`;
if (tour.kind === 'splat') { openSplatTour(l, tour); return; }
if (tour.kind === 'plan' || tour.kind === 'model') { openPlanTour(l, tour); return; }
if (tour.kind === 'link') { openDlg('html', { wide: true, kind: 'tour', html: head + embedHTML(tour) + foot }); return; }
openDlg('html', { wide: true, kind: 'tour', html: head + `<div id="tourHost">${viewerShell(tour)}</div>` + foot, after: () => mountViewer($('#tourHost'), tour, {}) });
}
let ED = null;
async function openTourEditor(id) {
const l = LISTINGS.find(x => x.id === id); if (!l) return;
const saved = await TourStore.get(id);
const isPlan = saved && (saved.kind === 'plan' || saved.kind === 'model');
ED = { id, mode: saved && saved.kind === 'link' ? 'link' : saved && saved.kind === 'splat' ? '3d' : isPlan ? 'plan' : '360', plan: isPlan ? JSON.parse(JSON.stringify({ ...saved, img: null, file: null })) : newPlan(), splat: saved && saved.kind === 'splat' ? { file: saved.file, fileName: saved.fileName, size: saved.size, flip: saved.flip } : null, link: saved && saved.kind === 'link' ? saved.url : '', rooms: saved && saved.kind === '360' ? saved.rooms.map(r => ({ ...r, links: r.links.map(x => ({ ...x })) })) : [], start: saved && saved.start, sel: null, placing: null, thumbs: new Map(), saved: !!saved };
ED.sel = ED.rooms[0] && ED.rooms[0].id;
if (isPlan) { ED.plan.img = saved.img || null; ED.plan.file = saved.file || null; ED.plan.built = saved.kind === 'plan'; }
const html = `<h3 id="dlgTitle">הוספת סיור וירטואלי</h3><p class="tv-sub">${escH(l.street)}, ${escH(l.city)}. הסיור יוצג בדף הנכס רק אחרי אישור.</p>
<div class="cat-tabs tv-modes" role="tablist" aria-label="סוג הסיור">
<button class="ct" role="tab" data-ed-mode="360" aria-selected="${ED.mode === '360'}"><i class="ti ti-360-view"></i>תמונות 360°</button>
<button class="ct" role="tab" data-ed-mode="3d" aria-selected="${ED.mode === '3d'}"><i class="ti ti-cube-3d-sphere"></i>סיור תלת־ממדי</button>
<button class="ct" role="tab" data-ed-mode="plan" aria-selected="${ED.mode === 'plan'}"><i class="ti ti-building-community"></i>נכס שלא נבנה</button>
<button class="ct" role="tab" data-ed-mode="link" aria-selected="${ED.mode === 'link'}"><i class="ti ti-link"></i>קישור לסיור</button></div>
<div id="edBody"></div>
<div class="tv-actions"><button class="btn btn-primary" id="edSave"><i class="ti ti-send"></i>שליחה לאישור</button>${saved ? '<button class="btn btn-line" id="edDel"><i class="ti ti-trash"></i>מחיקת הטיוטה</button>' : ''}<button class="btn btn-line" data-back>ביטול</button></div>
<p class="tv-note">גרסת הדגמה: הסיור נשמר רק בדפדפן הזה ועדיין לא נשלח אלינו.</p>`;
openDlg('html', { wide: true, kind: 'tour-edit', html, after: () => bindEditor() });
}
function edRender() {
const b = $('#edBody'); if (!b) return;
$$('[data-ed-mode]').forEach(t => t.setAttribute('aria-selected', t.dataset.edMode === ED.mode));
if (TOUR_VIEW) TOUR_VIEW.dispose();
if (typeof SPLAT_VIEW !== 'undefined' && SPLAT_VIEW) SPLAT_VIEW.dispose();
if (ED.mode === '3d') { b.innerHTML = splatEditorHTML(); splatEditorMount(); return; }
if (ED.mode === 'plan') { b.innerHTML = planEditorHTML(); planEditorMount(); return; }
if (ED.mode === 'link') {
const ok = parseTourUrl(ED.link);
b.innerHTML = `<label class="tv-field">קישור לסיור<input type="url" id="edLink" dir="ltr" inputmode="url" placeholder="https://my.matterport.com/show/?m=…" value="${escH(ED.link)}"></label>
<p class="tv-hint">שירותים נתמכים: ${Object.values(TOUR_HOSTS).join(', ')}. מדביקים את קישור השיתוף של הסיור.</p>
<div id="edPrev">${ok ? embedHTML(ok) : ED.link ? '<p class="tv-err" role="alert">הקישור לא מוכר. צריך קישור https מאחד השירותים שברשימה.</p>' : ''}</div>`;
return;
}
const rooms = ED.rooms.map(r => `<li class="ed-room${r.id === ED.sel ? ' on' : ''}" data-ed-room="${escH(r.id)}">
<img alt="" src="${ED.thumbs.get(r.id) || ''}"><div class="ed-meta"><input aria-label="שם החדר" data-ed-name="${escH(r.id)}" value="${escH(r.name)}" maxlength="30">
<small>${r.links.length} מעברים${r.warn ? ' · <span class="tv-err">' + escH(r.warn) + '</span>' : ''}</small>
<label class="ed-start"><input type="radio" name="edStart" value="${escH(r.id)}" ${ED.start === r.id ? 'checked' : ''}>חדר פתיחה</label></div>
<button class="ed-x" data-ed-rm="${escH(r.id)}" aria-label="הסרת ${escH(r.name)}"><i class="ti ti-trash"></i></button></li>`).join('');
const cur = ED.rooms.find(r => r.id === ED.sel);
b.innerHTML = `<div class="ed-grid"><div>
<label class="ed-drop"><input type="file" id="edFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-upload"></i><b>העלאת תמונות 360°</b><span>תמונות פנורמה מלאות (יחס 2:1) מהטלפון או ממצלמת 360. התמונות נדחסות במכשיר שלכם לפני השמירה.</span></label>
<ol class="ed-rooms">${rooms}</ol>
<p class="tv-hint">לפני העלאה: לוודא שאין בתמונות אנשים, מסמכים או פרטים מזהים. נתוני המיקום מהטלפון נמחקים אוטומטית.</p></div>
<div>${cur ? `<div id="edView"></div>
<div class="ed-link">${ED.rooms.length > 1 ? `<label>מעבר אל <select id="edTo">${ED.rooms.filter(r => r.id !== cur.id).map(r => `<option value="${escH(r.id)}">${escH(r.name)}</option>`).join('')}</select></label>
<button class="btn btn-line" id="edPlace" aria-pressed="${!!ED.placing}"><i class="ti ti-map-pin-plus"></i>${ED.placing ? 'לחצו בתמונה על המקום' : 'הוספת נקודת מעבר'}</button>` : '<p class="tv-hint">כדי לחבר חדרים, העלו עוד תמונה.</p>'}</div>
<p class="tv-hint">גוררים כדי להסתובב. "הוספת נקודת מעבר" ואז לחיצה על הדלת בתמונה. ✕ על נקודה מוחק אותה.</p>`
: '<div class="ed-empty"><i class="ti ti-360-view"></i><p>כאן תופיע תצוגה של החדר שנבחר.</p></div>'}</div></div>`;
if (cur) {
const tour = { kind: '360', rooms: ED.rooms, start: cur.id };
$('#edView').innerHTML = viewerShell(tour).replace('class="tv-rooms"', 'class="tv-rooms" hidden');
mountViewer($('#edView'), tour, { edit: true, start: cur.id,
onPick: p => { if (!ED.placing) return; const to = $('#edTo') && $('#edTo').value; if (!to) return; cur.links.push({ ...p, to }); ED.placing = null; TOUR_VIEW.drawHotspots(); edSyncPlace(); edCount(cur); },
onDelete: i => { cur.links.splice(i, 1); TOUR_VIEW.drawHotspots(); edCount(cur); } });
}
}
function edCount(r) { const s = $(`[data-ed-room="${CSS.escape(r.id)}"] small`); if (s) s.firstChild.textContent = r.links.length + ' מעברים'; }
function edSyncPlace() { const b = $('#edPlace'); if (!b) return; b.setAttribute('aria-pressed', !!ED.placing); b.lastChild.textContent = ED.placing ? 'לחצו בתמונה על המקום' : 'הוספת נקודת מעבר'; $('#edView .tv-stage')?.classList.toggle('placing', !!ED.placing); }
async function edAddFiles(files) {
const list = [...files].slice(0, TOUR_MAX_ROOMS - ED.rooms.length);
if (files.length > list.length) toast(`אפשר עד ${TOUR_MAX_ROOMS} חדרים בסיור`);
for (const f of list) {
if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast(`${f.name}: סוג קובץ לא נתמך`); continue; }
toast(`מעבד את ${f.name}…`);
try {
const c = await compressPano(f), id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const room = { id, name: 'חדר ' + (ED.rooms.length + 1), big: c.big, small: c.small, links: [] };
if (Math.abs(c.ratio - 2) > .08) room.warn = 'התמונה אינה ביחס 2:1 ותיראה מעוותת';
else if (c.w < 3000) room.warn = 'רזולוציה נמוכה — התמונה תיראה מטושטשת';
ED.rooms.push(room); if (!ED.start) ED.start = id; ED.sel = id;
} catch (e) { toast(`${f.name}: לא הצלחנו לקרוא את התמונה`); }
}
edThumbs(); edRender();
}
function edThumbs() {         // תמונות ממוזערות לרשימה (נוצרות מהגרסה הקטנה)
ED.rooms.forEach(r => { if (!ED.thumbs.has(r.id) && r.small) ED.thumbs.set(r.id, URL.createObjectURL(r.small)); });
}
function bindEditor() {
const root = $('#dlgBody');
if (root._edBound) { edThumbs(); edRender(); return; }   // #dlgBody קבוע — מחברים אירועים פעם אחת בלבד
root._edBound = true;
root.addEventListener('click', e => {
if (!ED) return;
const m = e.target.closest('[data-ed-mode]'); if (m) { ED.mode = m.dataset.edMode; edRender(); return; }
const rm = e.target.closest('[data-ed-rm]');
if (rm) { const id = rm.dataset.edRm; ED.rooms = ED.rooms.filter(r => r.id !== id); ED.rooms.forEach(r => { r.links = r.links.filter(x => x.to !== id); }); if (ED.start === id) ED.start = ED.rooms[0] && ED.rooms[0].id; if (ED.sel === id) ED.sel = ED.rooms[0] && ED.rooms[0].id; edThumbs(); edRender(); return; }
if (e.target.closest('#edPlace')) { ED.placing = !ED.placing; edSyncPlace(); return; }
const rr = e.target.closest('[data-ed-room]');
if (rr && !e.target.closest('input,button') && rr.dataset.edRoom !== ED.sel) { ED.sel = rr.dataset.edRoom; ED.placing = null; edRender(); return; }
if (e.target.closest('#edDel')) { TourStore.del(ED.id).then(() => { TOUR_KNOWN.delete(ED.id); toast('הטיוטה נמחקה'); openListing(ED.id); }); return; }
if (e.target.closest('#edSave')) edSave();
});
root.addEventListener('input', e => {
if (!ED) return;
const n = e.target.closest('[data-ed-name]'); if (n) { const r = ED.rooms.find(x => x.id === n.dataset.edName); if (r) r.name = n.value.trim() || r.name; return; }
if (e.target.id === 'edLink') { ED.link = e.target.value; clearTimeout(ED.lt); ED.lt = setTimeout(() => { const ok = parseTourUrl(ED.link), p = $('#edPrev'); if (p) p.innerHTML = ok ? embedHTML(ok) : ED.link ? '<p class="tv-err" role="alert">הקישור לא מוכר. צריך קישור https מאחד השירותים שברשימה.</p>' : ''; }, 500); }
});
root.addEventListener('change', e => {
if (!ED) return;
if (e.target.id === 'edFiles') edAddFiles(e.target.files);
if (e.target.id === 'edSplat') splatPick(e.target.files[0]);
if (e.target.name === 'edStart') ED.start = e.target.value;
});
edThumbs(); edRender();
}
async function edSave() {
let tour;
if (ED.mode === 'link') {
const ok = parseTourUrl(ED.link); if (!ok) { toast('צריך קישור תקין מאחד השירותים הנתמכים'); return; }
tour = { kind: 'link', url: ok.url, name: ok.name };
} else if (ED.mode === 'plan') {
const p = ED.plan;
if (p.kind === 'model') { if (!p.file) { toast('צריך לבחור קובץ מודל'); return; } tour = { kind: 'model', file: p.file, fileName: p.fileName, size: p.size, sun: p.sun }; }
else {
if (!p.img || !p.scale || !p.walls.length) { toast('צריך תוכנית עם קנה מידה וקירות מסומנים'); return; }
tour = { kind: 'plan', img: p.img, walls: p.walls, scale: p.scale, height: p.height, designs: p.designs, cur: p.cur || 0, sun: p.sun };
}
} else if (ED.mode === '3d') {
if (!ED.splat) { toast('צריך להעלות קובץ סיור תלת־ממדי'); return; }
const { file, fileName, size, flip } = ED.splat; tour = { kind: 'splat', file, fileName, size, flip };
} else {
if (!ED.rooms.length) { toast('צריך להעלות לפחות תמונת 360 אחת'); return; }
const lonely = ED.rooms.length > 1 && ED.rooms.filter(r => !r.links.length && !ED.rooms.some(o => o.links.some(x => x.to === r.id)));
if (lonely && lonely.length) toast(`שימו לב: אין מעבר אל ${lonely.map(r => r.name).join(', ')}. אפשר לעבור אליו גם מרשימת החדרים.`);
tour = { kind: '360', start: ED.start || ED.rooms[0].id, rooms: ED.rooms.map(({ id, name, big, small, links }) => ({ id, name, big, small, links })) };
}
Object.assign(tour, { status: 'pending', listingId: ED.id, createdAt: new Date().toISOString() });
try { await TourStore.put(ED.id, tour); TOUR_KNOWN.add(ED.id); }
catch (e) { toast(e && e.name === 'QuotaExceededError' ? 'אין מספיק מקום בדפדפן. נסו פחות תמונות.' : 'השמירה נכשלה. נסו שוב.'); return; }
const id = ED.id; ED.thumbs.forEach(u => URL.revokeObjectURL(u)); ED = null;
toast('הסיור נשמר וממתין לאישור'); openTour(id);
}
function tourButtons(l) {     // נקרא מתוך listingHTML
const has = DEMO_TOURS[l.id] || TOUR_KNOWN.has(l.id);
return {
photo: has ? `<button class="tv-open" data-tour="${l.id}"><i class="ti ti-360-view"></i>סיור וירטואלי</button>` : '',
tool: `<button class="tl" data-tour-edit="${l.id}"><i class="ti ti-360-view"></i>${TOUR_KNOWN.has(l.id) ? 'עריכת הסיור' : 'הוספת סיור'}</button>`
};
}
function initTour() {
document.addEventListener('click', e => {
const t = e.target.closest('[data-tour]'); if (t) { e.preventDefault(); openTour(t.dataset.tour); return; }
const ed = e.target.closest('[data-tour-edit]'); if (ed) { e.preventDefault(); openTourEditor(ed.dataset.tourEdit); }
});
dlg.addEventListener('close', () => { if (TOUR_VIEW) TOUR_VIEW.dispose(); if (ED) { ED.thumbs.forEach(u => URL.revokeObjectURL(u)); ED = null; } });
TourStore.open().then(db => { const r = db.transaction('tours').objectStore('tours').getAllKeys(); r.onsuccess = () => r.result.forEach(k => TOUR_KNOWN.add(k)); }).catch(() => {});
}
const SPLAT_EXT = /\.(spz|ply|splat|ksplat|sog)$/i;
const SPLAT_WARN_MB = 30, SPLAT_MAX_MB = 150;   // יעד מובייל 15–30MB לפי האפיון
FORMS.tour3d = { title: 'סיור תלת־ממדי לנכס שלך', intro: 'אנחנו בודקים אם להפעיל שירות שהופך סרטון מהטלפון לסיור תלת־ממדי. השאירו פרטים ונחזור אליכם כשייפתח.', fields: [F.name, F.phone, F.email, { n: 'what', l: 'מה הנכס?', t: 'select', o: ['דירה למכירה', 'דירה להשכרה', 'נכס מסחרי', 'פרויקט חדש'] }], submit: 'אני רוצה' };
function guideHTML(back) {
return `<h3 id="dlgTitle">איך יוצרים סיור תלת־ממדי</h3>
<p class="tv-sub">בשלב הזה יוצרים את הסיור באפליקציה חינמית בטלפון ומעלים אותו ל-NexIL.</p>
<ol class="sg-steps">
<li><b>מורידים אפליקציית סריקה</b><span>Polycam, Luma או Scaniverse. בכולן אפשר ליצור סיור תלת־ממדי (Gaussian Splat) מסרטון או מצילום רציף.</span></li>
<li><b>מצלמים לפי הכללים למטה</b><span>3–10 דקות לכל קומה. עדיף לצלם כל חדר בנפרד אם הדירה גדולה.</span></li>
<li><b>מייצאים קובץ</b><span>באפליקציה בוחרים ייצוא בפורמט <span dir="ltr">.spz</span> (הכי קטן) או <span dir="ltr">.ply</span>. אפשר גם להעתיק קישור שיתוף ולהדביק אותו בלשונית "קישור לסיור".</span></li>
<li><b>מעלים בדף הנכס</b><span>"הוספת סיור" ← "סיור תלת־ממדי". הסיור יעלה לאתר רק אחרי אישור.</span></li></ol>
<h4 class="sg-h">כללי צילום</h4>
<ul class="sg-tips">
<li><i class="ti ti-aperture"></i>עדשה רחבה (0.5×) אם יש בטלפון</li>
<li><i class="ti ti-walk"></i>הליכה איטית מאוד, בלי תנועות חדות</li>
<li><i class="ti ti-rotate-360"></i>לאורך הקירות ובאלכסונים, כל פינה מכמה כיוונים</li>
<li><i class="ti ti-sun"></i>אור יום, כל האורות דולקים, וילונות פתוחים</li>
<li><i class="ti ti-user-off"></i>בלי אנשים ובעלי חיים בצילום</li>
<li><i class="ti ti-mirror"></i>מכסים מראות וחלונות מבריקים ככל האפשר</li>
<li><i class="ti ti-lock"></i>מסתירים מסמכים, תמונות משפחה ופרטים מזהים</li></ul>
<div class="tv-actions"><button class="btn btn-primary" data-open="tour3d"><i class="ti ti-video"></i>רוצה שנעשה את זה בשבילי</button>${back ? '<button class="btn btn-line" data-back>חזרה</button>' : ''}</div>
<p class="tv-note">כפתור "רוצה שנעשה את זה בשבילי" עוזר לנו לבדוק ביקוש לשירות שיהפוך סרטון לסיור. השירות עוד לא פעיל.</p>`;
}
function openGuide(back) { openDlg('html', { wide: true, kind: 'guide', html: guideHTML(back) }); }
function splatEditorHTML() {
const f = ED.splat;
return `<div class="ed-grid"><div>
<label class="ed-drop"><input type="file" id="edSplat" accept=".spz,.ply,.splat,.ksplat,.sog"><i class="ti ti-cube-3d-sphere"></i><b>העלאת קובץ סיור תלת־ממדי</b><span>קובץ <span dir="ltr">.spz / .ply / .splat / .ksplat / .sog</span> מאפליקציית סריקה. עד ${SPLAT_MAX_MB}MB, ועדיף עד ${SPLAT_WARN_MB}MB כדי שייטען מהר בטלפון.</span></label>
${f ? `<p class="ed-file"><i class="ti ti-file-3d"></i><span dir="ltr">${escH(f.fileName)}</span> · ${(f.size / 1048576).toFixed(1)}MB${f.size > SPLAT_WARN_MB * 1048576 ? ' · <span class="tv-err">כבד לטלפון — מומלץ לייצא כ-.spz</span>' : ''}</p>` : ''}
<p class="tv-hint">אין לכם קובץ? <button class="lnk" data-guide>איך יוצרים סיור תלת־ממדי</button></p></div>
<div>${f ? '<div id="edSplatView"></div><p class="tv-hint">אם הסיור מופיע הפוך, לחצו על כפתור ההיפוך. הבחירה נשמרת.</p>' : '<div class="ed-empty"><i class="ti ti-cube-3d-sphere"></i><p>כאן תופיע תצוגה של הסיור.</p></div>'}</div></div>`;
}
function splatEditorMount() {
if (ED.splat) mountSplat($('#edSplatView'), ED.splat, { onFlip: v => { ED.splat.flip = v; } });
}
function splatPick(file) {
if (!file) return;
if (!SPLAT_EXT.test(file.name)) { toast('סוג קובץ לא נתמך. צריך .spz, .ply, .splat, .ksplat או .sog'); return; }
if (file.size > SPLAT_MAX_MB * 1048576) { toast(`הקובץ גדול מ-${SPLAT_MAX_MB}MB. ייצאו מחדש כ-.spz או באיכות נמוכה יותר.`); return; }
ED.splat = { file, fileName: file.name, size: file.size, flip: true };
edRender();
}
let SPLAT_VIEW = null, SPARK_NS = null;
function loadSpark() {
if (SPARK_NS) return Promise.resolve(SPARK_NS);
return Promise.all([import('three'), import('@sparkjsdev/spark'), import('three/addons/controls/OrbitControls.js')])
.then(([T, S, O]) => (SPARK_NS = { T, S, OrbitControls: O.OrbitControls }));
}
class SplatViewer {
constructor(host, data, o = {}) {
const { T, S, OrbitControls } = SPARK_NS;
this.host = host; this.o = o; this.T = T; this.alive = true; this.keys = new Set();
this.stage = $('.tv-stage', host);
this.renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd() ? 1.25 : 2));
this.stage.prepend(this.renderer.domElement);
this.scene = new T.Scene(); this.scene.background = new T.Color(cssVar('--night-2'));
this.camera = new T.PerspectiveCamera(70, 1, .05, 500); this.camera.position.set(0, 0, 2.5);
this.scene.add(new S.SparkRenderer({ renderer: this.renderer }));
this.controls = new OrbitControls(this.camera, this.renderer.domElement);
Object.assign(this.controls, { enableDamping: !reduce, dampingFactor: .08, rotateSpeed: -.45, zoomSpeed: .8, panSpeed: .8, minDistance: .05, maxDistance: 60 });
this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
this.bindKeys();
this.renderer.setAnimationLoop(() => this.frame());
this.load(data);
}
async load(data) {
const { S } = SPARK_NS, ld = $('.tv-load', this.host);
try {
const bytes = data.file ? new Uint8Array(await data.file.arrayBuffer()) : null;
const opts = bytes ? { fileBytes: bytes, fileName: data.fileName } : { url: data.url };
opts.onLoad = () => { if (this.alive) { ld.hidden = true; this.frameView(); } };
this.mesh = new S.SplatMesh(opts);
this.setFlip(data.flip !== false);
this.scene.add(this.mesh);
if (this.mesh.initialized && this.mesh.initialized.then) this.mesh.initialized.then(opts.onLoad).catch(e => this.fail(e));
} catch (e) { this.fail(e); }
}
fail(e) { console.warn('הסיור התלת־ממדי לא נטען', e); const ld = $('.tv-load', this.host); if (ld) ld.textContent = 'לא הצלחנו לפתוח את הקובץ. ודאו שזה קובץ סיור תלת־ממדי תקין.'; }
setFlip(on) { this.flip = on; if (this.mesh) this.mesh.quaternion.set(on ? 1 : 0, 0, 0, on ? 0 : 1); this.frameView(); }
frameView() {        // מציב את המצלמה במרכז הסצנה, מעט מאחור — מתאים לסריקת חדר
if (!this.mesh) return;
let c = new this.T.Vector3(), r = 2;
try { const b = this.mesh.getBoundingBox ? this.mesh.getBoundingBox() : null; if (b && !b.isEmpty()) { b.applyMatrix4(this.mesh.matrixWorld.compose(this.mesh.position, this.mesh.quaternion, this.mesh.scale)); b.getCenter(c); r = Math.max(.5, b.getSize(new this.T.Vector3()).length() / 6); } } catch (e) { /* ברירת מחדל */ }
this.controls.target.copy(c); this.camera.position.set(c.x, c.y, c.z + r); this.controls.update();
}
bindKeys() {          // חצים/WASD להליכה, בנוסף לגרירה וזום
const st = this.stage;
st.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); this.keys.add(k); } });
st.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
st.addEventListener('blur', () => this.keys.clear());
}
frame() {
if (!this.alive) return;
if (!this.host.isConnected) { this.dispose(); return; }
if (this.keys.size) {
const T = this.T, f = new T.Vector3(); this.camera.getWorldDirection(f); f.y = 0; f.normalize();
const s = new T.Vector3().crossVectors(f, this.camera.up).normalize(), m = new T.Vector3(), sp = .03;
if (this.keys.has('w') || this.keys.has('arrowup')) m.add(f); if (this.keys.has('s') || this.keys.has('arrowdown')) m.sub(f);
if (this.keys.has('d') || this.keys.has('arrowright')) m.add(s); if (this.keys.has('a') || this.keys.has('arrowleft')) m.sub(s);
m.multiplyScalar(sp); this.camera.position.add(m); this.controls.target.add(m);
}
this.controls.update(); this.renderer.render(this.scene, this.camera);
}
resize() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
dispose() {
if (!this.alive) return; this.alive = false; this.ro.disconnect(); this.renderer.setAnimationLoop(null);
this.controls.dispose(); if (this.mesh && this.mesh.dispose) this.mesh.dispose(); this.renderer.dispose();
if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
if (SPLAT_VIEW === this) SPLAT_VIEW = null;
}
}
function splatShell(tour) {
return `<div class="tv" dir="${DIR}"><div class="tv-stage" tabindex="0" aria-label="סיור תלת־ממדי. גוררים כדי להסתובב, גלגלת או צביטה לזום, חצים להליכה">
<div class="tv-load" role="status"><span class="tv-spin"></span>טוען סיור תלת־ממדי…</div>
<div class="tv-top">${tour.status === 'pending' ? '<span class="tv-badge warn">טיוטה — ממתין לאישור</span>' : ''}</div>
<div class="tv-ctrl"><button class="tv-fs" type="button" aria-label="מסך מלא"><i class="ti ti-maximize"></i></button>
<button class="tv-flip" type="button" aria-label="היפוך הסיור"><i class="ti ti-arrows-vertical"></i></button>
<button class="tv-home" type="button" aria-label="חזרה לנקודת ההתחלה"><i class="ti ti-focus-centered"></i></button></div></div>
<p class="tv-hint">גוררים כדי להסתובב · גלגלת או צביטה לזום · חצים או WASD להליכה</p></div>`;
}
async function mountSplat(host, data, o = {}) {
if (!host) return;
if (SPLAT_VIEW) SPLAT_VIEW.dispose();
host.innerHTML = splatShell(data);
try { await loadSpark(); } catch (e) { $('.tv-load', host).textContent = 'הצופה לא נטען. בדקו חיבור לאינטרנט ונסו שוב.'; return; }
if (!host.isConnected) return;
let v; try { v = new SplatViewer(host, data, o); } catch (e) { $('.tv-load', host).textContent = 'הדפדפן הזה לא תומך בתצוגה תלת־ממדית (WebGL2).'; return; }
SPLAT_VIEW = v;
host.onclick = e => {
if (e.target.closest('.tv-flip')) { v.setFlip(!v.flip); if (o.onFlip) o.onFlip(v.flip); }
else if (e.target.closest('.tv-home')) v.frameView();
else if (e.target.closest('.tv-fs')) { const el = $('.tv', host); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
};
}
function openSplatTour(l, tour) {
const html = `<h3 id="dlgTitle">סיור תלת־ממדי — ${escH(l.street)}</h3><div id="splatHost"></div>
${tour.status === 'pending' ? '<p class="tv-note">הטיוטה נשמרה רק בדפדפן הזה. היא תוצג לגולשים רק אחרי אישור, כשיחובר השרת.</p>' : ''}
<div class="tv-actions"><button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה לנכס</button><button class="btn btn-line" data-tour-edit="${escH(l.id)}"><i class="ti ti-pencil"></i>עריכת הסיור</button></div>`;
openDlg('html', { wide: true, kind: 'tour', html, after: () => mountSplat($('#splatHost'), tour) });
}
function initTour3d() {
document.addEventListener('click', e => { if (e.target.closest('[data-guide]')) { e.preventDefault(); openGuide(true); } });
dlg.addEventListener('close', () => { if (SPLAT_VIEW) SPLAT_VIEW.dispose(); });
}
const PL_H = 2.7, PL_T = .15, PL_DOOR = .9, PL_WIN = 1.4, PL_SILL = .9, PL_HEAD = 2.1, PL_EYE = 1.6;
const FLOORS = {
oak:      { n: 'פרקט אלון', c: ['#B98A5E', '#A97B52', '#C4976B'] },
porcelain:{ n: 'פורצלן בהיר', c: ['#DCD8D2', '#D2CEC8'] },
grey:     { n: 'פורצלן אפור', c: ['#9C9C99', '#91918E'] },
terrazzo: { n: 'טרצו', c: ['#E6E1DA'] },
concrete: { n: 'בטון מוחלק', c: ['#B4B2AE'] }
};
const WALLS = { white: ['לבן', '#F4F2EE'], cream: ['שמנת', '#EFE6D6'], grey: ['אפור בהיר', '#D9D9D6'], sage: ['ירוק מרווה', '#C9D3C0'], smoke: ['כחול עשן', '#C7D0DA'], blush: ['ורוד עתיק', '#E6D3D1'] };
function floorCanvas(id) {
const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), f = FLOORS[id], r = rng(id.length * 97);
x.fillStyle = f.c[0]; x.fillRect(0, 0, S, S);
if (id === 'oak') {
const rows = 11, h = S / rows;
for (let i = 0; i < rows; i++) { let px = -r() * 200; while (px < S) { const w = 140 + r() * 160; x.fillStyle = f.c[Math.floor(r() * f.c.length)]; x.fillRect(px, i * h, w, h); x.strokeStyle = 'rgba(60,35,15,.35)'; x.strokeRect(px + .5, i * h + .5, w, h); for (let g = 0; g < 4; g++) { x.strokeStyle = 'rgba(80,50,25,.12)'; x.beginPath(); const gy = i * h + r() * h; x.moveTo(px, gy); x.bezierCurveTo(px + w / 3, gy + 3, px + w * 2 / 3, gy - 3, px + w, gy); x.stroke(); } px += w; } }
} else if (id === 'porcelain' || id === 'grey') {
const n = 2, s = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = f.c[(i + j) % f.c.length]; x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, S); x.moveTo(0, i * s); x.lineTo(S, i * s); x.stroke(); }
} else {
const dots = id === 'terrazzo' ? 1400 : 2600;
for (let i = 0; i < dots; i++) { const t = r(); x.fillStyle = id === 'terrazzo' ? ['#9A8F84', '#C9B9A6', '#6F6A66', '#D9C7B8'][i % 4] : `rgba(${t > .5 ? 255 : 0},${t > .5 ? 255 : 0},${t > .5 ? 255 : 0},.05)`; const rad = id === 'terrazzo' ? 1 + r() * 4 : 2 + r() * 10; x.beginPath(); x.arc(r() * S, r() * S, rad, 0, 7); x.fill(); }
}
return cv;
}
const SAMPLE_PX = 100;
function samplePlanWalls() {
const W = (a, b, ops = []) => ({ a, b, ops });
return [
W([100, 100], [1100, 100], [{ type: 'window', t: .25, w: 1.6 }, { type: 'window', t: .75, w: 1.6 }]),
W([1100, 100], [1100, 800], [{ type: 'window', t: .75, w: 1.2 }]),
W([1100, 800], [100, 800], [{ type: 'door', t: .58, w: 1 }, { type: 'window', t: .8, w: 1.6 }]),
W([100, 800], [100, 100], [{ type: 'window', t: .5, w: 1.2 }]),
W([600, 100], [600, 450], [{ type: 'door', t: .78, w: .9 }]),
W([600, 450], [1100, 450], [{ type: 'door', t: .15, w: .9 }]),
W([100, 450], [600, 450], [{ type: 'door', t: .42, w: .8 }]),
W([600, 450], [600, 800], [{ type: 'door', t: .3, w: .8 }])
];
}
function samplePlanImage() {
const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900; const x = cv.getContext('2d');
x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 900);
x.strokeStyle = '#222'; x.lineCap = 'square';
for (const w of samplePlanWalls()) {
const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, cuts = w.ops.map(o => [o.t * L - o.w * SAMPLE_PX / 2, o.t * L + o.w * SAMPLE_PX / 2, o.type]).sort((a, b) => a[0] - b[0]);
let c = 0; x.lineWidth = 14;
const seg = (s, e) => { x.beginPath(); x.moveTo(w.a[0] + ux * s, w.a[1] + uy * s); x.lineTo(w.a[0] + ux * e, w.a[1] + uy * e); x.stroke(); };
for (const [s, e, ty] of cuts) {
seg(c, s); c = e;
if (ty === 'window') { x.lineWidth = 3; const n = [-uy * 5, ux * 5]; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(w.a[0] + ux * s + n[0] * k, w.a[1] + uy * s + n[1] * k); x.lineTo(w.a[0] + ux * e + n[0] * k, w.a[1] + uy * e + n[1] * k); x.stroke(); } x.lineWidth = 14; }
else { x.lineWidth = 2; x.beginPath(); const px = w.a[0] + ux * s, py = w.a[1] + uy * s, ang = Math.atan2(uy, ux); x.arc(px, py, e - s, ang, ang + Math.PI / 2); x.stroke(); x.lineWidth = 14; }
}
seg(c, L);
}
x.fillStyle = '#444'; x.font = '600 30px Heebo, sans-serif'; x.textAlign = 'center';
[['סלון ומטבח', 350, 640], ['חדר שינה', 350, 290], ['חדר שינה', 850, 290], ['חדר רחצה', 850, 640]].forEach(([t, a, b]) => x.fillText(t, a, b));
x.strokeStyle = '#B03A48'; x.fillStyle = '#B03A48'; x.lineWidth = 2; x.beginPath(); x.moveTo(100, 50); x.lineTo(1100, 50); x.moveTo(100, 38); x.lineTo(100, 62); x.moveTo(1100, 38); x.lineTo(1100, 62); x.stroke();
x.fillText('10.00 מ׳', 600, 40);
x.font = '22px Heebo, sans-serif'; x.fillStyle = '#888'; x.fillText('תוכנית לדוגמה (הדמיה)', 600, 870);
return cv;
}
const PE = { tool: 'scale', chain: null, hover: null, scalePts: [], view: { z: 1, px: 0, py: 0 }, undo: [], img: null };
function planTools() {
return [['scale', 'ti-ruler-measure', 'קנה מידה'], ['wall', 'ti-line', 'קיר'], ['door', 'ti-door', 'דלת'], ['window', 'ti-window', 'חלון'], ['erase', 'ti-eraser', 'מחיקה'], ['pan', 'ti-hand-move', 'הזזה']];
}
const PE_HINT = {
scale: 'לחצו על שתי נקודות בקצוות של קיר שהאורך שלו ידוע (למשל קו מידה בתוכנית), ואז כתבו את האורך במטרים.',
wall: 'לחיצה אחרי לחיצה מציירת קירות רצופים. לחיצה כפולה או Esc מסיימת. הקירות נצמדים לקווים ישרים ולפינות קיימות.',
door: 'לחצו על קיר כדי להוסיף דלת (90 ס״מ).', window: 'לחצו על קיר כדי להוסיף חלון (1.40 מ׳).',
erase: 'לחצו על קיר, דלת או חלון כדי למחוק.', pan: 'גררו כדי להזיז את התוכנית. גלגלת או +/− לזום.'
};
function planEditorHTML() {
const p = ED.plan;
if (p.kind === 'model') return modelEditorHTML();
if (!p.img && !PE.img) return `<div class="ed-grid"><div>
<label class="ed-drop"><input type="file" id="plImg" accept="image/png,image/jpeg,image/webp"><i class="ti ti-file-upload"></i><b>העלאת תוכנית דירה</b><span>תמונה של התוכנית (PNG או JPG). יש PDF? צלמו מסך של העמוד ושמרו כתמונה.</span></label>
<p class="tv-hint">אין תוכנית בהישג יד? <button class="lnk" id="plSample">נסו עם תוכנית לדוגמה</button> · <button class="lnk" id="plSampleDone">דוגמה מסומנת מוכנה</button></p>
<p class="tv-hint">יש מודל מהאדריכל? <button class="lnk" id="plModel">ייבוא מודל תלת־ממדי (GLB)</button></p></div>
<div class="ed-empty"><i class="ti ti-building-community"></i><p>מתוכנית דירה למודל תלת־ממדי שאפשר להסתובב בו, עוד לפני שהבניין נבנה.</p></div></div>`;
const ok = !!p.walls.length && !!p.scale;
return `<div class="pe">
<div class="pe-bar" role="toolbar" aria-label="כלי סימון">${planTools().map(([id, ic, t]) => `<button class="pe-t" data-pe-tool="${id}" aria-pressed="${PE.tool === id}"><i class="ti ${ic}"></i><span>${t}</span></button>`).join('')}
<span class="pe-sp"></span><button class="pe-t" id="peUndo" aria-label="ביטול פעולה אחרונה"><i class="ti ti-arrow-back-up"></i></button><button class="pe-t" id="peZin" aria-label="הגדלה"><i class="ti ti-zoom-in"></i></button><button class="pe-t" id="peZout" aria-label="הקטנה"><i class="ti ti-zoom-out"></i></button></div>
<p class="pe-hint" id="peHint">${PE_HINT[PE.tool]}</p>
<div class="pe-stage"><canvas id="peCv" aria-label="תוכנית הדירה לסימון"></canvas>
<form class="pe-len" id="peLen" hidden><label>אורך הקו במטרים <input type="number" id="peLenV" min=".3" max="200" step=".01" required inputmode="decimal"></label><button class="btn btn-primary" type="submit">אישור</button></form></div>
<div class="pe-stat"><span>${p.scale ? `קנה מידה: <b>${(1 / p.scale).toFixed(1)}</b> פיקסלים למטר` : '<span class="tv-err">עדיין אין קנה מידה</span>'}</span><span>${p.walls.length} קירות · ${p.walls.reduce((a, w) => a + w.ops.length, 0)} פתחים</span>
<label class="pe-h">גובה תקרה <input type="number" id="peH" min="2.2" max="6" step=".05" value="${p.height}"> מ׳</label></div>
<div class="tv-actions"><button class="btn btn-primary" id="peBuild" ${ok ? '' : 'disabled'}><i class="ti ti-cube"></i>הקמה בתלת־ממד</button><button class="btn btn-line" id="peReset"><i class="ti ti-file-upload"></i>תוכנית אחרת</button></div>
<div id="pe3d"></div></div>`;
}
function planEditorMount() {
const p = ED.plan; if (p.kind === 'model') { modelEditorMount(); return; }
const cv = $('#peCv'); if (!cv) return;
const go = () => { peFit(); peDraw(); bindPE(cv); if (p.built) peBuild(); };
if (PE.img && PE.imgOf === p.img) go();
else if (p.img) { const u = URL.createObjectURL(p.img), im = new Image(); im.onload = () => { PE.img = im; PE.imgOf = p.img; go(); }; im.src = u; }
}
function peFit() {
const cv = $('#peCv'), st = cv.parentElement, W = st.clientWidth, H = st.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; PE.dpr = d;
const im = PE.img; PE.k0 = Math.min(W / im.width, H / im.height) * .96; if (!PE.view.set) { PE.view = { z: 1, px: (W - im.width * PE.k0) / 2, py: (H - im.height * PE.k0) / 2, set: 1 }; }
}
const peK = () => PE.k0 * PE.view.z;
const toImg = (sx, sy) => [(sx - PE.view.px) / peK(), (sy - PE.view.py) / peK()];
const toScr = p => [p[0] * peK() + PE.view.px, p[1] * peK() + PE.view.py];
function peSnap(pt) {
const p = ED.plan, tol = 12 / peK();
for (const w of p.walls) for (const e of [w.a, w.b]) if (Math.hypot(e[0] - pt[0], e[1] - pt[1]) < tol) return [e[0], e[1]];
if (PE.chain) { const dx = pt[0] - PE.chain[0], dy = pt[1] - PE.chain[1]; if (Math.abs(dy) < Math.abs(dx) * .14) return [pt[0], PE.chain[1]]; if (Math.abs(dx) < Math.abs(dy) * .14) return [PE.chain[0], pt[1]]; }
return pt;
}
function nearWall(pt, tolPx = 14) {
let best = null; const tol = tolPx / peK();
ED.plan.walls.forEach((w, i) => { const L2 = (w.b[0] - w.a[0]) ** 2 + (w.b[1] - w.a[1]) ** 2; if (!L2) return; const t = clamp(((pt[0] - w.a[0]) * (w.b[0] - w.a[0]) + (pt[1] - w.a[1]) * (w.b[1] - w.a[1])) / L2, 0, 1); const d = Math.hypot(w.a[0] + t * (w.b[0] - w.a[0]) - pt[0], w.a[1] + t * (w.b[1] - w.a[1]) - pt[1]); if (d < tol && (!best || d < best.d)) best = { i, t, d, w }; });
return best;
}
const wallLenM = w => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) * ED.plan.scale;
function pePush() { PE.undo.push(JSON.stringify(ED.plan.walls)); if (PE.undo.length > 60) PE.undo.shift(); }
function peChanged() { ED.plan.built = false; peDraw(); peStat(); const b = $('#peBuild'); if (b) b.disabled = !(ED.plan.walls.length && ED.plan.scale); }
function peStat() { const s = $('.pe-stat span:nth-child(2)'); if (s) s.textContent = `${ED.plan.walls.length} קירות · ${ED.plan.walls.reduce((a, w) => a + w.ops.length, 0)} פתחים`; }
function bindPE(cv) {
if (cv._b) return; cv._b = 1;
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let drag = null;
cv.addEventListener('pointerdown', e => {
const [sx, sy] = pos(e), p = ED.plan;
if (PE.tool === 'pan' || e.button === 1) { drag = { sx, sy, px: PE.view.px, py: PE.view.py }; cv.setPointerCapture(e.pointerId); return; }
const pt = toImg(sx, sy);
if (PE.tool === 'scale') {
PE.scalePts.push(pt); if (PE.scalePts.length > 2) PE.scalePts = [pt];
if (PE.scalePts.length === 2) { const f = $('#peLen'); f.hidden = false; $('#peLenV').value = ''; $('#peLenV').focus(); }
} else if (PE.tool === 'wall') {
const q = peSnap(pt);
if (!PE.chain) PE.chain = q;
else if (Math.hypot(q[0] - PE.chain[0], q[1] - PE.chain[1]) * peK() < 6) PE.chain = null;
else { pePush(); p.walls.push({ a: PE.chain, b: q, ops: [] }); PE.chain = q; peChanged(); }
} else if (PE.tool === 'door' || PE.tool === 'window') {
if (!p.scale) { toast('קודם קובעים קנה מידה'); return; }
const n = nearWall(pt); if (!n) return;
const L = wallLenM(n.w), wd = PE.tool === 'door' ? PL_DOOR : PL_WIN;
if (L < wd + .1) { toast('הקיר קצר מדי לפתח הזה'); return; }
const half = wd / 2 / L, t = clamp(n.t, half + .02, 1 - half - .02);
if (n.w.ops.some(o => Math.abs(o.t - t) * L < (o.w + wd) / 2)) { toast('יש כבר פתח במקום הזה'); return; }
pePush(); n.w.ops.push({ type: PE.tool, t, w: wd }); peChanged();
} else if (PE.tool === 'erase') {
const n = nearWall(pt); if (!n) return; pePush();
const L = Math.hypot(n.w.b[0] - n.w.a[0], n.w.b[1] - n.w.a[1]), oi = n.w.ops.findIndex(o => Math.abs(o.t - n.t) * L < (o.w / p.scale) / 2 + 4 / peK());
if (oi >= 0) n.w.ops.splice(oi, 1); else p.walls.splice(n.i, 1);
peChanged();
}
peDraw();
});
cv.addEventListener('pointermove', e => {
const [sx, sy] = pos(e);
if (drag) { PE.view.px = drag.px + sx - drag.sx; PE.view.py = drag.py + sy - drag.sy; peDraw(); return; }
PE.hover = toImg(sx, sy); if (PE.tool === 'wall' || PE.tool === 'scale') peDraw();
});
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('dblclick', () => { PE.chain = null; peDraw(); });
cv.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = pos(e); peZoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, sx, sy); }, { passive: false });
cv.tabIndex = 0;
cv.addEventListener('keydown', e => { if (e.key === 'Escape') { PE.chain = null; PE.scalePts = []; peDraw(); } });
}
function peZoom(f, sx, sy) {
const cv = $('#peCv'); if (sx == null) { sx = cv.clientWidth / 2; sy = cv.clientHeight / 2; }
const [ix, iy] = toImg(sx, sy); PE.view.z = clamp(PE.view.z * f, .5, 8); PE.view.px = sx - ix * peK(); PE.view.py = sy - iy * peK(); peDraw();
}
function peDraw() {
const cv = $('#peCv'); if (!cv || !PE.img) return;
const x = cv.getContext('2d'), d = PE.dpr, p = ED.plan, brand = cssVar('--brand'), k = peK();
x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
x.save(); x.translate(PE.view.px, PE.view.py); x.scale(k, k); x.globalAlpha = .85; x.drawImage(PE.img, 0, 0); x.restore();
x.lineCap = 'round'; x.font = '600 12px Heebo, sans-serif'; x.textAlign = 'center';
const line = (a, b, c, w) => { const A = toScr(a), B = toScr(b); x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); };
const label = (a, b, t) => { const A = toScr(a), B = toScr(b), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, tw = x.measureText(t).width + 8; x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(mx - tw / 2, my - 9, tw, 18); x.fillStyle = '#222'; x.fillText(t, mx, my + 4); };
for (const w of p.walls) {
line(w.a, w.b, brand, 6);
const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
for (const o of w.ops) { const hw = p.scale ? o.w / p.scale / 2 / L : .05, a = [w.a[0] + (w.b[0] - w.a[0]) * (o.t - hw), w.a[1] + (w.b[1] - w.a[1]) * (o.t - hw)], b = [w.a[0] + (w.b[0] - w.a[0]) * (o.t + hw), w.a[1] + (w.b[1] - w.a[1]) * (o.t + hw)]; line(a, b, o.type === 'door' ? '#E09A3E' : '#4F9BD9', 8); }
for (const e of [w.a, w.b]) { const s = toScr(e); x.fillStyle = '#fff'; x.strokeStyle = brand; x.lineWidth = 2; x.beginPath(); x.arc(s[0], s[1], 4, 0, 7); x.fill(); x.stroke(); }
if (p.scale && L * k > 60) label(w.a, w.b, wallLenM(w).toFixed(2) + ' מ׳');
}
if (PE.tool === 'wall' && PE.chain && PE.hover) { const q = peSnap(PE.hover); x.setLineDash([6, 5]); line(PE.chain, q, brand, 3); x.setLineDash([]); if (p.scale) label(PE.chain, q, (Math.hypot(q[0] - PE.chain[0], q[1] - PE.chain[1]) * p.scale).toFixed(2) + ' מ׳'); }
if (PE.tool === 'scale' && PE.scalePts.length) { const b = PE.scalePts[1] || PE.hover; if (b) { line(PE.scalePts[0], b, '#B03A48', 3); } PE.scalePts.forEach(s => { const q = toScr(s); x.fillStyle = '#B03A48'; x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fill(); }); }
}
function peSetTool(t) { PE.tool = t; PE.chain = null; if (t !== 'scale') { PE.scalePts = []; const f = $('#peLen'); if (f) f.hidden = true; } $$('[data-pe-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.peTool === t)); const h = $('#peHint'); if (h) h.textContent = PE_HINT[t]; peDraw(); }
function peNewPlan(blob, walls, scale) {
Object.assign(ED.plan, { kind: 'plan', img: blob, walls: walls || [], scale: scale || null, built: false });
PE.img = null; PE.view = { z: 1, px: 0, py: 0 }; PE.undo = []; PE.chain = null; PE.scalePts = [];
PE.tool = scale ? 'wall' : 'scale'; edRender();
}
function peBuild() {
const host = $('#pe3d'); if (!host) return; ED.plan.built = true;
mountPlan3d(host, ED.plan, { edit: true }); host.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
}
function planEditorEvents(root) {
root.addEventListener('click', e => {
if (!ED || ED.mode !== 'plan') return;
const t = e.target.closest('[data-pe-tool]'); if (t) { peSetTool(t.dataset.peTool); return; }
if (e.target.closest('#peUndo')) { const s = PE.undo.pop(); if (s) { ED.plan.walls = JSON.parse(s); peChanged(); } return; }
if (e.target.closest('#peZin')) { peZoom(1.25); return; }
if (e.target.closest('#peZout')) { peZoom(1 / 1.25); return; }
if (e.target.closest('#plSample') || e.target.closest('#plSampleDone')) {
const done = !!e.target.closest('#plSampleDone');
samplePlanImage().toBlob(b => { peNewPlan(b, done ? samplePlanWalls() : [], done ? 1 / SAMPLE_PX : null); if (done) { const d0 = ED.plan.designs[0]; d0.furniture = SAMPLE_FURN.map(f => ({ ...f })); d0.fabric = 'olive'; ED.plan.built = true; edRender(); } }, 'image/png'); return;
}
if (e.target.closest('#plModel')) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.glb,.gltf'; i.onchange = () => modelPick(i.files[0]); i.click(); return; }
if (e.target.closest('#peReset')) { ED.plan = newPlan(); PE.img = null; edRender(); return; }
if (e.target.closest('#peBuild')) { peBuild(); return; }
});
root.addEventListener('submit', e => {
if (e.target.id !== 'peLen') return; e.preventDefault();
const m = parseFloat($('#peLenV').value), [a, b] = PE.scalePts, px = a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
if (!(m > 0) || px < 5) { toast('צריך לסמן קו ואורך תקין'); return; }
ED.plan.scale = m / px; PE.scalePts = []; e.target.hidden = true; toast('קנה המידה נשמר. עכשיו מסמנים קירות.');
const keep = PE.view; edRender(); PE.view = keep; peSetTool('wall');
});
root.addEventListener('change', e => {
if (!ED || ED.mode !== 'plan') return;
if (e.target.id === 'plImg') { const f = e.target.files[0]; if (!f) return; if (!/^image\//.test(f.type)) { toast('צריך קובץ תמונה'); return; } encode2(f).then(b => peNewPlan(b)); }
if (e.target.id === 'peH') { ED.plan.height = clamp(parseFloat(e.target.value) || PL_H, 2.2, 6); ED.plan.built = false; }
if (e.target.id === 'plGlb') modelPick(e.target.files[0]);
});
addEventListener('resize', () => { if (ED && ED.mode === 'plan' && $('#peCv') && PE.img) { peFit(); peDraw(); } });
}
async function encode2(file) {     // תוכנית: עד 3000 פיקסלים, בלי נתוני EXIF
const bm = await toBitmap(file), b = await encode(bm, 3000); if (bm.close) bm.close(); return b;
}
const newPlan = () => ({ kind: 'plan', img: null, walls: [], scale: null, height: PL_H, designs: [{ name: 'עיצוב 1', floor: 'oak', wall: 'white' }], cur: 0, sun: 135 });
function modelPick(f) {
if (!f) return;
if (!/\.(glb|gltf)$/i.test(f.name)) { toast('צריך קובץ GLB. קבצי IFC/FBX/SKP ממירים קודם ל-GLB (למשל ב-Blender).'); return; }
if (f.size > 80 * 1048576) { toast('המודל גדול מ-80MB. בקשו מהאדריכל גרסה מוקטנת.'); return; }
Object.assign(ED.plan, { kind: 'model', file: f, fileName: f.name, size: f.size }); edRender();
}
function modelEditorHTML() {
const p = ED.plan;
return `<p class="ed-file"><i class="ti ti-box"></i><span dir="ltr">${escH(p.fileName)}</span> · ${(p.size / 1048576).toFixed(1)}MB <button class="lnk" id="peReset">החלפה</button></p>
<p class="tv-hint">המודל מוצג כפי שהאדריכל בנה אותו. אם הוא קטן או ענק מדי, כנראה שנשמר ביחידות שאינן מטרים.</p><div id="pe3d"></div>`;
}
function modelEditorMount() { mountPlan3d($('#pe3d'), ED.plan, { edit: true }); }
let PLAN_VIEW = null, P3 = null;
function loadPlan3() {
if (P3) return Promise.resolve(P3);
return Promise.all([import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/loaders/GLTFLoader.js')])
.then(([T, O, G]) => (P3 = { T, OrbitControls: O.OrbitControls, GLTFLoader: G.GLTFLoader }));
}
function planGeo(p) {          // קירות במטרים, ממורכזים סביב 0
const s = p.scale, xs = p.walls.flatMap(w => [w.a[0], w.b[0]]), ys = p.walls.flatMap(w => [w.a[1], w.b[1]]);
const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
const walls = p.walls.map(w => ({ a: [(w.a[0] - cx) * s, (w.a[1] - cy) * s], b: [(w.b[0] - cx) * s, (w.b[1] - cy) * s], ops: w.ops }));
return { walls, cx, cy, s, w: (Math.max(...xs) - Math.min(...xs)) * s, d: (Math.max(...ys) - Math.min(...ys)) * s };
}
class PlanViewer {
constructor(host, plan, o = {}) {
const { T, OrbitControls } = P3; this.T = T; this.host = host; this.plan = plan; this.o = o; this.alive = true; this.keys = new Set(); this.mode = 'doll'; this.colliders = [];
this.stage = $('.tv-stage', host); this.clock = new T.Clock();
this.renderer = new T.WebGLRenderer({ antialias: !lowEnd(), powerPreference: 'high-performance' });
this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd() ? 1.25 : 2));
this.renderer.shadowMap.enabled = !lowEnd(); this.renderer.shadowMap.type = T.PCFSoftShadowMap;
this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
this.stage.prepend(this.renderer.domElement);
this.scene = new T.Scene(); this.scene.background = new T.Color('#DCE7F0');
this.camera = new T.PerspectiveCamera(60, 1, .05, 400);
this.scene.add(new T.HemisphereLight('#F3F6FA', '#8A8178', 1.1), new T.AmbientLight('#FFFFFF', .45));
this.sun = new T.DirectionalLight('#FFF4E2', 2.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.scene.add(this.sun, this.sun.target);
this.controls = new OrbitControls(this.camera, this.renderer.domElement);
Object.assign(this.controls, { enableDamping: !reduce, dampingFactor: .08, maxPolarAngle: Math.PI * .47, minDistance: 2, maxDistance: 80 });
this.mats = { wall: new T.MeshStandardMaterial({ roughness: .92 }), floor: new T.MeshStandardMaterial({ roughness: .75 }), glass: new T.MeshStandardMaterial({ color: '#BFDDF2', transparent: true, opacity: .28, roughness: .1 }), frame: new T.MeshStandardMaterial({ color: '#F7F7F5', roughness: .6 }), ceil: new T.MeshStandardMaterial({ color: '#FAFAF8', roughness: 1, emissive: '#3A3A38' }) };
this.texCache = {};
this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
this.bindWalk();
this.renderer.setAnimationLoop(() => this.frame());
}
async build() {
const T = this.T, p = this.plan; this.group = new T.Group(); this.scene.add(this.group);
if (p.kind === 'model') {
const buf = await p.file.arrayBuffer(), g = await new Promise((res, rej) => new P3.GLTFLoader().parse(buf, '', res, rej));
const m = g.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
const b = new T.Box3().setFromObject(m), c = b.getCenter(new T.Vector3()); m.position.sub(new T.Vector3(c.x, b.min.y, c.z)); this.group.add(m);
const sz = b.getSize(new T.Vector3()); this.size = { w: sz.x, d: sz.z, h: sz.y };
} else {
const G = this.G = planGeo(p), H = p.height || PL_H; this.size = { w: G.w, d: G.d, h: H };
if (typeof roomsInit === 'function') roomsInit(this);   // חדרים לפני קירות: צבע הקיר בכל צד לפי החדר
for (const w of G.walls) this.wall(w, H);
const fg = new T.PlaneGeometry(G.w + PL_T, G.d + PL_T), fuv = fg.attributes.uv; for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * (G.w + PL_T) / 2, fuv.getY(i) * (G.d + PL_T) / 2);   // UV במטרים/2
const fl = new T.Mesh(fg, this.mats.floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; this.group.add(fl); this.floorMesh = fl;
this.ceil = new T.Mesh(new T.PlaneGeometry(G.w + PL_T, G.d + PL_T), this.mats.ceil); this.ceil.rotation.x = Math.PI / 2; this.ceil.position.y = H; this.ceil.visible = false; this.group.add(this.ceil);
const ground = new T.Mesh(new T.CircleGeometry(Math.max(G.w, G.d) * 3, 48), new T.MeshStandardMaterial({ color: '#C9C3B6', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.01; ground.receiveShadow = true; this.group.add(ground);
this.applyDesign(p.designs[p.cur || 0]);
}
this.setSun(p.sun == null ? 135 : p.sun); this.home();
}
wall(w, H) {
const T = this.T, dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz); if (L < .05) return;
const ux = dx / L, uz = dz / L, ang = -Math.atan2(dz, dx);
const box = (s, e, y0, y1, mat, th = PL_T) => {
if (e - s < .01 || y1 - y0 < .01) return; const mid = (s + e) / 2;
if (mat === this.mats.wall && this.R) { const [mp, mn] = roomWallMats(this, w.a[0] + ux * mid, w.a[1] + uz * mid, -uz, ux); mat = [mat, mat, mat, mat, mp, mn]; }   // סדר הפאות ב-BoxGeometry: +x,-x,+y,-y,+z,-z
const m = new T.Mesh(new T.BoxGeometry(e - s, y1 - y0, th), mat); m.position.set(w.a[0] + ux * mid, (y0 + y1) / 2, w.a[1] + uz * mid); m.rotation.y = ang; m.castShadow = m.receiveShadow = true; this.group.add(m); };
const block = (s, e) => this.colliders.push([w.a[0] + ux * s, w.a[1] + uz * s, w.a[0] + ux * e, w.a[1] + uz * e]);
const ops = w.ops.map(o => ({ ...o, s: o.t * L - o.w / 2, e: o.t * L + o.w / 2 })).sort((a, b) => a.s - b.s);
let c = -PL_T / 2;
for (const o of ops) {
box(c, o.s, 0, H, this.mats.wall); block(c, o.s);
if (o.type === 'door') { box(o.s, o.e, PL_HEAD, H, this.mats.wall); }
else { box(o.s, o.e, 0, PL_SILL, this.mats.wall); box(o.s, o.e, PL_HEAD, H, this.mats.wall); box(o.s, o.e, PL_SILL, PL_HEAD, this.mats.glass, .03); box(o.s, o.e, PL_SILL - .03, PL_SILL, this.mats.frame, PL_T + .04); block(o.s, o.e); }
c = o.e;
}
box(c, L + PL_T / 2, 0, H, this.mats.wall); block(c, L + PL_T / 2);
}
tex(id) {
if (this.texCache[id]) return this.texCache[id];
const t = new this.T.CanvasTexture(floorCanvas(id)); t.colorSpace = this.T.SRGBColorSpace; t.wrapS = t.wrapT = this.T.RepeatWrapping; t.anisotropy = 4;
return this.texCache[id] = t;
}
applyDesign(d) {
if (!d || this.plan.kind === 'model') return;
this.mats.floor.map = this.tex(d.floor); this.mats.floor.needsUpdate = true;   // ה-UV כבר במטרים, אין צורך ב-repeat
this.mats.wall.color.set(WALLS[d.wall][1]);
if (typeof roomsApply === 'function') roomsApply(this, d);
if (typeof furnBuild === 'function') furnBuild(this, d);
}
blockers() { return this.fColliders && this.fColliders.length ? this.colliders.concat(this.fColliders) : this.colliders; }
setSun(a) {
const T = this.T, r = Math.max(this.size.w, this.size.d, 6) * 1.6, el = 50 * deg; this.sunA = a;
this.sun.position.set(Math.cos(a * deg) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(a * deg) * Math.cos(el) * r); this.sun.target.position.set(0, 0, 0);
const c = this.sun.shadow.camera, e = Math.max(this.size.w, this.size.d) * .8 + 2; Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: .5, far: r * 3 }); c.updateProjectionMatrix();
}
home() {
const s = Math.max(this.size.w, this.size.d, 4);
if (this.mode === 'doll') { this.controls.target.set(0, 0, 0); this.camera.position.set(s * .55, s * .95, s * .75); this.controls.update(); }
else { const s0 = this.startSpot(); this.camera.position.set(s0.x, PL_EYE, s0.z); this.yaw = s0.yaw; this.pitch = -.12; this.collide(); }
}
clearance(x, z) { let m = 1e9; for (const [x1, z1, x2, z2] of this.blockers()) { const dx = x2 - x1, dz = z2 - z1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - x1 - t * dx, z - z1 - t * dz)); } return m; }
startSpot() {        // נקודת פתיחה להליכה: המקום הכי פתוח בדירה, מול הכיוון עם המבט הארוך ביותר
if (this.start) return this.start;
const W = this.size.w / 2, D = this.size.d / 2; let best = { x: 0, z: 0, c: -1 };
if (!this.colliders.length) return this.start = { x: 0, z: Math.max(W, D) * .8 + 1, yaw: 0 };
for (let x = -W + .3; x < W; x += .25) for (let z = -D + .3; z < D; z += .25) { const c = this.clearance(x, z); if (c > best.c) best = { x, z, c }; }
let yaw = 0, far = 0;
for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; let d = 0; const inside = q => Math.abs(best.x - Math.sin(a) * q) < W && Math.abs(best.z - Math.cos(a) * q) < D; while (d < 30 && inside(d) && this.clearance(best.x - Math.sin(a) * d, best.z - Math.cos(a) * d) > .3) d += .2; if (d > far) { far = d; yaw = a; } }
return this.start = { x: best.x, z: best.z, yaw };
}
setMode(m) {
this.mode = m; this.controls.enabled = m === 'doll';
if (this.ceil) this.ceil.visible = m === 'walk';
this.camera.rotation.order = 'YXZ'; this.home();
$$('[data-pv-mode]', this.host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvMode === m));
$('.pv-pad', this.host).hidden = m !== 'walk';
}
bindWalk() {
const st = this.stage; let d = null;
st.addEventListener('pointerdown', e => { if (this.mode !== 'walk' || e.target.closest('button')) return; d = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch }; st.setPointerCapture(e.pointerId); });
st.addEventListener('pointermove', e => { if (!d) return; this.yaw = d.yaw + (e.clientX - d.x) * .004; this.pitch = clamp(d.pitch + (e.clientY - d.y) * .004, -1.2, 1.2); });
const up = () => { d = null; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
st.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); if (this.mode !== 'walk') this.setMode('walk'); this.keys.add(k); } });
st.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
st.addEventListener('blur', () => this.keys.clear());
$$('.pv-pad [data-k]', this.host).forEach(b => {   // כפתורי הליכה בטלפון (לחיצה ממושכת)
const k = b.dataset.k, on = e => { e.preventDefault(); this.keys.add(k); }, off = () => this.keys.delete(k);
b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
});
}
collide() {          // התנגשות: עיגול ברדיוס 25 ס״מ מול קטעי קיר (דלתות פתוחות למעבר)
const p = this.camera.position, r = .25;
const segs = this.blockers();
for (let it = 0; it < 3; it++) for (const [x1, z1, x2, z2] of segs) {
const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1, t = clamp(((p.x - x1) * dx + (p.z - z1) * dz) / L2, 0, 1), cx = x1 + t * dx, cz = z1 + t * dz, ox = p.x - cx, oz = p.z - cz, dd = Math.hypot(ox, oz), lim = r + PL_T / 2;
if (dd < lim && dd > 1e-6) { p.x = cx + ox / dd * lim; p.z = cz + oz / dd * lim; }
}
}
frame() {
if (!this.alive) return;
if (!this.host.isConnected) { this.dispose(); return; }
const dt = Math.min(.05, this.clock.getDelta());
if (this.mode === 'walk') {
const K = this.keys, sp = 1.5 * dt, turn = 1.6 * dt;
if (K.has('arrowleft') || K.has('turnL')) this.yaw += turn; if (K.has('arrowright') || K.has('turnR')) this.yaw -= turn;
let f = 0, s = 0; if (K.has('w') || K.has('arrowup') || K.has('fwd')) f++; if (K.has('s') || K.has('arrowdown') || K.has('back')) f--; if (K.has('a')) s--; if (K.has('d')) s++;
if (f || s) { const p = this.camera.position; p.x += (-Math.sin(this.yaw) * f + Math.cos(this.yaw) * s) * sp; p.z += (-Math.cos(this.yaw) * f - Math.sin(this.yaw) * s) * sp; this.collide(); }
this.camera.position.y = PL_EYE; this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
} else this.controls.update();
this.renderer.render(this.scene, this.camera);
}
resize() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
dispose() {
if (!this.alive) return; this.alive = false; this.ro.disconnect(); this.renderer.setAnimationLoop(null); this.controls.dispose();
if (typeof roomsDispose === 'function') roomsDispose(this);
this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); Object.values(this.mats).concat(Object.values(this.fMats || {})).forEach(m => m.dispose()); Object.values(this.texCache).forEach(t => t.dispose());
this.renderer.dispose(); if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
if (PLAN_VIEW === this) PLAN_VIEW = null;
}
}
function plan3dShell(p, o) {
const d = p.designs ? p.designs[p.cur || 0] : null, isModel = p.kind === 'model';
return `<div class="tv" dir="${DIR}"><div class="tv-stage pv-stage" tabindex="0" aria-label="מודל תלת־ממדי. במבט מלמעלה גוררים לסיבוב; בהליכה גוררים כדי להסתכל, חצים או הכפתורים כדי ללכת">
<div class="tv-load" role="status"><span class="tv-spin"></span>בונה מודל…</div>
<div class="tv-top"><span class="tv-badge">הדמיה — לא צילום</span>${p.status === 'pending' ? '<span class="tv-badge warn">טיוטה — ממתין לאישור</span>' : ''}</div>
<div class="tv-ctrl"><button class="tv-fs" type="button" aria-label="מסך מלא"><i class="ti ti-maximize"></i></button><button class="pv-home" type="button" aria-label="חזרה לנקודת ההתחלה"><i class="ti ti-focus-centered"></i></button></div>
<div class="pv-modes"><button type="button" data-pv-mode="doll" aria-pressed="true"><i class="ti ti-home-2"></i>מבט מלמעלה</button><button type="button" data-pv-mode="walk" aria-pressed="false"><i class="ti ti-walk"></i>הליכה</button></div>
<div class="pv-pad" hidden><button type="button" data-k="fwd" aria-label="קדימה"><i class="ti ti-arrow-up"></i></button><button type="button" data-k="turnR" aria-label="פנייה ימינה"><i class="ti ti-rotate-clockwise"></i></button><button type="button" data-k="back" aria-label="אחורה"><i class="ti ti-arrow-down"></i></button><button type="button" data-k="turnL" aria-label="פנייה שמאלה"><i class="ti ti-rotate"></i></button></div>${!isModel && o.edit && typeof FURN_STAGE !== 'undefined' ? FURN_STAGE : ''}</div>
<div class="pv-panel"><div class="pv-rooms-host"></div>
${!isModel && p.designs ? `<div class="pv-row"><b>גרסת עיצוב</b><div class="pv-chips" id="pvDesigns">${p.designs.map((x, i) => `<button type="button" data-pv-design="${i}" aria-pressed="${i === (p.cur || 0)}">${escH(x.name)}</button>`).join('')}${o.edit && p.designs.length < 5 ? '<button type="button" class="pv-add" data-pv-add><i class="ti ti-plus"></i>גרסה</button>' : ''}</div></div>
<div class="pv-row"><b>ריצוף</b><div class="pv-chips">${Object.entries(FLOORS).map(([k, f]) => `<button type="button" data-pv-floor="${k}" aria-pressed="${d && d.floor === k}"><i class="pv-sw" style="background:${f.c[0]}"></i>${f.n}</button>`).join('')}</div></div>
<div class="pv-row"><b>קירות</b><div class="pv-chips">${Object.entries(WALLS).map(([k, [n, c]]) => `<button type="button" data-pv-wall="${k}" aria-pressed="${d && d.wall === k}"><i class="pv-sw" style="background:${c}"></i>${n}</button>`).join('')}</div></div>` : ''}
${typeof furnPanelHTML === 'function' ? furnPanelHTML(p, o) : ''}
<div class="pv-row"><b>כיוון השמש</b><input type="range" id="pvSun" min="0" max="359" step="1" value="${p.sun == null ? 135 : p.sun}" aria-label="כיוון השמש"></div>
${!o.edit && !isModel ? '<p class="tv-hint">אפשר לנסות ריצוף וצבעי קירות אחרים. השינויים לא נשמרים.</p>' : ''}</div></div>`;
}
async function mountPlan3d(host, plan, o = {}) {
if (!host) return;
if (PLAN_VIEW) PLAN_VIEW.dispose();
host.innerHTML = plan3dShell(plan, o);
try { await loadPlan3(); } catch (e) { $('.tv-load', host).textContent = 'הצופה לא נטען. בדקו חיבור לאינטרנט ונסו שוב.'; return; }
if (!host.isConnected) return;
let v; try { v = new PlanViewer(host, plan, o); await v.build(); } catch (e) { console.warn('מודל תלת־ממדי', e); $('.tv-load', host).textContent = plan.kind === 'model' ? 'לא הצלחנו לפתוח את המודל. ודאו שזה קובץ GLB תקין.' : 'הדפדפן הזה לא תומך בתצוגה תלת־ממדית.'; return; }
PLAN_VIEW = v; $('.tv-load', host).hidden = true;
const design = () => plan.designs[plan.cur || 0];
const press = (sel, val) => $$(`[${sel}]`, host).forEach(b => b.setAttribute('aria-pressed', b.getAttribute(sel) === String(val)));
if (typeof furnBind === 'function') furnBind(v, host, plan, o);
if (typeof roomsBind === 'function' && plan.kind !== 'model') roomsBind(v, host, plan);
host.onclick = e => {
if (typeof furnClick === 'function' && furnClick(e, v, plan, host)) return;
if (typeof roomClick === 'function' && roomClick(e, v, plan, host)) return;
const m = e.target.closest('[data-pv-mode]'); if (m) { if (m.dataset.pvMode === 'walk') { v.fPlace = null; if (typeof furnArm === 'function') { furnArm(host, null); furnSelect(v, null); } } v.setMode(m.dataset.pvMode); return; }
if (e.target.closest('.pv-home')) { v.home(); return; }
if (e.target.closest('.tv-fs')) { const el = $('.tv', host); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); return; }
const ds = e.target.closest('[data-pv-design]'); if (ds) { if (+ds.dataset.pvDesign !== (plan.cur || 0)) { plan.cur = +ds.dataset.pvDesign; mountPlan3d(host, plan, o); } return; }
if (e.target.closest('[data-pv-add]')) { plan.designs.push({ ...JSON.parse(JSON.stringify(design())), name: 'עיצוב ' + (plan.designs.length + 1) }); plan.cur = plan.designs.length - 1; mountPlan3d(host, plan, o); return; }
const fl = e.target.closest('[data-pv-floor]'); if (fl) { design().floor = fl.dataset.pvFloor; v.applyDesign(design()); press('data-pv-floor', design().floor); return; }
const wl = e.target.closest('[data-pv-wall]'); if (wl) { design().wall = wl.dataset.pvWall; v.applyDesign(design()); press('data-pv-wall', design().wall); }
};
$('#pvSun', host).addEventListener('input', e => { plan.sun = +e.target.value; v.setSun(plan.sun); });
}
function openPlanTour(l, tour) {
const view = JSON.parse(JSON.stringify({ ...tour, img: null, file: null }));   // עותק לגולש: שינויי עיצוב לא נשמרים
view.file = tour.file;
const html = `<h3 id="dlgTitle">${tour.kind === 'model' ? 'מודל תלת־ממדי' : 'הדמיה תלת־ממדית'} — ${escH(l.street)}</h3><div id="planHost"></div>
<p class="tv-note">הדמיה ממוחשבת לפי ${tour.kind === 'model' ? 'מודל של האדריכל' : 'תוכנית הדירה'}, ולא צילום. חומרים, ריהוט ואור עשויים להיות שונים במציאות.${tour.status === 'pending' ? ' הטיוטה נשמרה רק בדפדפן הזה ותוצג לגולשים רק אחרי אישור.' : ''}</p>
<div class="tv-actions"><button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה לנכס</button><button class="btn btn-line" data-tour-edit="${escH(l.id)}"><i class="ti ti-pencil"></i>עריכה</button></div>`;
openDlg('html', { wide: true, kind: 'tour', html, after: () => mountPlan3d($('#planHost'), view, {}) });
}
function initPlan() {
planEditorEvents($('#dlgBody'));
dlg.addEventListener('close', () => { if (PLAN_VIEW) PLAN_VIEW.dispose(); PE.img = null; });
}
const FABRICS = { sand: ['חול', '#CDBBA4'], grey: ['אפור', '#8E9196'], olive: ['זית', '#7E8463'], navy: ['כחול', '#3E4F6B'], rose: ['ורוד עתיק', '#B48A8C'] };
const FURN = {
sofa:     { n: 'ספה', ic: 'ti-sofa', w: 2.1, d: .92 },
armchair: { n: 'כורסה', ic: 'ti-armchair', w: .85, d: .85 },
coffee:   { n: 'שולחן סלון', ic: 'ti-table', w: 1.1, d: .6, low: 1 },
tv:       { n: 'מזנון וטלוויזיה', ic: 'ti-device-tv', w: 1.8, d: .42 },
dining:   { n: 'פינת אוכל', ic: 'ti-tools-kitchen-2', w: 1.6, d: 1.6 },
kitchen:  { n: 'מטבח', ic: 'ti-chef-hat', w: 2.6, d: .62 },
fridge:   { n: 'מקרר', ic: 'ti-fridge', w: .75, d: .72 },
bed2:     { n: 'מיטה זוגית', ic: 'ti-bed', w: 1.7, d: 2.1 },
bed1:     { n: 'מיטת יחיד', ic: 'ti-bed-flat', w: 1, d: 2.05 },
wardrobe: { n: 'ארון', ic: 'ti-door', w: 1.8, d: .62 },
desk:     { n: 'שולחן עבודה', ic: 'ti-device-desktop', w: 1.3, d: 1.1 },
bath:     { n: 'אמבטיה', ic: 'ti-bath', w: 1.7, d: .75 },
vanity:   { n: 'כיור', ic: 'ti-droplet', w: .9, d: .5 },
plant:    { n: 'עציץ', ic: 'ti-plant-2', w: .5, d: .5 },
rug:      { n: 'שטיח', ic: 'ti-square', w: 2, d: 1.4, low: 1 }
};
const SAMPLE_FURN = [
{ t: 'rug', x: 300, y: 625, r: 0 }, { t: 'sofa', x: 300, y: 746, r: 180 }, { t: 'coffee', x: 300, y: 625, r: 0 }, { t: 'tv', x: 280, y: 479, r: 0 },
{ t: 'dining', x: 505, y: 600, r: 0 }, { t: 'kitchen', x: 139, y: 640, r: 270 }, { t: 'plant', x: 562, y: 490, r: 0 },
{ t: 'bed2', x: 350, y: 213, r: 0 }, { t: 'wardrobe', x: 139, y: 300, r: 270 },
{ t: 'bed1', x: 1000, y: 211, r: 0 }, { t: 'desk', x: 850, y: 387, r: 180 },
{ t: 'bath', x: 1055, y: 560, r: 90 }, { t: 'vanity', x: 850, y: 482, r: 0 }
];
function furnMats(v) {
if (v.fMats) return v.fMats;
const T = v.T, M = (c, r = .8, extra = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...extra });
return v.fMats = { fabric: M('#CDBBA4', .95), wood: M('#B08A64', .7), woodD: M('#6E5340', .7), white: M('#F4F3F0', .55), counter: M('#E8E4DE', .35), metal: M('#B9BCC0', .3, { metalness: .6 }), black: M('#1E1F22', .4), screen: M('#0E1116', .15), green: M('#5F7F4B', .9), pot: M('#C9A58A', .9), mattress: M('#F6F4EF', .95), pillow: M('#FFFFFF', .95), rug: M('#D9CFC2', 1), water: M('#D6E6EE', .15) };
}
function furnObject(v, type) {   // בונה רהיט מקופסאות וגלילים; מרכז על הרצפה
const T = v.T, m = furnMats(v), g = new T.Group(), F = FURN[type];
const box = (w, h, d, x, y, z, mat) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const cyl = (r, h, x, y, z, mat, seg = 20, r2) => { const o = new T.Mesh(new T.CylinderGeometry(r, r2 == null ? r : r2, h, seg), mat); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const legs = (w, d, h, mat, r = .025, inset = .06) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(r, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), mat, 10); };
const W = F.w, D = F.d;
switch (type) {
case 'sofa': box(W, .22, D, 0, .1, 0, m.fabric); box(W - .3, .16, D - .25, 0, .32, .1, m.fabric); box(W, .48, .22, 0, .32, -D / 2 + .11, m.fabric); box(.18, .3, D, -W / 2 + .09, .32, 0, m.fabric); box(.18, .3, D, W / 2 - .09, .32, 0, m.fabric); legs(W, D, .1, m.woodD, .02); break;
case 'armchair': box(W, .2, D, 0, .12, 0, m.fabric); box(W - .3, .14, D - .25, 0, .32, .08, m.fabric); box(W, .5, .18, 0, .32, -D / 2 + .09, m.fabric); box(.15, .28, D, -W / 2 + .075, .32, 0, m.fabric); box(.15, .28, D, W / 2 - .075, .32, 0, m.fabric); legs(W, D, .12, m.woodD, .02); break;
case 'coffee': box(W, .04, D, 0, .36, 0, m.wood); legs(W, D, .36, m.woodD, .02); break;
case 'tv': box(W, .45, D, 0, .05, 0, m.white); box(W - .02, .02, D - .02, 0, .5, 0, m.wood); box(1.25, .72, .04, 0, .62, -.05, m.black); box(1.2, .67, .01, 0, .645, -.025, m.screen); legs(W, D, .05, m.metal, .015); break;
case 'dining': {
box(1.6, .04, .9, 0, .72, 0, m.wood); legs(1.6, .9, .72, m.woodD, .03, .1);
for (const [x, z, r] of [[-.4, .62, Math.PI], [.4, .62, Math.PI], [-.4, -.62, 0], [.4, -.62, 0]]) { const c = new T.Group(); const s = (w, h, d, y, zz, mat) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat); o.position.set(0, y + h / 2, zz); o.castShadow = true; c.add(o); }; s(.44, .05, .44, .44, 0, m.fabric); s(.44, .42, .04, .49, -.2, m.wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) s(.03, .44, .03, 0, sz * .19, m.woodD), c.children[c.children.length - 1].position.x = sx * .19; c.position.set(x, 0, z); c.rotation.y = r; g.add(c); }
break;
}
case 'kitchen': box(W, .86, D, 0, 0, 0, m.white); box(W + .02, .04, D + .02, 0, .86, 0, m.counter); box(.5, .02, .38, .55, .9, .02, m.metal); cyl(.015, .3, .55, .9, -.2, m.metal, 8); box(.6, .02, .5, -.7, .9, 0, m.black); box(W, .7, .35, 0, 1.45, -D / 2 + .175, m.white); for (let i = -1; i <= 1; i++) box(.02, .7, .01, i * W / 3, 1.45, -D / 2 + .355, m.counter); break;
case 'fridge': box(W, 1.85, D, 0, 0, 0, m.metal); box(.02, .5, .03, -W / 2 + .1, 1.1, D / 2 + .015, m.black); box(W - .02, .01, .01, 0, 1.25, D / 2 + .005, m.black); break;
case 'bed2': case 'bed1': box(W, .3, D, 0, 0, 0, m.wood); box(W - .06, .22, D - .1, 0, .3, .03, m.mattress); box(W, .7, .08, 0, .3, -D / 2 + .04, m.woodD); { const n = type === 'bed2' ? 2 : 1; for (let i = 0; i < n; i++) box(n === 2 ? .62 : .6, .12, .38, n === 2 ? (i ? .4 : -.4) : 0, .52, -D / 2 + .32, m.pillow); } box(W - .04, .06, D * .55, 0, .52, D * .2, m.fabric); break;
case 'wardrobe': box(W, 2.2, D, 0, 0, 0, m.white); box(.01, 2.1, .01, 0, .05, D / 2 + .005, m.counter); for (const sx of [-1, 1]) box(.02, .4, .03, sx * .08, 1, D / 2 + .015, m.metal); break;
case 'desk': box(1.3, .04, .65, 0, .72, -.22, m.wood); legs(1.3, .65, .72, m.metal, .02); g.children.slice(-4).forEach(o => { o.position.z -= .22; }); box(.46, .06, .46, 0, .45, .28, m.fabric); box(.46, .4, .05, 0, .52, .5, m.fabric); cyl(.03, .45, 0, 0, .28, m.metal, 10); break;
case 'bath': box(W, .55, D, 0, 0, 0, m.white); box(W - .14, .02, D - .14, 0, .5, 0, m.water); cyl(.02, .25, W / 2 - .12, .55, 0, m.metal, 8); break;
case 'vanity': box(W, .8, D, 0, 0, 0, m.wood); box(W, .04, D, 0, .8, 0, m.white); box(.4, .02, .3, 0, .845, .02, m.water); box(.6, .7, .02, 0, 1.15, -D / 2 + .01, m.metal); break;
case 'plant': cyl(.18, .34, 0, 0, 0, m.pot, 18, .14); { const s = new T.Mesh(new T.IcosahedronGeometry(.3, 1), m.green); s.position.y = .72; s.scale.set(1, 1.25, 1); s.castShadow = true; g.add(s); } break;
case 'rug': { const o = new T.Mesh(new T.BoxGeometry(W, .012, D), m.rug); o.position.y = .006; o.receiveShadow = true; g.add(o); } break;
}
g.userData.type = type; return g;
}
const furnPos = (v, f) => [(f.x - v.G.cx) * v.G.s, (f.y - v.G.cy) * v.G.s];
function furnBuild(v, d) {
if (!v.G || !d) return;
const T = v.T; furnMats(v).fabric.color.set((FABRICS[d.fabric] || FABRICS.sand)[1]);
if (v.fGroup) { v.group.remove(v.fGroup); v.fGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
v.fGroup = new T.Group(); v.fGroup.visible = v.fShow !== false; v.group.add(v.fGroup);
(d.furniture || []).forEach((f, i) => { if (!FURN[f.t]) return; const o = furnObject(v, f.t), [x, z] = furnPos(v, f); o.position.set(x, 0, z); o.rotation.y = -(f.r || 0) * deg; o.userData.i = i; v.fGroup.add(o); });
furnColliders(v, d); furnSelect(v, null);
}
function furnColliders(v, d) {   // קטעי התנגשות סביב רהיטים גבוהים
v.fColliders = []; if (v.fShow === false) return;
for (const f of d.furniture || []) {
const F = FURN[f.t]; if (!F || F.low) continue;
const [x, z] = furnPos(v, f), a = -(f.r || 0) * deg, c = Math.cos(a), s = Math.sin(a), hw = F.w / 2, hd = F.d / 2;
const P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([px, pz]) => [x + px * c + pz * s, z - px * s + pz * c]);
for (let k = 0; k < 4; k++) v.fColliders.push([P[k][0], P[k][1], P[(k + 1) % 4][0], P[(k + 1) % 4][1]]);
}
v.start = null;
}
function furnSelect(v, i) {
v.fSel = i; if (v.fHelper) { v.scene.remove(v.fHelper); v.fHelper.dispose(); v.fHelper = null; }
const o = i == null ? null : v.fGroup && v.fGroup.children.find(c => c.userData.i === i);
if (o) { v.fHelper = new v.T.BoxHelper(o, cssVar('--brand')); v.scene.add(v.fHelper); }
const bar = $('.pv-sel', v.host); if (bar) bar.hidden = !o;
}
function furnPick(v, e) {       // מה נמצא מתחת לעכבר: רהיט ונקודה על הרצפה
const T = v.T, r = v.renderer.domElement.getBoundingClientRect(), ndc = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
const rc = v.fRay || (v.fRay = new T.Raycaster()); rc.setFromCamera(ndc, v.camera);
let item = null;
if (v.fGroup && v.fGroup.visible) { const hit = rc.intersectObjects(v.fGroup.children, true)[0]; if (hit) { let o = hit.object; while (o.parent && o.parent !== v.fGroup) o = o.parent; item = o.userData.i; } }
const pt = rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3());
return { item, pt };
}
function furnBind(v, host, plan, o) {
if (!o.edit || plan.kind === 'model') return;
const st = v.stage, design = () => plan.designs[plan.cur || 0];
const toPx = pt => ({ x: pt.x / v.G.s + v.G.cx, y: pt.z / v.G.s + v.G.cy });
let drag = null;
st.addEventListener('pointerdown', e => {      // שלב capture: לפני OrbitControls
if (v.mode !== 'doll' || e.button > 0 || e.target.closest('button')) return;
const { item, pt } = furnPick(v, e), d = design();
if (v.fPlace && pt) {
d.furniture = d.furniture || []; const p = toPx(pt); d.furniture.push({ t: v.fPlace, x: p.x, y: p.y, r: 0 });
v.fPlace = null; furnArm(host, null); furnBuild(v, d); furnSelect(v, d.furniture.length - 1); e.stopPropagation(); return;
}
if (item != null) { furnSelect(v, item); drag = { i: item, id: e.pointerId }; v.controls.enabled = false; st.setPointerCapture(e.pointerId); e.stopPropagation(); }
else furnSelect(v, null);
}, true);
st.addEventListener('pointermove', e => {
if (!drag || e.pointerId !== drag.id) return;
const { pt } = furnPick(v, e); if (!pt) return; const f = design().furniture[drag.i], p = toPx(pt); f.x = p.x; f.y = p.y;
const ob = v.fGroup.children.find(c => c.userData.i === drag.i); if (ob) { ob.position.set(pt.x, 0, pt.z); if (v.fHelper) v.fHelper.update(); }
}, true);
const end = () => { if (!drag) return; drag = null; v.controls.enabled = v.mode === 'doll'; furnColliders(v, design()); };
st.addEventListener('pointerup', end, true); st.addEventListener('pointercancel', end, true);
st.addEventListener('keydown', e => {
if (v.fSel == null) return;
if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); furnAct(v, plan, 'del'); }
else if (e.key.toLowerCase() === 'r') furnAct(v, plan, 'rot');
});
}
function furnAct(v, plan, act) {
const d = plan.designs[plan.cur || 0], f = d.furniture && d.furniture[v.fSel]; if (!f) return;
if (act === 'del') { d.furniture.splice(v.fSel, 1); furnBuild(v, d); return; }
if (act === 'rot') { f.r = ((f.r || 0) + 90) % 360; const i = v.fSel; furnBuild(v, d); furnSelect(v, i); }
}
function furnArm(host, type) {
$$('[data-pv-furn]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvFurn === type));
const h = $('.pv-fhint', host); if (h) h.hidden = !type;
const st = $('.tv-stage', host); if (st) st.classList.toggle('placing', !!type);
}
function furnClick(e, v, plan, host) {
const d = plan.designs && plan.designs[plan.cur || 0]; if (!d) return false;
const fb = e.target.closest('[data-pv-furn]');
if (fb) { const t = fb.dataset.pvFurn; v.fPlace = v.fPlace === t ? null : t; furnArm(host, v.fPlace); if (v.fPlace && v.mode !== 'doll') v.setMode('doll'); furnSelect(v, null); return true; }
const fa = e.target.closest('[data-pv-fact]'); if (fa) { furnAct(v, plan, fa.dataset.pvFact); return true; }
const fc = e.target.closest('[data-pv-fabric]'); if (fc) { d.fabric = fc.dataset.pvFabric; furnMats(v).fabric.color.set(FABRICS[d.fabric][1]); $$('[data-pv-fabric]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvFabric === d.fabric)); return true; }
const fs = e.target.closest('[data-pv-fshow]'); if (fs) { v.fShow = v.fShow === false; if (v.fGroup) v.fGroup.visible = v.fShow; furnColliders(v, d); if (!v.fShow) furnSelect(v, null); fs.setAttribute('aria-pressed', v.fShow); fs.lastChild.textContent = v.fShow ? 'רהיטים מוצגים' : 'רהיטים מוסתרים'; return true; }
return false;
}
function furnPanelHTML(p, o) {
if (p.kind === 'model' || !p.designs) return '';
const d = p.designs[p.cur || 0], has = (d.furniture || []).length;
return `${o.edit ? `<div class="pv-row"><b>רהיטים</b><div class="pv-chips">${Object.entries(FURN).map(([k, f]) => `<button type="button" data-pv-furn="${k}" aria-pressed="false"><i class="ti ${f.ic}"></i>${f.n}</button>`).join('')}</div></div>` : ''}
${o.edit || has ? `<div class="pv-row"><b>ריפוד</b><div class="pv-chips">${Object.entries(FABRICS).map(([k, [n, c]]) => `<button type="button" data-pv-fabric="${k}" aria-pressed="${(d.fabric || 'sand') === k}"><i class="pv-sw" style="background:${c}"></i>${n}</button>`).join('')}${has ? '<button type="button" data-pv-fshow aria-pressed="true"><i class="ti ti-eye"></i><span>רהיטים מוצגים</span></button>' : ''}</div></div>` : ''}`;
}
const FURN_STAGE = `<p class="pv-fhint" hidden>לחצו על הרצפה כדי להציב את הרהיט</p>
<div class="pv-sel" hidden><button type="button" data-pv-fact="rot"><i class="ti ti-rotate-clockwise"></i>סיבוב</button><button type="button" data-pv-fact="del"><i class="ti ti-trash"></i>מחיקה</button></div>`;
const ROOM_CELL = .1, ROOM_MIN_AREA = .8;
function detectRooms(G) {
const c = ROOM_CELL, x0 = -G.w / 2 - .6, z0 = -G.d / 2 - .6, nx = Math.ceil((G.w + 1.2) / c), nz = Math.ceil((G.d + 1.2) / c);
const grid = new Int32Array(nx * nz), at = (x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); return i >= 0 && j >= 0 && i < nx && j < nz ? j * nx + i : -1; };
for (const w of G.walls) {        // סימון קירות (עם הארכה בפינות כדי שלא יישארו חורים)
const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz); if (L < .05) continue;
const ux = dx / L, uz = dz / L, nxv = -uz, nzv = ux;
for (let t = -PL_T / 2 - .05; t <= L + PL_T / 2 + .05; t += .03) for (let o = -PL_T / 2 - .03; o <= PL_T / 2 + .03; o += .03) { const k = at(w.a[0] + ux * t + nxv * o, w.a[1] + uz * t + nzv * o); if (k >= 0) grid[k] = -1; }
}
const stack = [];                  // הצפה מבחוץ: כל מה שמחובר לשוליים הוא חוץ
for (let i = 0; i < nx; i++) stack.push(i, (nz - 1) * nx + i); for (let j = 0; j < nz; j++) stack.push(j * nx, j * nx + nx - 1);
while (stack.length) { const k = stack.pop(); if (grid[k] !== 0) continue; grid[k] = -2; const i = k % nx, j = (k - i) / nx; if (i > 0) stack.push(k - 1); if (i < nx - 1) stack.push(k + 1); if (j > 0) stack.push(k - nx); if (j < nz - 1) stack.push(k + nx); }
const rooms = []; let id = 0;
for (let k = 0; k < grid.length; k++) {
if (grid[k] !== 0) continue; id++; const cells = []; stack.push(k);
while (stack.length) { const q = stack.pop(); if (grid[q] !== 0) continue; grid[q] = id; cells.push(q); const i = q % nx, j = (q - i) / nx; if (i > 0) stack.push(q - 1); if (i < nx - 1) stack.push(q + 1); if (j > 0) stack.push(q - nx); if (j < nz - 1) stack.push(q + nx); }
const area = cells.length * c * c;
if (area < ROOM_MIN_AREA) { cells.forEach(q => { grid[q] = -3; }); continue; }
let sx = 0, sz = 0; cells.forEach(q => { sx += q % nx; sz += Math.floor(q / nx); }); sx /= cells.length; sz /= cells.length;
let rep = cells[0], best = 1e9; cells.forEach(q => { const d = (q % nx - sx) ** 2 + (Math.floor(q / nx) - sz) ** 2; if (d < best) { best = d; rep = q; } });   // תא מייצג קרוב למרכז
rooms.push({ gid: id, cells, area, rep: [x0 + (rep % nx + .5) * c, z0 + (Math.floor(rep / nx) + .5) * c] });
}
rooms.sort((a, b) => b.area - a.area).forEach((r, i) => { r.n = i + 1; });
return { x0, z0, nx, nz, grid, rooms, at };
}
function roomAtM(v, x, z) { const R = v.R; if (!R) return null; const k = R.at(x, z); if (k < 0) return null; const g = R.grid[k]; return g > 0 ? R.rooms.find(r => r.gid === g) || null : null; }
function roomFloorGeo(T, R, room) {     // רצפת חדר מרצועות של תאים; UV במטרים/2 (אריח מרקם = 2 מ׳)
const pos = [], uv = [], idx = [], c = ROOM_CELL, set = new Set(room.cells);
for (let j = 0; j < R.nz; j++) {
let i = 0;
while (i < R.nx) {
if (!set.has(j * R.nx + i)) { i++; continue; }
let e = i; while (e + 1 < R.nx && set.has(j * R.nx + e + 1)) e++;
const xa = R.x0 + i * c - .08, xb = R.x0 + (e + 1) * c + .08, za = R.z0 + j * c - .08, zb = R.z0 + (j + 1) * c + .08, b = pos.length / 3;   // חפיפה קלה מתחת לקירות
pos.push(xa, 0, za, xb, 0, za, xb, 0, zb, xa, 0, zb); uv.push(xa / 2, -za / 2, xb / 2, -za / 2, xb / 2, -zb / 2, xa / 2, -zb / 2);
idx.push(b, b + 2, b + 1, b, b + 3, b + 2); i = e + 1;
}
}
const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function roomsInit(v) {                 // נקרא ב-build לפני בניית הקירות
const T = v.T; v.R = detectRooms(v.G); v.roomSel = null;
v.R.rooms.forEach(r => {
r.floorMat = new T.MeshStandardMaterial({ roughness: .75 }); r.wallMat = new T.MeshStandardMaterial({ roughness: .92 });
r.mesh = new T.Mesh(roomFloorGeo(T, v.R, r), r.floorMat); r.mesh.position.y = .002; r.mesh.receiveShadow = true; r.mesh.userData.room = r; v.group.add(r.mesh);
});
}
function roomWallMats(v, cx, cz, nx, nz) {   // [צד +z, צד -z] לפי החדר שבכל צד של קטע הקיר
const side = s => { for (const off of [.3, .45, .65]) { const r = roomAtM(v, cx + nx * off * s, cz + nz * off * s); if (r) return r.wallMat; } return v.mats.wall; };
return [side(1), side(-1)];
}
const roomPx = (v, r) => ({ x: Math.round(r.rep[0] / v.G.s + v.G.cx), y: Math.round(r.rep[1] / v.G.s + v.G.cy) });
function roomStyleOf(v, d, r) {        // הבחירה שנשמרה לחדר (לפי נקודה שבתוכו), אחרת ברירת המחדל של הדירה
for (const st of d.roomStyles || []) { const hit = roomAtM(v, (st.x - v.G.cx) * v.G.s, (st.y - v.G.cy) * v.G.s); if (hit === r) return st; }
return null;
}
function roomsApply(v, d) {
if (!v.R) return;
v.R.rooms.forEach(r => {
const st = roomStyleOf(v, d, r), fl = (st && st.floor) || d.floor, wl = (st && st.wall) || d.wall;
r.floorMat.map = v.tex(fl); r.floorMat.needsUpdate = true; r.wallMat.color.set(WALLS[wl][1]);
r.floorMat.emissive.set(v.roomSel === r ? cssVar('--brand') : '#000000'); r.floorMat.emissiveIntensity = v.roomSel === r ? .18 : 0;
});
}
function roomsDispose(v) { if (v.R) v.R.rooms.forEach(r => { r.floorMat.dispose(); r.wallMat.dispose(); }); }
function roomsRowHTML(v, plan) {
if (!v.R || v.R.rooms.length < 2) return '';
const d = plan.designs[plan.cur || 0];
return `<div class="pv-row"><b>עיצוב לחדר</b><div class="pv-chips"><button type="button" data-pv-room="all" aria-pressed="${v.roomSel == null}"><i class="ti ti-home"></i>כל הדירה</button>${v.R.rooms.map(r => `<button type="button" data-pv-room="${r.n}" aria-pressed="${v.roomSel === r}">חדר ${r.n}${roomStyleOf(v, d, r) ? ' <i class="ti ti-palette" aria-label="עוצב בנפרד"></i>' : ''}</button>`).join('')}</div></div>
${v.roomSel ? `<p class="tv-hint pv-roomhint">בחירת ריצוף וצבע קירות תחול רק על חדר ${v.roomSel.n}. ${roomStyleOf(v, d, v.roomSel) ? '<button type="button" class="lnk" data-pv-room-reset>החזרת החדר לעיצוב של כל הדירה</button>' : ''}</p>` : ''}`;
}
function roomsRefresh(v, plan, host) {
const box = $('.pv-rooms-host', host); if (box) box.innerHTML = roomsRowHTML(v, plan);
const d = plan.designs[plan.cur || 0], st = v.roomSel && roomStyleOf(v, d, v.roomSel), fl = (st && st.floor) || d.floor, wl = (st && st.wall) || d.wall;
$$('[data-pv-floor]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvFloor === fl));
$$('[data-pv-wall]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvWall === wl));
roomsApply(v, d);
}
function roomSelect(v, plan, host, r) { v.roomSel = r || null; roomsRefresh(v, plan, host); }
function roomsBind(v, host, plan) {
if (!v.R) return;
roomsRefresh(v, plan, host);
const st = v.stage; let down = null;
st.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
st.addEventListener('pointerup', e => {     // לחיצה (בלי גרירה) על רצפת חדר בוחרת אותו
if (!down || v.mode !== 'doll' || v.fPlace || e.target.closest('button')) return;
if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) return;
const T = v.T, rc = v.renderer.domElement.getBoundingClientRect(), ray = new T.Raycaster();
ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), v.camera);
if (v.fGroup && v.fGroup.visible && ray.intersectObjects(v.fGroup.children, true).length) return;   // לחיצה על רהיט — לא בוחרים חדר
const hit = ray.intersectObjects(v.R.rooms.map(r => r.mesh), false)[0];
roomSelect(v, plan, host, hit ? hit.object.userData.room : null);
});
}
function roomClick(e, v, plan, host) {
if (!v.R) return false;
const d = plan.designs[plan.cur || 0];
const rb = e.target.closest('[data-pv-room]'); if (rb) { roomSelect(v, plan, host, rb.dataset.pvRoom === 'all' ? null : v.R.rooms.find(r => String(r.n) === rb.dataset.pvRoom)); return true; }
if (e.target.closest('[data-pv-room-reset]')) { const cur = roomStyleOf(v, d, v.roomSel); d.roomStyles = (d.roomStyles || []).filter(s => s !== cur); roomsRefresh(v, plan, host); return true; }
if (!v.roomSel) return false;            // בלי חדר נבחר: הבחירה חלה על כל הדירה (הטיפול הרגיל)
const fl = e.target.closest('[data-pv-floor]'), wl = e.target.closest('[data-pv-wall]'); if (!fl && !wl) return false;
d.roomStyles = d.roomStyles || []; let st = roomStyleOf(v, d, v.roomSel);
if (!st) { st = { ...roomPx(v, v.roomSel) }; d.roomStyles.push(st); }
if (fl) st.floor = fl.dataset.pvFloor; if (wl) st.wall = wl.dataset.pvWall;
roomsRefresh(v, plan, host); return true;
}
const NP = window.NP_PAGE || {};
function initCityPage() {
if (!NP.city) return;
S.mode = 'buy'; S.q = NP.city; const q = $('#q'); if (q) q.value = NP.city;
const head = $('#listings .sec-head > div'); if (head) {
const others = (NP.cities || []).filter(c => c.name !== NP.city);
head.innerHTML = `<h1 class="city-h1">נכסים ב${escH(NP.city)}</h1><p class="lead" id="listLead">דירות למכירה ולהשכרה ב${escH(NP.city)}, עם ניתוח מחיר ואחוז התאמה לחיפוש שלך.${CONFIG.demoMode ? ' <span class="tag">נכסים לדוגמה</span>' : ''}</p>
${others.length ? `<nav class="city-links" aria-label="ערים נוספות"><span>ערים נוספות:</span>${others.map(c => `<a href="${escH(c.href)}">${escH(c.name)}</a>`).join('')}</nav>` : ''}`;
}
renderAll();
if (!location.hash) { history.replaceState(null, '', '#listings'); route('listings', false); }
}
function cityFooterLinks() {     // קישורים פנימיים לדפי הערים בתחתית האתר (טוב לגוגל ולגולשים)
const list = NP.cities || [], foot = $('.foot-bottom'); if (!list.length || !foot || $('.foot-cities')) return;
foot.insertAdjacentHTML('beforebegin', `<nav class="foot-cities" aria-label="נכסים לפי עיר"><b>נכסים לפי עיר:</b>${list.map(c => `<a href="${escH(c.href)}">${escH(c.name)}</a>`).join('')}</nav>`);
}
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function npVer() { const s = document.querySelector('script[src*="app.js?v="]'); return s ? (s.getAttribute('src').split('v=')[1] || '').slice(0, 10) : ''; }
function npBusy() {
const a = document.activeElement;
return !!(document.querySelector('dialog[open], #nav.open, .a11y.open, .nav-more.open, html.reels-on') || (a && a !== document.body && a.matches && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]),textarea,select,[contenteditable]:not([contenteditable=false])')));
}
async function npCheckUpdate() {
const cur = npVer(); if (!cur || !navigator.onLine) return;
try {
const r = await fetch('version.json', { cache: 'no-store' }); if (!r.ok) return;
const v = String((await r.json()).v || ''); if (!/^[0-9a-f]{10}$/.test(v) || v === cur) return;
const k = 'np_upd_' + v, t = +sessionStorage.getItem(k) || 0;
if (Date.now() - t < 120000 || npBusy()) return;   // ניסינו לא מזמן, או שהמשתמש באמצע משהו — בפעם הבאה
sessionStorage.setItem(k, String(Date.now())); location.reload();
} catch (e) { /* בלי רשת או בלי sessionStorage — נשארים בגרסה הנוכחית */ }
}
function initAutoUpdate() {
let hiddenAt = 0;
addEventListener('load', () => setTimeout(npCheckUpdate, 1500));
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
if (hiddenAt && Date.now() - hiddenAt > 15000) npCheckUpdate();
});
}
function installButtons(show) { $$('[data-install]').forEach(b => { b.hidden = !show; }); }
function initPWA() {
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker לא נרשם', e)));
}
initAutoUpdate();
const btn = '<button type="button" class="install-btn" data-install hidden><i class="ti ti-device-mobile-down"></i>התקנת האפליקציה</button>';
const nav = $('#navMoreList') || $('#nav'); if (nav) nav.insertAdjacentHTML('beforeend', btn);   // בתפריט "עוד" (חבילה 3ג)
const foot = $('.foot-bottom'); if (foot) foot.insertAdjacentHTML('afterbegin', btn);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; installButtons(true); });
addEventListener('appinstalled', () => { installEvt = null; installButtons(false); toast('האפליקציה הותקנה'); });
if (isIOS() && !standalone()) installButtons(true);     // באייפון אין חלון התקנה — מציגים הסבר
document.addEventListener('click', async e => {
if (!e.target.closest('[data-install]')) return;
if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r.outcome === 'accepted') installButtons(false); return; }
openDlg('html', { html: `<h3 id="dlgTitle">התקנת NexIL באייפון</h3><ol class="sg-steps"><li><b>לוחצים על כפתור השיתוף</b><span>הריבוע עם החץ למעלה, בתחתית Safari.</span></li><li><b>בוחרים "הוספה למסך הבית"</b><span>אם לא רואים, גוללים מטה ברשימה.</span></li><li><b>לוחצים "הוספה"</b><span>האייקון של NexIL יופיע במסך הבית ויפתח כמו אפליקציה.</span></li></ol>` });
});
}
function initAnalytics() {
const a = CONFIG.analytics; if (!a || !a.provider) return;
const s = document.createElement('script'); s.defer = true;
if (a.provider === 'cloudflare' && /^[a-z0-9]{16,64}$/i.test(a.token || '')) {   // הערה: Cloudflare לא מתעד ספירת מעברי # — לאתר הזה עדיף GoatCounter
s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.dataset.cfBeacon = JSON.stringify({ token: a.token });
} else if (a.provider === 'goatcounter' && /^[a-z0-9-]+$/i.test(a.code || '')) {
s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = `https://${a.code}.goatcounter.com/count`; s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
s.onload = () => { const count = () => window.goatcounter && window.goatcounter.count({ path: location.pathname + location.hash }); count(); addEventListener('hashchange', count); };
} else { console.warn('הגדרת מדידה לא תקינה'); return; }
document.head.appendChild(s);
}
function a11yFixes() {
$$('.fld').forEach((f, i) => {
const inp = $('input[type=range]', f), lab = $('.lbl span', f), out = $('output', f);
if (!inp || !lab || inp.labels.length || inp.getAttribute('aria-label')) return;
if (!lab.id) lab.id = 'fldl' + i; inp.setAttribute('aria-labelledby', lab.id);
if (out) { const sync = () => inp.setAttribute('aria-valuetext', out.textContent.trim() || inp.value); inp.addEventListener('input', () => requestAnimationFrame(sync)); requestAnimationFrame(sync); }
});
}
function initV7() { initCityPage(); cityFooterLinks(); initPWA(); initAnalytics(); a11yFixes(); }
const MODE_LABEL = { buy: 'למכירה', rent: 'להשכרה', commercial: 'מסחרי', business: 'עסק למכירה' };
const PREM_TAG = '<span class="prem-tag"><i class="ti ti-crown" aria-hidden="true"></i>פרימיום · מקודם</span>';
const ROW_MAX = 12;
function heroFeatHTML() {
const list = LISTINGS.filter(l => l.premium).sort((a, b) => a.days - b.days).slice(0, 3);
if (!list.length) return '';
return `<div class="hf-head"><span><i class="ti ti-crown"></i>מודעות פרימיום</span><small>מקודם</small></div>
${list.map(l => `<article class="card hf-card" data-id="${l.id}" tabindex="0" role="button" aria-label="${escH(l.street)}, ${escH(l.city)} — ${money(l)}">
<div class="hf-art">${art(l, 'h')}</div>
<div class="hf-body"><b class="num">${money(l)}${l.unit === 'month' ? '<small> לחודש</small>' : ''}</b><span>${escH(l.street)}</span><small>${whereTxt(l)} · ${MODE_LABEL[l.mode]}</small></div></article>`).join('')}
<a class="hf-all" href="#listings" data-go="listings">לכל הנכסים <i class="ti ti-arrow-left"></i></a>`;
}
const tcA = (kind, id, inner) => `<a class="tc-a" href="?${{ home: 'listing', car: 'car', prj: 'prj' }[kind]}=${encodeURIComponent(id)}" data-tc="${kind}:${escH(id)}">${inner}</a>`;
const tcTags = parts => { const h = parts.filter(Boolean).join(''); return h ? `<div class="tc-tags">${h}</div>` : ''; };
const tcDate = d => { const [lab, hot] = dateLabel(d); return `<span class="tc-chip">${hot ? '<i class="ti ti-bolt" aria-hidden="true"></i>' : ''}${lab}</span>`; };
function tcHome(l, ctx) {
return `<article class="tcard${l.premium ? ' prem' : ''}"><div class="tc-media" aria-hidden="true">${art(l, ctx)}</div>
${tcTags([l.match != null ? `<span class="tc-chip tc-match" title="התאמה לחיפוש שלך"><i class="ti ti-robot" aria-hidden="true"></i><span class="num">${l.match}%</span></span>` : '', l.premium ? PREM_TAG : tcDate(l.days)])}
${tcA('home', l.id, `<b class="tc-price"><span class="num">${money(l)}</span>${l.unit === 'month' ? '<small>לחודש</small>' : ''}</b><span class="tc-t"${UC(l.user)}>${escH(l.street)}</span><span class="tc-w">${whereTxt(l)}</span><span class="tc-f">${factsHTML(l)}</span>`)}
<button type="button" class="fav" aria-label="שמירה למועדפים" aria-pressed="${S.fav.has(l.id)}" data-fav="${escH(l.id)}"><i class="ti ti-heart"></i></button></article>`;
}
function tcCar(c) {
const ph = c.photos && c.photos.length;
return `<article class="tcard${c.premium ? ' prem' : ''}${ph ? '' : ' tc-ill'}"><div class="tc-media" aria-hidden="true">${ph ? phImg(c.photos[0], 'card') : carArt(c, false, 'h')}</div>
${tcTags([c.premium ? PREM_TAG : tcDate(c.days), ph ? '' : '<span class="tc-chip">איור להמחשה</span>'])}
${tcA('car', c.id, `<b class="tc-price"><span class="num">${fmtPrice(c.price)}</span></b><span class="tc-t">${escH(c.make)} ${escH(c.model)}</span><span class="tc-w">${escH(c.city)} · ${escH(c.fuel)}</span><span class="tc-f"><span>${c.year}</span><span>${handTxt(c.hand)}</span><span>${kmF(c.km)}</span></span>`)}</article>`;
}
const prjMin = p => { const a = p.units.filter(u => u.status === 'available' && u.price).map(u => u.price); return a.length ? Math.min(...a) : 0; };
const prjWhere = p => `${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)}${p.country && p.country !== 'IL' ? ', ' + escH((AB.find(c => c.code === p.country) || {}).name || '') : ''}`;
const aptTxt = n => n === 1 ? 'דירה אחת' : `${nf.format(n)} דירות`;
const prjMedia = p => p.photos && p.photos[0] ? phImg(p.photos[0], 'card') : '<i class="ti ti-building-skyscraper"></i>';
function tcPrj(p) {
const c = prjCounts(p), min = prjMin(p);
return `<article class="tcard${p.premium ? ' prem' : ''}"><div class="tc-media" aria-hidden="true">${prjMedia(p)}</div>
${tcTags([p.premium ? PREM_TAG : '', p.sample ? '<span class="tc-chip">דוגמה</span>' : '', p.video ? '<span class="tc-chip"><i class="ti ti-player-play-filled" aria-hidden="true"></i>סרטון</span>' : ''])}
${tcA('prj', p.id, `${p.company ? `<span class="tc-dev">${p.sample ? '<span class="tc-logo biz-ini" aria-hidden="true"><i class="ti ti-building-skyscraper"></i></span>' : bizImgHTML(p.company_image, p.company, 'tc-logo')}<span${UC(!p.sample)}>${escH(p.company)}</span></span>` : ''}<b class="tc-price">${min ? `<small>החל מ-</small><span class="num">${moneyIn(p.currency, min)}</span>` : '<span class="tc-ask">מחיר בפנייה</span>'}</b><span class="tc-t"${UC(!p.sample)}>${escH(p.name)}</span><span class="tc-w">${prjWhere(p)}</span><span class="tc-f">${c.total ? `<span><i class="ti ti-building" aria-hidden="true"></i>${aptTxt(c.total)}</span><span>${c.available} פנויות</span>` : ''}</span>`)}</article>`;
}
function tcReel(p) {   // 9:16, אייקון הפעלה → ה-Reels נפתחים על הפרויקט הזה
return `<article class="tcard tc-reel"><div class="tc-media" aria-hidden="true">${prjMedia(p)}</div>
${tcTags([p.sample ? '<span class="tc-chip">דוגמה</span>' : ''])}<span class="tc-play" aria-hidden="true"><i class="ti ti-player-play-filled"></i></span>
<a class="tc-a" href="${REELS_OK() ? '#reels' : '?prj=' + encodeURIComponent(p.id)}" data-tc="${REELS_OK() ? 'reel' : 'prj'}:${escH(p.id)}"><span class="tc-t"${UC(!p.sample)}>${escH(p.name)}</span><span class="tc-w">${prjWhere(p)}</span></a></article>`;
}
const byPrem = (a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0), byDays = (a, b) => a.days - b.days;
const realFirst = (a, b) => (a.sample ? 1 : 0) - (b.sample ? 1 : 0);
const HOME_ROWS = [
{ id: 'prj', icon: 'ti-building-skyscraper', t: 'פרויקטים חדשים', all: 'לכל הפרויקטים', href: '#projects', card: tcPrj, items: () => PRJ.list.filter(p => !p.country || p.country === 'IL').sort((a, b) => byPrem(a, b) || realFirst(a, b)) },
{ id: 'reel', icon: 'ti-player-play', t: 'פרויקטים ב-Reels', all: 'לכל ה-Reels', href: '#reels', attr: ' data-tc="reel:"', card: tcReel, narrow: true,
items: () => { const l = PRJ.list.filter(p => (p.photos && p.photos.length) || p.video).sort((a, b) => (b.video ? 1 : 0) - (a.video ? 1 : 0) || realFirst(a, b) || byPrem(a, b)); return REELS_OK() ? l : l.filter(p => p.video); } },
{ id: 'prem', icon: 'ti-crown', t: 'מודעות פרימיום', note: 'מודעות מקודמות, מסומנות.', all: 'להצטרפות לפרימיום', href: '#pro', card: l => tcHome(l, 'hp'), items: () => LISTINGS.filter(l => l.premium).sort(byDays) },
{ id: 'new', icon: 'ti-bolt', t: 'עלו לאחרונה', all: 'לכל הנכסים', href: '#listings', card: l => tcHome(l, 'hn'), items: () => LISTINGS.slice().sort((a, b) => byDays(a, b) || byPrem(a, b)) },
{ id: 'rent', icon: 'ti-key', t: 'להשכרה', all: 'לכל הדירות להשכרה', href: '#listings', attr: ' data-mode="rent"', card: l => tcHome(l, 'hr'), items: () => LISTINGS.filter(l => l.mode === 'rent').sort((a, b) => byPrem(a, b) || byDays(a, b)) },
{ id: 'car', icon: 'ti-car', t: 'רכב', all: 'לכל הרכבים', href: '#cars', card: tcCar, items: () => CAR_LISTINGS.slice().sort((a, b) => byPrem(a, b) || byDays(a, b)) },
{ id: 'abroad', icon: 'ti-world', t: 'נדל״ן בחו״ל', all: 'לכל הפרויקטים בחו״ל', href: '#abroad', card: tcPrj, items: () => abProjects().sort((a, b) => byPrem(a, b) || realFirst(a, b)) }
];
const HF = { got: new Set(), t: 0, down: false };   // t: 1 = עברו 3 שניות, 2 = עברו 10 שניות. down: אין חיבור לשרת (initBackend ב-app17), ומה שהגיע הוא ממנוע ריק
const homeAll = () => !HF.down && ['np:listings', 'np:cars', 'np:projects'].every(k => HF.got.has(k));
const hrowHTML = r => `<section class="hrow" id="hr-${r.id}" aria-labelledby="hr-${r.id}-t" hidden>
<div class="hrow-head"><h2 id="hr-${r.id}-t"><i class="ti ${r.icon}" aria-hidden="true"></i>${r.t}</h2>${r.note ? `<small>${r.note}</small>` : ''}<a class="hrow-all" href="${r.href}"${r.attr || ''}>${r.all}<i class="ti ti-chevron-left" aria-hidden="true"></i></a></div>
<div class="hrow-box"><ul class="hrow-track${r.narrow ? ' narrow' : ''}" role="list" aria-labelledby="hr-${r.id}-t"></ul>
<button type="button" class="hrow-nav prev" data-hr-nav="-1" aria-label="הקודמים"><i class="ti ti-chevron-right"></i></button><button type="button" class="hrow-nav next" data-hr-nav="1" aria-label="הבאים"><i class="ti ti-chevron-left"></i></button></div></section>`;
function renderHomeFeed() {
const hf = $('#heroFeat'); if (hf) { const h = heroFeatHTML(); if (hf._h !== h) { hf._h = h; hf.innerHTML = h; } }
const host = $('#homeRows'); if (!host) return;
if (!host.firstElementChild) host.innerHTML = '<div class="hrow hrow-wait" id="hrWait" aria-hidden="true" hidden><div class="hrow-head"><span class="tc-skel"></span></div><div class="hrow-track">' + '<div class="tcard tc-skel"></div>'.repeat(5) + '</div></div>'
+ `<div class="hrow-invite panel" id="hrInvite" hidden><i class="ti ti-speakerphone" aria-hidden="true"></i><h2>המודעה הראשונה כאן יכולה להיות שלכם</h2><p>האתר חדש, ופרסום מודעה הוא בחינם. כל מודעה נבדקת לפני שהיא עולה.</p><button type="button" class="btn btn-primary btn-lg" data-open="publish"><i class="ti ti-pencil-plus" aria-hidden="true"></i>פרסום מודעה</button></div>`
+ '<div class="hrow-invite panel" id="hrFail" role="status" hidden><i class="ti ti-wifi-off" aria-hidden="true"></i><h2>לא הצלחנו לטעון את המודעות</h2><p>בדקו את החיבור לאינטרנט ונסו שוב.</p><button type="button" class="btn btn-primary btn-lg" data-hr-retry><i class="ti ti-refresh" aria-hidden="true"></i>לנסות שוב</button></div>'
+ HOME_ROWS.map(hrowHTML).join('');
const lists = HOME_ROWS.map(r => r.items().slice(0, ROW_MAX)), any = lists.some(l => l.length);
const all = homeAll(), wait = !all && !HF.down && HF.t < 2 && !(any && (DEMO_MODE || HF.t));
$('#hrWait').hidden = !wait; $('#hrInvite').hidden = wait || any || !all; $('#hrFail').hidden = wait || any || all;
HOME_ROWS.forEach((r, i) => {
const el = $('#hr-' + r.id), tr = $('.hrow-track', el), h = wait ? '' : lists[i].map(x => `<li>${r.card(x)}</li>`).join('');
if (tr._h !== h) { const x = tr.scrollLeft; tr._h = h; tr.innerHTML = h; if (x) tr.scrollLeft = x; }   // אותו תוכן — לא נוגעים (המיקום בגלילה נשמר)
el.hidden = !h; hrSync(tr);
});
}
function hrSync(tr) {   // חיצים (עכבר בלבד): כבויים בקצוות, מוסתרים כשהכול נכנס
const box = tr.parentElement, max = tr.scrollWidth - tr.clientWidth, x = Math.abs(tr.scrollLeft);
const p = $('.prev', box), n = $('.next', box); if (!p) return;
p.hidden = n.hidden = max < 4; p.disabled = x < 4; n.disabled = x > max - 4;
}
function openProjectPage(id) { const p = prjById(id); if (!p) return; PRJ.cur = p.id; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; goTo('projects'); renderProjects(); scrollTo(0, 0); }
function initHomeFeed() {
renderHomeFeed();
const host = $('#homeRows');
document.addEventListener('click', e => {
if (e.target.closest('[data-hr-retry]')) { location.reload(); return; }
const nb = e.target.closest('[data-hr-nav]');
if (nb) {
const tr = $('.hrow-track', nb.parentElement), c = tr.firstElementChild; if (!c) return;
const w = c.offsetWidth + (parseFloat(getComputedStyle(tr).columnGap) || 0), k = Math.max(1, Math.floor(tr.clientWidth / w));
tr.scrollBy({ left: +nb.dataset.hrNav * k * w * (getComputedStyle(tr).direction === 'rtl' ? -1 : 1), behavior: reduce ? 'auto' : 'smooth' }); return;
}
const a = e.target.closest('[data-tc]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // לשונית חדשה — כמו כל קישור
const i = a.dataset.tc.indexOf(':'), k = a.dataset.tc.slice(0, i), id = a.dataset.tc.slice(i + 1);
e.preventDefault();
if (k === 'home') openListing(id); else if (k === 'car') openCar(id); else if (k === 'reel') openReelAt('prj', id); else openProjectPage(id);
});
if (!host) return;
let q = false; const all = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; $$('.hrow-track', host).forEach(t => { if (t.parentElement.classList.contains('hrow-box')) hrSync(t); }); }); };
host.addEventListener('scroll', all, { capture: true, passive: true }); addEventListener('resize', all);
if (window.ResizeObserver) new ResizeObserver(all).observe(host);   // גם כשנכנסים לדף הבית מעמוד אחר (עד אז הרוחב היה 0 והחיצים הוסתרו)
['np:listings', 'np:cars', 'np:projects'].forEach(k => addEventListener(k, () => { HF.got.add(k); renderHomeFeed(); }));
[[1, 3000], [2, 10000]].forEach(([t, ms]) => setTimeout(() => { HF.t = t; if (!homeAll()) renderHomeFeed(); }, ms));
matchMedia('(max-width:720px)').addEventListener?.('change', renderHomeFeed);   // סיבוב/שינוי רוחב: שורת ה-Reels שונה בטלפון ובמחשב
}
const AD_SLOTS = { listings: 'באנר בעמוד הנכסים', mortgage: 'ליד מחשבון המשכנתא', lawyer: 'כונס נכסים ובלוג', abroad: 'מדור נדל״ן בחו״ל', cars: 'מדור רכב' };
const AD_ICONS = { 'בנק או חברת משכנתאות': 'ti-building-bank', 'יועץ משכנתאות': 'ti-calculator', 'עורך דין מקרקעין': 'ti-scale', 'שמאי': 'ti-ruler-measure', 'יזם או קבלן': 'ti-building-skyscraper', 'נדל״ן בחו״ל': 'ti-plane-departure', 'יבואן או סוכנות רכב': 'ti-car', 'מימון רכב': 'ti-car-garage', 'אחר': 'ti-speakerphone' };
const CREDIT_FIELDS = ['בנק או חברת משכנתאות', 'יועץ משכנתאות', 'מימון רכב'];
let LIVE_ADS = [];
const today = () => new Date().toISOString().slice(0, 10);
function adActive(a) { return a && a.approved === true && (!a.start || a.start <= today()) && (!a.end || a.end >= today()); }
function adHTML(a, wide, preview) {
const url = safeUrl(a.url), ic = a.icon || AD_ICONS[a.field] || 'ti-speakerphone';
return `<aside class="ad live${wide ? ' wide' : ''}" aria-label="מודעה">${preview ? '<span class="ad-tag">תצוגה מקדימה</span>' : '<span class="ad-tag">מודעה</span>'}
${a.image ? `<span class="ad-img"><img src="${safeUrl(a.image)}" alt="" loading="lazy"></span>` : `<span class="ad-ic"><i class="ti ${escH(ic)}"></i></span>`}
<div class="ad-t"><small>${escH(a.advertiser || 'שם המפרסם')}</small><b>${escH(a.headline || 'כותרת המודעה')}</b><span>${escH(a.text || 'טקסט קצר על ההצעה.')}</span>${a.disclaimer ? `<em class="ad-disc">${escH(a.disclaimer)}</em>` : ''}</div>
<a class="btn btn-primary" href="${url}" target="_blank" rel="sponsored noopener" data-ad-click="${escH(a.id || '')}">${escH(a.cta || 'לפרטים')}</a></aside>`;
}
function placeholderHTML(slot, wide) {   // מקום פנוי: מזמין לפרסם, בלי שמות של עסקים אמיתיים
const a = ADS[slot === 'listings' ? 'mortgage' : slot] || ADS.mortgage;
return `<aside class="ad${wide ? ' wide' : ''}" aria-label="מקום פרסום פנוי"><span class="ad-tag">מקום פנוי לפרסום</span>
<span class="ad-ic"><i class="ti ${a.icon}"></i></span><div class="ad-t"><small>${a.who}</small><b>${a.t}</b><span>${a.d}</span></div>
<a class="btn btn-line" href="#advertise" data-go="advertise">לפרסום באתר</a></aside>`;
}
function renderAdsLive() {
$$('.ad-slot').forEach(el => {
const slot = el.dataset.ad === 'mortgage' && el.closest('#listings') ? 'listings' : el.dataset.ad, wide = el.dataset.size === 'wide';
const city = (window.NP_PAGE && NP_PAGE.city) || '';
const pool = LIVE_ADS.filter(a => adActive(a) && a.slot === slot && (!a.cities || !a.cities.length || !city || a.cities.includes(city)));
const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;   // כמה מפרסמים באותו מקום: מתחלפים בין טעינות
el.innerHTML = pick ? adHTML(pick, wide) : adSeesFreeSlots() ? placeholderHTML(slot, wide) : '';   // גולש רגיל לא רואה "מקום פנוי"
});
if (typeof reelsAdsLate === 'function') reelsAdsLate();   // חבילה 7: מודעות שהגיעו אחרי שה-Reels נפתחו
}
function adSeesFreeSlots() { const u = typeof Backend !== 'undefined' && Backend.user && Backend.user(); return !!u && ['broker', 'developer', 'dealer', 'admin'].includes(u.role); }
async function loadAds() {
try { const r = await fetch('data/ads.json', { cache: 'no-cache' }); if (r.ok) { const j = await r.json(); LIVE_ADS = Array.isArray(j.ads) ? j.ads : []; } } catch (e) { /* בלי קובץ: מקומות פנויים */ }
try { if (typeof Backend !== 'undefined') LIVE_ADS = LIVE_ADS.concat((await Backend.ads()).map(a => ({ ...a, start: a.start_date, end: a.end_date }))); } catch (e) { /* בלי שרת */ }
renderAdsLive();
}
function advFormHTML() {
const opt = (o, sel) => o.map(x => `<option${x === sel ? ' selected' : ''}>${x}</option>`).join('');
return `<form class="adv-form adv-req" id="advForm" novalidate>
<fieldset><legend>העסק</legend>
<label><span>שם העסק *</span><input name="advertiser" required maxlength="60" autocomplete="organization"></label>
<label><span>תחום</span><select name="field">${opt(Object.keys(AD_ICONS))}</select></label>
<label><span>איש קשר *</span><input name="name" required maxlength="60" autocomplete="name"></label>
<div class="adv-2"><label><span>טלפון *</span><input name="phone" type="tel" required inputmode="tel" dir="ltr" autocomplete="tel"></label>
<label><span>אימייל *</span><input name="email" type="email" required dir="ltr" autocomplete="email"></label></div></fieldset>
<fieldset><legend>איפה ומתי</legend>
<div class="adv-spots">${Object.entries(AD_SLOTS).map(([k, t]) => `<label class="chk"><input type="checkbox" name="slots" value="${k}"><span>${t}</span></label>`).join('')}<label class="chk"><input type="checkbox" name="slots" value="advice"><span>עוד לא יודע, תמליצו לי</span></label></div>
<label><span>ערים (לא חובה)</span><input name="cities" maxlength="120" placeholder="למשל: תל אביב-יפו, רמת גן"></label>
<div class="adv-2"><label><span>מתאריך</span><input name="start" type="date"></label><label><span>לכמה זמן</span><select name="duration">${opt(['שבוע', 'חודש', '3 חודשים', 'חצי שנה', 'שנה'], 'חודש')}</select></label></div>
<label><span>תקציב חודשי משוער</span><select name="budget">${opt(['עוד לא יודע', 'עד ₪1,000', '₪1,000–3,000', '₪3,000–10,000', 'מעל ₪10,000'])}</select></label></fieldset>
<fieldset><legend>המודעה</legend>
<label><span>כותרת *</span><input name="headline" required maxlength="70" placeholder="למשל: משכנתא ראשונה? בדיקת זכאות ללא עלות"></label>
<label><span>טקסט קצר</span><textarea name="text" rows="2" maxlength="140"></textarea></label>
<div class="adv-2"><label><span>טקסט על הכפתור</span><input name="cta" maxlength="20" placeholder="לפרטים"></label><label><span>קישור (https) *</span><input name="url" type="url" required dir="ltr" placeholder="https://"></label></div>
<div class="adv-credit" hidden><label><span>אזהרת אשראי שתופיע במודעה *</span><input name="disclaimer" maxlength="160"></label>
<p class="sm">מודעה על הלוואה או משכנתא חייבת לכלול את האזהרות שהחוק דורש. הנוסח באחריות המפרסם ונבדק לפני אישור.</p></div>
<p class="sm">תמונה או לוגו: נבקש אחרי שנחזור אליכם (אפשר גם קישור לתמונה בהודעה).</p></fieldset>
<div class="adv-preview"><b>כך תיראה המודעה באתר</b><div id="advPreview"></div></div>
<label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a>, ומבין/ה שהמודעה תעלה רק אחרי בדיקה ואישור *</span></label>
${HONEY}<div class="form-err" role="alert" hidden></div>
<button type="submit" class="btn btn-primary btn-lg"><i class="ti ti-send"></i>שליחת בקשה לפרסום</button></form>`;
}
function advData(f) {
const fd = new FormData(f), o = Object.fromEntries(fd); o.slots = fd.getAll('slots'); return o;
}
function advPreview(f) {
const o = advData(f), el = $('#advPreview'); if (!el) return;
$('.adv-credit', f).hidden = !CREDIT_FIELDS.includes(o.field);
el.innerHTML = adHTML({ advertiser: o.advertiser, field: o.field, headline: o.headline, text: o.text, cta: o.cta, url: o.url, disclaimer: CREDIT_FIELDS.includes(o.field) ? o.disclaimer : '' }, true, true);
}
function initAdvertise2() {
const old = $('#advForm'); if (!old) return;
old.outerHTML = advFormHTML();
const f = $('#advForm'), opened = Date.now(), valid = bindValidation(f);
f.addEventListener('input', () => advPreview(f)); advPreview(f);
f.addEventListener('submit', async e => {
e.preventDefault(); const err = $('.form-err', f); err.hidden = true;
const credit = CREDIT_FIELDS.includes(f.field.value); f.disclaimer.required = credit;
if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
if (!/^https:\/\//i.test(f.url.value.trim())) { f.url.setCustomValidity('הקישור צריך להתחיל ב-https://'); f.url.reportValidity(); return; }
const o = advData(f), b = $('button[type=submit]', f), label = b.innerHTML;
o.slots = o.slots.map(s => AD_SLOTS[s] || 'המלצה').join(', ') || 'לא נבחר';
b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
const res = await submitLead('advertise', o, opened);
if (FAIL[res]) { b.disabled = false; b.innerHTML = label; err.textContent = FAIL[res]; err.hidden = false; return; }
f.outerHTML = `<div class="ok" role="status" tabindex="-1">${res === 'demo' ? OK.demo : 'תודה! הבקשה התקבלה. נחזור אליכם עם הצעת מחיר ונבדוק את המודעה לפני שהיא עולה.'}</div>`;
});
}
function openAdsAdmin() {
const html = `<h3 id="dlgTitle">בניית מודעה לאתר (לבעלי האתר)</h3>
<p class="tv-sub">ממלאים לפי הבקשה של המפרסם, בודקים בתצוגה, ומעתיקים לקובץ <code dir="ltr">data/ads.json</code> בתוך הרשימה <code dir="ltr">"ads"</code>.</p>
<form class="adv-form" id="admForm">
<div class="adv-2"><label><span>מקום</span><select name="slot">${Object.entries(AD_SLOTS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
<label><span>תחום</span><select name="field">${Object.keys(AD_ICONS).map(x => `<option>${x}</option>`).join('')}</select></label></div>
<label><span>שם המפרסם</span><input name="advertiser" maxlength="60"></label>
<label><span>כותרת</span><input name="headline" maxlength="70"></label>
<label><span>טקסט</span><input name="text" maxlength="140"></label>
<div class="adv-2"><label><span>כפתור</span><input name="cta" maxlength="20" value="לפרטים"></label><label><span>קישור</span><input name="url" dir="ltr" placeholder="https://"></label></div>
<label><span>תמונה (קישור https, לא חובה)</span><input name="image" dir="ltr"></label>
<label><span>סרטון ל-Reels (קישור https לקובץ mp4, לא חובה)</span><input name="video" dir="ltr" placeholder="https://…/ad.mp4"></label>
<label><span>אזהרה (חובה במודעות אשראי)</span><input name="disclaimer" maxlength="160"></label>
<label><span>ערים (מופרדות בפסיק, ריק = כל הארץ)</span><input name="cities"></label>
<div class="adv-2"><label><span>מתאריך</span><input name="start" type="date"></label><label><span>עד תאריך</span><input name="end" type="date"></label></div>
<label class="chk"><input type="checkbox" name="approved"><span>בדקתי ואישרתי את המודעה (בלי זה היא לא תוצג)</span></label>
</form>
<div class="adv-preview"><b>תצוגה מקדימה</b><div id="admPrev"></div></div>
<label class="tv-field">הקוד להעתקה<textarea id="admOut" rows="6" dir="ltr" readonly></textarea></label>
<div class="tv-actions"><button class="btn btn-primary" id="admCopy"><i class="ti ti-copy"></i>העתקה</button></div>
<p class="tv-note">איך מעלים: ב-GitHub פותחים את data/ads.json ← עריכה ← מדביקים את הקוד בתוך הסוגריים המרובעים של "ads" (עם פסיק בין מודעות) ← שמירה. אחרי דקה-שתיים המודעה באתר.</p>`;
openDlg('html', { wide: true, html, after: () => {
const f = $('#admForm'), upd = () => {
const o = Object.fromEntries(new FormData(f)), ad = { id: 'ad-' + Date.now().toString(36), slot: o.slot, field: o.field, advertiser: o.advertiser.trim(), headline: o.headline.trim(), text: o.text.trim(), cta: o.cta.trim() || 'לפרטים', url: o.url.trim() };
if (o.image.trim()) ad.image = o.image.trim(); if (o.video.trim()) ad.video = o.video.trim(); if (o.disclaimer.trim()) ad.disclaimer = o.disclaimer.trim();
const cities = o.cities.split(',').map(s => s.trim()).filter(Boolean); if (cities.length) ad.cities = cities;
if (o.start) ad.start = o.start; if (o.end) ad.end = o.end; ad.approved = !!o.approved;
$('#admPrev').innerHTML = adHTML(ad, true, true); $('#admOut').value = JSON.stringify(ad, null, 2);
const warn = []; if (!/^https:\/\//.test(ad.url)) warn.push('קישור חייב להתחיל ב-https://'); if (CREDIT_FIELDS.includes(ad.field) && !ad.disclaimer) warn.push('במודעת אשראי חסרה אזהרה'); if (ad.video && !/^https:\/\//.test(ad.video)) warn.push('קישור הסרטון חייב להתחיל ב-https://');
$('#admCopy').disabled = warn.length > 0; $('#admCopy').title = warn.join(' · ');
};
f.addEventListener('input', upd); upd();
$('#admCopy').addEventListener('click', () => { const t = $('#admOut'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('הקוד הועתק'), () => { document.execCommand('copy'); toast('הקוד הועתק'); }); });
} });
}
function initAdsSystem() {
loadAds(); initAdvertise2();
document.addEventListener('click', e => {      // ספירת לחיצות על מודעות (רק אם הופעלה מדידת כניסות)
const a = e.target.closest('[data-ad-click]'); if (a && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'ad-click-' + a.dataset.adClick, title: 'לחיצה על מודעה', event: true });
});
if (new URLSearchParams(location.search).has('ads-admin')) openAdsAdmin();
}
const SB_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm';   // גרסה קבועה: גרסה חדשה נכנסת רק אחרי בדיקה (גם ב-admin.html)
const ROLE_LABEL = { owner: 'בעל נכס', broker: 'מתווך', developer: 'יזם / קבלן', dealer: 'סוחר / סוכנות רכב', admin: 'מנהל האתר' };
const STATUS_LABEL = { pending: 'ממתינה לאישור', approved: 'מאושרת ובאוויר', rejected: 'נדחתה', removed: 'ירדה מהאתר' };
const CITY_CENTER = { 'תל אביב-יפו': [32.0853, 34.7818], 'רמת גן': [32.0823, 34.8106], 'גבעתיים': [32.0722, 34.8125], 'הרצליה': [32.1663, 34.8433], 'חולון': [32.0158, 34.7874], 'בת ים': [32.0171, 34.7454],
'ירושלים': [31.7683, 35.2137], 'חיפה': [32.794, 34.9896], 'פתח תקווה': [32.0871, 34.8875], 'ראשון לציון': [31.973, 34.7925], 'נתניה': [32.3215, 34.8532] };
const LISTING_TAGS = ['מעלית', 'חניה', 'ממ״ד', 'מרפסת', 'משופץ', 'מיזוג', 'מחסן', 'נגיש', 'מרוהט', 'כניסה מיידית', 'סורגים', 'דוד שמש', 'מטבח כשר', 'ממ״ק', 'מקלט בבניין', 'מזגן טורנדו', 'יחידת דיור'];
const TAG_ICON = [['מעלית', 'ti-elevator'], ['חניה', 'ti-parking'], ['ממ״ד', 'ti-shield-check'], ['ממ"ד', 'ti-shield-check'], ['מרפסת', 'ti-sun'], ['משופץ', 'ti-paint'], ['מיזוג', 'ti-air-conditioning'], ['מחסן', 'ti-building-warehouse'], ['נגיש', 'ti-wheelchair'], ['מרוהט', 'ti-armchair'], ['כניסה מיידית', 'ti-key'], ['סורגים', 'ti-lock'], ['דוד שמש', 'ti-solar-panel'], ['ממ״ק', 'ti-shield'], ['מקלט', 'ti-shield-half'], ['מזגן', 'ti-air-conditioning'], ['יחידת דיור', 'ti-door'], ['גינה', 'ti-plant-2'], ['בריכה', 'ti-pool'], ['נוף', 'ti-mountain'], ['שקט', 'ti-volume-off'], ['חדש', 'ti-sparkles'], ['גג', 'ti-building'], ['מטבח', 'ti-tools-kitchen-2'], ['בעלי חיים', 'ti-paw']];
function tagIcon(t) { const m = TAG_ICON.find(([k]) => String(t).includes(k)); return m ? m[1] : 'ti-check'; }
function tagHTML(t) { return `<span class="tag"><i class="ti ${tagIcon(t)}" aria-hidden="true"></i>${escH(t)}</span>`; }
const isoDay = d => new Date(d).toISOString();
const daysAgo = d => d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 864e5)) : 0;
const DemoDB = {
KEY: 'nadlanplus_db',
load() { try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { return {}; } },
save(db) { localStorage.setItem(this.KEY, JSON.stringify(db)); },
photos: { db: null,
open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open('nadlanplus_photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
async put(k, blob) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('p', 'readwrite'); t.objectStore('p').put(blob, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
async get(k) { const db = await this.open(); return new Promise(res => { const q = db.transaction('p').objectStore('p').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
async del(k) { const db = await this.open(); return new Promise(res => { const t = db.transaction('p', 'readwrite'); t.objectStore('p').delete(k); t.oncomplete = res; t.onerror = res; }); }
}
};
const KEEP = {
set(on) {
try { if (on) localStorage.removeItem('nadlanplus_keep'); else localStorage.setItem('nadlanplus_keep', '0'); } catch (e) { /* בלי זיכרון בדפדפן גם הכניסה לא נשמרת */ }
document.cookie = 'np_open=1; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '') + (on ? '; max-age=0' : '');
},
check() {
try {
if (localStorage.getItem('nadlanplus_keep') !== '0' || /(^|; )np_open=1/.test(document.cookie)) return;
Object.keys(localStorage).filter(k => /^sb-.+-auth-token/.test(k)).forEach(k => localStorage.removeItem(k));
const d = DemoDB.load(); if (d.session) { d.session = null; DemoDB.save(d); }
['nadlanplus_myads', 'nadlanplus_keep'].forEach(k => localStorage.removeItem(k));
} catch (e) { /* ignore */ }
}
};
KEEP.check();
function gTries() {   // ניסיונות כניסה עם Google שעוד פתוחים: מפתח אקראי ← לאן חוזרים ומה ממשיכים. אחד לכל לשונית
let a = null; try { a = JSON.parse(localStorage.getItem('np_back')); } catch (e) { /* ignore */ }
return Object.fromEntries(Object.entries(a && typeof a === 'object' ? a : {}).filter(([, x]) => x && Date.now() - x.t < 30 * 60e3));
}
const OA = (() => {
const h = location.hash, s = new URLSearchParams(location.search), se = s.has('error') && (s.has('error_code') || s.has('error_description'));
if (!se && !/[#&](access_token|error)=/.test(h)) return null;
const q = new URLSearchParams(h.slice(h.lastIndexOf('#') + 1)), k = s.get('gb') || '', all = gTries(); let b = all[k] || null;
delete all[k];
try { if (Object.keys(all).length) localStorage.setItem('np_back', JSON.stringify(all)); else localStorage.removeItem('np_back'); sessionStorage.removeItem('np_next'); } catch (e) { /* ignore */ }   // מה שרצו לעשות שמור ב-b.next
if (b && String(b.u).split(/[?#]/)[0] !== location.pathname) b = null;
history.replaceState(null, '', b ? b.u : location.pathname + '#account');
return { at: q.get('access_token'), rt: q.get('refresh_token'), type: q.get('type') || '', back: b, google: !!k, ok: false };
})();
const PHOTO_URLS = new Map();
async function demoPhotoUrl(k) {
if (!k.startsWith('idb:')) return k;
if (PHOTO_URLS.has(k)) return PHOTO_URLS.get(k);
const b = await DemoDB.photos.get(k); const u = b ? URL.createObjectURL(b) : ''; PHOTO_URLS.set(k, u); return u;
}
const Demo = {
mode: 'demo', listeners: [],
async init() {},
db() { const d = DemoDB.load(); d.users = d.users || []; d.listings = d.listings || []; d.ads = d.ads || []; d.seq = d.seq || 1; return d; },
user() { if (SRV !== 'demo') return null; const d = this.db(); return d.users.find(u => u.id === d.session) || null; },   // באתר עם שרת אין משתמש עד שהחיבור מוכן
profile() { return this.user(); },
onChange(cb) { this.listeners.push(cb); },
emit() { this.listeners.forEach(cb => cb(this.user())); },
async signIn(email, meta = {}) {
const d = this.db(), e = email.trim().toLowerCase();
let u = d.users.find(x => x.email === e);
if (!u) { u = { id: 'demo-' + Date.now().toString(36), email: e, role: ['owner', 'broker', 'developer', 'dealer'].includes(meta.role) ? meta.role : 'owner', full_name: meta.full_name || '', created_at: isoDay(Date.now()) }; d.users.push(u); }
if (meta.admin) u.role = 'admin';                       // הדגמה בלבד: במסד האמיתי רק דרך SQL
d.session = u.id; this.save(d); this.emit(); return { done: true };
},
async signOut() { const d = this.db(); d.session = null; this.save(d); this.emit(); },
async _hash(pw) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('np-demo:' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); },
async signUp(email, pw, meta = {}) {   // הדגמה: סיסמה נשמרת רק כגיבוב בדפדפן הזה
const d = this.db(), e = email.trim().toLowerCase(); if (d.users.find(x => x.email === e && x.pw)) throw new Error('User already registered');
let u = d.users.find(x => x.email === e);
if (!u) { u = { id: 'demo-' + Date.now().toString(36), email: e, created_at: isoDay(Date.now()) }; d.users.push(u); }
Object.assign(u, { role: meta.admin ? 'admin' : ['owner', 'broker', 'developer', 'dealer'].includes(meta.role) ? meta.role : 'owner', full_name: meta.full_name || u.full_name || '', pw: await this._hash(pw) });
d.session = u.id; this.save(d); this.emit(); return { confirm: false };
},
async signInPassword(email, pw, meta = {}) {
const d = this.db(), u = d.users.find(x => x.email === email.trim().toLowerCase());
if (!u || (u.pw && u.pw !== await this._hash(pw))) throw new Error('Invalid login credentials');
if (!u.pw) u.pw = await this._hash(pw);                 // משתמש הדגמה ישן בלי סיסמה: הסיסמה הראשונה נקבעת עכשיו
if (meta.admin) u.role = 'admin'; d.session = u.id; this.save(d); this.emit();
},
async resetPassword() { /* בהדגמה אין מיילים */ },
async updatePassword(pw) { const d = this.db(), u = d.users.find(x => x.id === d.session); if (u) { u.pw = await this._hash(pw); this.save(d); } },
async signInGoogle() { throw new Error('demo'); },
save(d) { DemoDB.save(d); },
async saveProfile(p) { const d = this.db(), u = d.users.find(x => x.id === d.session); if (!u) throw new Error('not signed in'); ['full_name', 'phone', 'company', 'license_no', 'role', 'email_alerts'].forEach(k => { if (k in p) u[k] = p[k]; }); if (p.role === 'admin' && u.role !== 'admin') u.role = 'owner'; this.save(d); this.emit(); return u; },
async myListings() { const d = this.db(); return d.listings.filter(l => l.owner_id === d.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
async uploadPhotos(files) { const keys = []; for (const f of files) { const k = 'idb:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await DemoDB.photos.put(k, f); keys.push(k); } return keys; },
async uploadVideo(file) { const k = 'idb:v' + Date.now().toString(36); await DemoDB.photos.put(k, file); return k; },
async saveListing(row) {
const d = this.db(), now = isoDay(Date.now()), me = this.user(); if (!me) throw new Error('not signed in');
if (row.id) { const l = d.listings.find(x => x.id === row.id); if (!l || (l.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access'); Object.assign(l, row, { status: me.role === 'admin' ? (row.status || l.status) : 'pending', reject_reason: null, updated_at: now }); this.save(d); return l; }
const l = { ...row, id: d.seq++, owner_id: me.id, status: 'pending', created_at: now, updated_at: now }; d.listings.push(l); this.save(d); return l;
},
async removeListing(id) { const d = this.db(), l = d.listings.find(x => x.id === id); if (l) { Object.assign(l, { status: 'removed', photos: [], video: null, plan: null }); l.updated_at = isoDay(Date.now()); this.save(d); } },
async publicListings() {
const d = this.db(), today = new Date().toISOString().slice(0, 10);
return Promise.all(d.listings.filter(l => l.status === 'approved').map(async l => {
const o = d.users.find(u => u.id === l.owner_id) || {};
return { ...l, photos: await Promise.all((l.photos || []).map(demoPhotoUrl)), video: l.video ? await demoPhotoUrl(l.video) : null, plan: l.plan ? await demoPhotoUrl(l.plan) : null, premium: !!(o.premium_until && o.premium_until >= today), owner_role: o.role, company: ['broker', 'developer'].includes(o.role) ? o.company : null, broker_license: o.role === 'broker' ? o.license_no : null };
}));
},
async allListings(status) { const d = this.db(); return d.listings.filter(l => !status || l.status === status).map(l => ({ ...l, owner: d.users.find(u => u.id === l.owner_id) || null })).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
async setListingStatus(id, status, reason) { const d = this.db(), l = d.listings.find(x => x.id === id); if (!l) return; l.status = status; l.reject_reason = status === 'rejected' ? (reason || '') : null; if (status === 'approved') l.approved_at = isoDay(Date.now()); this.save(d); },
async myCars() { const d = this.db(); return (d.cars || []).filter(c => c.owner_id === d.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
async saveCar(row) {
const d = this.db(), now = isoDay(Date.now()), me = this.user(); if (!me) throw new Error('not signed in'); d.cars = d.cars || [];
if (row.id) { const c = d.cars.find(x => x.id === row.id); if (!c || (c.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access'); Object.assign(c, row, { status: me.role === 'admin' ? (row.status || c.status) : 'pending', reject_reason: null, updated_at: now }); this.save(d); return c; }
const c = { ...row, id: d.seq++, owner_id: me.id, status: 'pending', created_at: now, updated_at: now }; d.cars.push(c); this.save(d); return c;
},
async removeCar(id) { const d = this.db(), c = (d.cars || []).find(x => x.id === id); if (c) { Object.assign(c, { status: 'removed', photos: [], video: null }); c.updated_at = isoDay(Date.now()); this.save(d); } },
async publicCars() {
const d = this.db(), today = new Date().toISOString().slice(0, 10);
return Promise.all((d.cars || []).filter(c => c.status === 'approved').map(async c => {
const o = d.users.find(u => u.id === c.owner_id) || {};
return { ...c, photos: await Promise.all((c.photos || []).map(demoPhotoUrl)), video: c.video ? await demoPhotoUrl(c.video) : null, premium: !!(o.premium_until && o.premium_until >= today), owner_role: o.role, company: ['dealer', 'broker', 'developer'].includes(o.role) ? o.company : null };
}));
},
async allCars(status) { const d = this.db(); return (d.cars || []).filter(c => !status || c.status === status).map(c => ({ ...c, owner: d.users.find(u => u.id === c.owner_id) || null })).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
async setCarStatus(id, status, reason) { const d = this.db(), c = (d.cars || []).find(x => x.id === id); if (!c) return; c.status = status; c.reject_reason = status === 'rejected' ? (reason || '') : null; if (status === 'approved') c.approved_at = isoDay(Date.now()); this.save(d); },
async myProjects() { const d = this.db(); return (d.projects || []).filter(p => p.owner_id === d.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
async saveProject(row) {
const d = this.db(), now = isoDay(Date.now()), me = this.user(); if (!me) throw new Error('not signed in'); d.projects = d.projects || [];
if (!['developer', 'admin'].includes(me.role)) throw new Error('developers only');
if (row.id) { const p = d.projects.find(x => x.id === row.id); if (!p || (p.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access'); Object.assign(p, row, { status: me.role === 'admin' ? (row.status || p.status) : 'pending', reject_reason: null, updated_at: now }); this.save(d); return p; }
const p = { ...row, id: d.seq++, owner_id: me.id, status: 'pending', created_at: now, updated_at: now }; d.projects.push(p); this.save(d); return p;
},
async removeProject(id) { const d = this.db(), p = (d.projects || []).find(x => x.id === id); if (p) { Object.assign(p, { status: 'removed', photos: [], video: null }); p.updated_at = isoDay(Date.now()); this.save(d); } },
async projectUnits(pid) { const d = this.db(); return (d.units || []).filter(u => u.project_id === pid); },
async saveUnits(pid, rows) {   // מחליף את רשימת הדירות של הפרויקט (מה שלא נשלח — נמחק)
const d = this.db(), me = this.user(), p = (d.projects || []).find(x => x.id === pid); if (!p || (p.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access');
const now = isoDay(Date.now()), was = new Map((d.units || []).filter(u => u.project_id === pid).map(u => [u.id, u.plan])); d.units = (d.units || []).filter(u => u.project_id !== pid);
if (p.status === 'approved' && me.role !== 'admin' && rows.some(r => r.plan && r.plan !== was.get(r.id))) p.status = 'pending';   // תוכנית חדשה עוברת אישור, כמו בשרת (034)
rows.forEach(r => d.units.push({ ...r, id: r.id || d.seq++, project_id: pid, updated_at: now })); this.save(d);
},
async setUnitStatus(id, status) { const d = this.db(), u = (d.units || []).find(x => x.id === id); if (u) { u.status = status; u.updated_at = isoDay(Date.now()); this.save(d); } },
async publicProjects() {
const d = this.db(), today = new Date().toISOString().slice(0, 10);
return Promise.all((d.projects || []).filter(p => p.status === 'approved').map(async p => {
const o = d.users.find(u => u.id === p.owner_id) || {};
return { ...p, photos: await Promise.all((p.photos || []).map(demoPhotoUrl)), company: o.company || o.full_name || '', company_image: o.store_image || null, video: p.video ? await demoPhotoUrl(p.video) : null, premium: !!(o.premium_until && o.premium_until >= today),
units: await Promise.all((d.units || []).filter(u => u.project_id === p.id).map(async u => ({ ...u, plan: u.plan ? await demoPhotoUrl(u.plan) : null }))) };
}));
},
async allProjects(status) { const d = this.db(); return (d.projects || []).filter(p => !status || p.status === status).map(p => ({ ...p, owner: d.users.find(u => u.id === p.owner_id) || null, unitCount: (d.units || []).filter(u => u.project_id === p.id).length, plans: (d.units || []).filter(u => u.project_id === p.id && u.plan) })).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
async setProjectStatus(id, status, reason) { const d = this.db(), p = (d.projects || []).find(x => x.id === id); if (!p) return; p.status = status; p.reject_reason = status === 'rejected' ? (reason || '') : null; if (status === 'approved') p.approved_at = isoDay(Date.now()); this.save(d); },
async sellerPhone(kind, id) {   // רק למודעה מאושרת, ורק אם המפרסם בחר להציג
const d = this.db(), t = { home: d.listings, car: d.cars || [], project: d.projects || [] }[kind] || [], r = t.find(x => String(x.id) === String(id));
if (!r || r.status !== 'approved' || r.show_phone === false) return null; const o = d.users.find(u => u.id === r.owner_id); return (o && o.phone) || null;
},
async startConversation(kind, item) {
const d = this.db(), me = this.user(); if (!me) throw new Error('not signed in'); item = +item;
const src = { home: d.listings, car: d.cars, project: d.projects }[kind] || [], it = src.find(x => x.id === item && x.status === 'approved'); if (!it) throw new Error('listing not found');
if (it.owner_id === me.id) throw new Error('own listing');
d.convs = d.convs || []; let c = d.convs.find(x => x.kind === kind && x.item_id === item && x.buyer_id === me.id);
if (!c) { const title = kind === 'home' ? `${it.street}, ${it.city}` : kind === 'car' ? `${it.make} ${it.model} ${it.year}` : it.name; c = { id: d.seq++, kind, item_id: item, title, buyer_id: me.id, seller_id: it.owner_id, created_at: new Date().toISOString() }; c.last_at = c.created_at; d.convs.push(c); this.save(d); }
return c.id;
},
async conversations() {
const d = this.db(), me = this.user(); if (!me) return [];
return (d.convs || []).filter(c => [c.buyer_id, c.seller_id].includes(me.id)).map(c => {
const o = d.users.find(u => u.id === (c.buyer_id === me.id ? c.seller_id : c.buyer_id)) || {}, ms = (d.msgs || []).filter(m => m.conversation_id === c.id);
return { ...c, other_name: o.company || o.full_name || 'משתמש', last: ms[ms.length - 1] || null, unread: ms.filter(m => m.sender_id !== me.id && !m.read_at).length, mine: c.seller_id === me.id ? 'seller' : 'buyer' };
}).sort((a, b) => b.last_at.localeCompare(a.last_at));
},
async messages(cid) { const d = this.db(); return (d.msgs || []).filter(m => m.conversation_id === cid); },
async sendMessage(cid, body) {
const d = this.db(), me = this.user(), c = (d.convs || []).find(x => x.id === cid); if (!c || ![c.buyer_id, c.seller_id].includes(me.id)) throw new Error('no access');
d.msgs = d.msgs || []; const now = new Date().toISOString(); d.msgs.push({ id: d.seq++, conversation_id: cid, sender_id: me.id, body: body.slice(0, 1000), created_at: now, read_at: null }); c.last_at = now; this.save(d);
},
async markRead(cid) { const d = this.db(), me = this.user(), now = new Date().toISOString(); (d.msgs || []).forEach(m => { if (m.conversation_id === cid && m.sender_id !== me.id && !m.read_at) m.read_at = now; }); this.save(d); },
async ads(all) { const d = this.db(); return all ? d.ads : d.ads.filter(adActiveRow); },
async saveAd(ad) { const d = this.db(); if (ad.id) { const a = d.ads.find(x => x.id === ad.id); Object.assign(a, ad); } else d.ads.push({ ...ad, id: d.seq++, created_at: isoDay(Date.now()) }); this.save(d); },
async deleteAd(id) { const d = this.db(); d.ads = d.ads.filter(a => a.id !== id); this.save(d); },
async leads() { try { return (JSON.parse(localStorage.getItem('nadlanplus_leads')) || []).map((r, i) => ({ id: i, type: r['סוג פנייה'] || r.form_type || '', data: r, handled: !!r._handled, created_at: r['נשלח'] || '' })).reverse(); } catch (e) { return []; } },
async markLead(id, handled) { const a = JSON.parse(localStorage.getItem('nadlanplus_leads') || '[]'); if (a[id]) { a[id]._handled = handled; localStorage.setItem('nadlanplus_leads', JSON.stringify(a)); } },
async addLead() { /* בהדגמה הפניות כבר נשמרות ב-submitLead */ },
async users() { const d = this.db(); return d.users.map(u => ({ ...u, subscription: (d.subs || {})[u.id] || null, fc: (d.fcs || {})[u.id] || null })); },
mySubscription() { const d = this.db(); return Promise.resolve((d.subs || {})[d.session] || null); },
_syncPremium(d, uid) {
const s = (d.subs || {})[uid], u = d.users.find(x => x.id === uid); if (!u) return;
u.premium_until = s && s.plan === 'pro' && s.status === 'trialing' ? s.trial_ends_at.slice(0, 10) : s && s.plan === 'pro' && ['active', 'past_due'].includes(s.status) ? s.current_period_end.slice(0, 10) : null;
},
async startTrial(plan) {
const d = this.db(); if (!d.session) throw new Error('not signed in'); d.subs = d.subs || {}; const cur = d.subs[d.session];
if (cur && (cur.trial_used || ['active', 'past_due'].includes(cur.status))) throw new Error('trial used');
d.subs[d.session] = { user_id: d.session, plan, status: 'trialing', trial_used: true, trial_ends_at: new Date(Date.now() + 14 * 864e5).toISOString(), current_period_end: null, cancel_at_period_end: false, created_at: new Date().toISOString() };
this._syncPremium(d, d.session); this.save(d); this.emit();
},
async cancelSubscription() { const d = this.db(), s = (d.subs || {})[d.session]; if (!s) return; if (s.status === 'trialing') s.status = 'canceled'; else s.cancel_at_period_end = true; this._syncPremium(d, d.session); this.save(d); this.emit(); },
async resumeSubscription() { const d = this.db(), s = (d.subs || {})[d.session]; if (s && ['active', 'past_due'].includes(s.status)) { s.cancel_at_period_end = false; this.save(d); this.emit(); } },
async myFc() { const d = this.db(); return (d.fcs || {})[d.session] || null; },
async demoPayFc() { const d = this.db(); d.fcs = d.fcs || {}; const cur = d.fcs[d.session], from = cur && new Date(cur.current_period_end) > new Date() ? new Date(cur.current_period_end) : new Date();
d.fcs[d.session] = { user_id: d.session, status: 'active', current_period_end: new Date(from.getTime() + 30 * 864e5).toISOString(), cancel_at_period_end: false, provider: 'demo' }; this.save(d); this.emit(); },
async startFcTrial(days) { const d = this.db(); d.fcs = d.fcs || {}; const c = d.fcs[d.session]; if (c && (c.trial_used || ['active', 'past_due'].includes(c.status))) throw new Error('trial used');
d.fcs[d.session] = { user_id: d.session, status: 'trialing', trial_used: true, current_period_end: new Date(Date.now() + days * 864e5).toISOString(), cancel_at_period_end: false }; this.save(d); this.emit(); },
async cancelFc() { const d = this.db(), s = (d.fcs || {})[d.session]; if (s) { if (s.status === 'trialing') s.status = 'canceled'; else s.cancel_at_period_end = true; this.save(d); this.emit(); } },
async resumeFc() { const d = this.db(), s = (d.fcs || {})[d.session]; if (s) { s.cancel_at_period_end = false; this.save(d); this.emit(); } },
async demoPay(plan) {   // הדגמה בלבד: מדמה תשלום מוצלח (בשרת האמיתי זה קורה רק מה-Webhook של חברת הסליקה)
const d = this.db(); d.subs = d.subs || {}; const s = d.subs[d.session] || { user_id: d.session, trial_used: true, created_at: new Date().toISOString() };
const from = s.status === 'trialing' && new Date(s.trial_ends_at) > new Date() ? new Date(s.trial_ends_at) : new Date();
Object.assign(s, { plan, status: 'active', current_period_end: new Date(from.getTime() + 30 * 864e5).toISOString(), cancel_at_period_end: false, provider: 'demo' });
d.subs[d.session] = s; this._syncPremium(d, d.session); this.save(d); this.emit();
},
async setUser(id, patch) { const d = this.db(), u = d.users.find(x => x.id === id); if (u) { Object.assign(u, patch); this.save(d); } }
};
const adActiveRow = a => a.approved && (!a.start_date || a.start_date <= new Date().toISOString().slice(0, 10)) && (!a.end_date || a.end_date >= new Date().toISOString().slice(0, 10));
const Live = {
mode: 'live', sb: null, session: null, prof: null, listeners: [],
async init() {
const { createClient } = await import(SB_CDN);
this.sb = createClient(CONFIG.supabase.url, CONFIG.supabase.key, { auth: { persistSession: true, detectSessionInUrl: false, flowType: 'implicit' } });   // אסימונים שבכתובת: OA
if (OA && OA.back && OA.at) OA.ok = await this.useTokens(OA.at, OA.rt).then(() => true, ex => { console.warn('כניסה עם Google', ex); return false; });
const { data } = await this.sb.auth.getSession(); this.session = data.session; await this.loadProfile();
this.sb.auth.onAuthStateChange(async (ev, s) => { this.session = s; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user()));
if (ev === 'SIGNED_IN' && sessionStorage.getItem('np_next')) setTimeout(() => { if (sessionStorage.getItem('np_next')) afterLogin(); }, 300); });   // החלון כבר המשיך? לא פעמיים
},
async loadProfile() {   // חידוש חיבור או תקלת רשת לא מוחקים פרופיל שכבר נטען
const id = this.session && this.session.user.id; if (!id) { this.prof = null; return; }
if (this.prof && this.prof.id !== id) this.prof = null;
const { data, error } = await this.sb.from('profiles').select('*').eq('id', id).maybeSingle();
if (!this.session || this.session.user.id !== id || (error && this.prof)) return;   // בינתיים התחלף משתמש, או שהבקשה נכשלה
this.prof = data ? { ...data, email: this.session.user.email } : null;
},
user() { return this.session ? (this.prof || { id: this.session.user.id, email: this.session.user.email, role: 'owner' }) : null; },
profile() { return this.user(); },
onChange(cb) { this.listeners.push(cb); },
async signIn(email, meta = {}) {
const { error } = await this.sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: this._back(), data: { role: meta.role || 'owner', full_name: meta.full_name || '' } } });
if (error) throw error; return { done: false, sent: true };
},
async signOut() { await this.sb.auth.signOut({ scope: 'local' }); },   // רק המכשיר הזה, וגם בלי רשת. ברירת המחדל של הספרייה מנתקת את כל המכשירים
_back() { return location.origin + location.pathname.replace(/[^/]*$/, ''); },   // בלי #: השרת מוסיף אחריו את האסימונים
async useTokens(access_token, refresh_token) { const { error } = await this.sb.auth.setSession({ access_token, refresh_token }); if (error) throw error; },
async signUp(email, password, meta = {}) {
const { data, error } = await this.sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: this._back(), data: { role: meta.role || 'owner', full_name: meta.full_name || '' } } });
if (error) throw error; if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('User already registered');
return { confirm: !data.session };
},
async signInPassword(email, password) { const { error } = await this.sb.auth.signInWithPassword({ email: email.trim(), password }); if (error) throw error; },
async resetPassword(email) { const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: this._back() }); if (error) throw error; },
async updatePassword(password) { const { error } = await this.sb.auth.updateUser({ password }); if (error) throw error; this.sb.auth.signOut({ scope: 'others' }).catch(() => { }); },   // מי שנכנס קודם במכשיר אחר מתנתק ממנו
async verifyLink(token_hash, type) { const { error } = await this.sb.auth.verifyOtp({ token_hash, type }); if (error) throw error; },
async signInGoogle(o = {}) {   // o.next / o.role — מה לעשות אחרי החזרה. העמוד שממנו יוצאים נשמר ב-np_back תחת מפתח אקראי, שחוזר בכתובת (ראו OA)
const drop = ['doc', 'open', 'gb', ...(o.next ? ['l', 'listing', 'car', 'prj', 'agency', 'agent', 'dealer'] : [])];   // בלי לפתוח שוב את החלון שממנו יצאו
const s = location.search.slice(1).split('&').filter(p => p && !drop.includes(p.split('=')[0])).join('&'), page = location.pathname + (s ? '?' + s : ''), k = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
localStorage.setItem('np_back', JSON.stringify({ ...gTries(), [k]: { t: Date.now(), u: page + location.hash, next: o.next || '', role: o.role || '', tab: o.tab || 'login' } }));
const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + page + (s ? '&' : '?') + 'gb=' + k, queryParams: { prompt: 'select_account' } } }); if (error) throw error;
},
async saveProfile(p) { const { data, error } = await this.sb.from('profiles').update(p).eq('id', this.session.user.id).select().single(); if (error) throw error; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user())); return data; },
async myListings() { const { data, error } = await this.sb.from('listings').select('*').eq('owner_id', this.session.user.id).order('updated_at', { ascending: false }); if (error) throw error; return data; },
async uploadPhotos(files, plan) {   // plan: תוכנית דירה — בלי עותק לתצוגה המקדימה
const out = [];
for (const f of files) {   // חבילה 4: שלושה גדלים (1600 / 800 / 400). הראשי נשמר במודעה, הקטנים לפי השם (_h-800 / _h-400)
const ext = f.type === 'image/webp' ? 'webp' : 'jpg', base = `${this.session.user.id}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}_h`;
const put = async (p, b) => { const { error } = await this.sb.storage.from('listing-photos').upload(p, b, { contentType: b.type || f.type, upsert: false }); if (error) throw error; };
await put(`${base}.${ext}`, f);
try {
const bm = await toBitmap(f), enc = async (w, jpg) => { const b = await encode(bm, w, jpg); return [`${base}-${w}.${b.type === 'image/webp' ? 'webp' : 'jpg'}`, b]; };
const small = await Promise.all([enc(800), enc(400), ...(!plan && ext === 'webp' ? [enc(800, true)] : [])]);   // _h-800.jpg: לתמונה של קישור ששותף (hosting/preview.mjs), כי לא כל אפליקציה מציגה WebP. נמחק עם השאר (phAll, queue_files)
if (bm.close) bm.close(); await Promise.all(small.map(([p, b]) => put(p, b)));
} catch (e) { console.warn('גדלים קטנים', e); }
out.push(this.sb.storage.from('listing-photos').getPublicUrl(`${base}.${ext}`).data.publicUrl);
}
return out;
},
async uploadVideo(f) {   // סרטון קצר ל-Reels: bucket נפרד (002_cars_reels.sql)
const ext = f.type === 'video/webm' ? 'webm' : f.type === 'video/quicktime' ? 'mov' : 'mp4', path = `${this.session.user.id}/${Date.now().toString(36)}.${ext}`;
const { error } = await this.sb.storage.from('listing-videos').upload(path, f, { contentType: f.type, upsert: false }); if (error) throw error;
return this.sb.storage.from('listing-videos').getPublicUrl(path).data.publicUrl;
},
_files(r) { return r ? [...(r.photos || []), r.video, r.plan].filter(Boolean) : []; },
async _rmFiles(urls) {
const by = {};
urls.flatMap(phAll).forEach(u => { const m = /\/storage\/v1\/object\/public\/(listing-photos|listing-videos)\/([^?#]+)/.exec(String(u)); if (m) (by[m[1]] = by[m[1]] || []).push(decodeURIComponent(m[2])); });
for (const [b, paths] of Object.entries(by)) { try { const { error } = await this.sb.storage.from(b).remove(paths); if (error) console.warn('ניקוי אחסון', error); } catch (e) { console.warn('ניקוי אחסון', e); } }
},
async _oldRow(table, id) { if (!id) return null; const { data } = await this.sb.from(table).select('*').eq('id', id).maybeSingle(); return data || null; },
async _afterSave(old, fields) { if (!old) return; const keep = new Set(this._files({ ...old, ...fields })); await this._rmFiles(this._files(old).filter(u => !keep.has(u))); },
async saveListing(row) {
const { id, status, owner, ...fields } = row, old = await this._oldRow('listings', id);
const q = id ? this.sb.from('listings').update(this.user().role === 'admin' ? (status ? { ...fields, status } : fields) : { ...fields, status: 'pending' }).eq('id', id) : this.sb.from('listings').insert(fields);
const { data, error } = await q.select().single(); if (error) throw error; await this._afterSave(old, fields); return data;
},
async removeListing(id) { const old = await this._oldRow('listings', id); await this._takeDown('listings', id, old); await this._rmFiles(this._files(old)); },
async _takeDown(table, id, old) {
const f = { status: 'removed' }; if (old) { f.photos = []; ['video', 'plan'].forEach(k => { if (old[k]) f[k] = null; }); }
const { error } = await this.sb.from(table).update(f).eq('id', id); if (error) throw error;
},
async publicListings() { const { data, error } = await this.sb.from('public_listings').select('*').order('approved_at', { ascending: false }).limit(500); if (error) throw error; return data; },
async allListings(status) { let q = this.sb.from('listings').select('*, owner:profiles(id, full_name, phone, role, company, license_no)').order('updated_at', { ascending: false }).limit(300); if (status) q = q.eq('status', status); const { data, error } = await q; if (error) throw error; return data; },
async setListingStatus(id, status, reason) { const { error } = await this.sb.from('listings').update({ status, reject_reason: status === 'rejected' ? reason || null : null }).eq('id', id); if (error) throw error; },
async myCars() { const { data, error } = await this.sb.from('car_listings').select('*').eq('owner_id', this.session.user.id).order('updated_at', { ascending: false }); if (error) throw error; return data; },
async saveCar(row) {
const { id, status, owner, ...fields } = row, old = await this._oldRow('car_listings', id);
const q = id ? this.sb.from('car_listings').update(this.user().role === 'admin' ? (status ? { ...fields, status } : fields) : { ...fields, status: 'pending' }).eq('id', id) : this.sb.from('car_listings').insert(fields);
const { data, error } = await q.select().single(); if (error) throw error; await this._afterSave(old, fields); return data;
},
async removeCar(id) { const old = await this._oldRow('car_listings', id); await this._takeDown('car_listings', id, old); await this._rmFiles(this._files(old)); },
async publicCars() { const { data, error } = await this.sb.from('public_car_listings').select('*').order('approved_at', { ascending: false }).limit(500); if (error) throw error; return data; },
async allCars(status) { let q = this.sb.from('car_listings').select('*, owner:profiles(id, full_name, phone, role, company, license_no)').order('updated_at', { ascending: false }).limit(300); if (status) q = q.eq('status', status); const { data, error } = await q; if (error) throw error; return data; },
async setCarStatus(id, status, reason) { const { error } = await this.sb.from('car_listings').update({ status, reject_reason: status === 'rejected' ? reason || null : null }).eq('id', id); if (error) throw error; },
async myProjects() { const { data, error } = await this.sb.from('projects').select('*').eq('owner_id', this.session.user.id).order('updated_at', { ascending: false }); if (error) throw error; return data; },
async saveProject(row) {
const { id, status, owner, unitCount, ...fields } = row, old = await this._oldRow('projects', id);
const q = id ? this.sb.from('projects').update(this.user().role === 'admin' ? (status ? { ...fields, status } : fields) : { ...fields, status: 'pending' }).eq('id', id) : this.sb.from('projects').insert(fields);
const { data, error } = await q.select().single(); if (error) throw error; await this._afterSave(old, fields); return data;
},
async removeProject(id) {
const old = await this._oldRow('projects', id), units = await this.projectUnits(id).catch(() => []);
const plans = units.map(u => u.plan).filter(Boolean);
await this._takeDown('projects', id, old);
if (plans.length) { const { error } = await this.sb.from('units').update({ plan: null }).eq('project_id', id); if (error) console.warn('תוכניות הדירות', error); }
await this._rmFiles([...this._files(old), ...plans]);
},
async projectUnits(pid) { const { data, error } = await this.sb.from('units').select('*').eq('project_id', pid); if (error) throw error; return data; },
async saveUnits(pid, rows) {
const oldPlans = (await this.projectUnits(pid).catch(() => [])).map(u => u.plan).filter(Boolean);
const keep = rows.filter(r => r.id).map(r => r.id);
let q = this.sb.from('units').delete().eq('project_id', pid); if (keep.length) q = q.not('id', 'in', `(${keep.join(',')})`);
const { error: e1 } = await q; if (e1) throw e1;
const upd = rows.filter(r => r.id), ins = rows.filter(r => !r.id).map(({ id, ...r }) => ({ ...r, project_id: pid }));
for (const { id, updated_at, project_id, ...r } of upd) { const { error } = await this.sb.from('units').update(r).eq('id', id); if (error) throw error; }   // id נוצר אוטומטית — לא שולחים אותו ב-upsert
if (ins.length) { const { error } = await this.sb.from('units').insert(ins); if (error) throw error; }
const now = new Set(rows.map(r => r.plan).filter(Boolean)); await this._rmFiles(oldPlans.filter(u => !now.has(u)));   // תוכניות של דירות שנמחקו/הוחלפו
},
async setUnitStatus(id, status) { const { error } = await this.sb.from('units').update({ status }).eq('id', id); if (error) throw error; },
async publicProjects() {
const [{ data: ps, error: e1 }, { data: us, error: e2 }] = await Promise.all([this.sb.from('public_projects').select('*').limit(200), this.sb.from('public_units').select('*').limit(5000)]);
if (e1) throw e1; if (e2) throw e2; return ps.map(p => ({ ...p, units: us.filter(u => u.project_id === p.id) }));
},
async allProjects(status) { let q = this.sb.from('projects').select('*, owner:profiles(id, full_name, phone, role, company), units(count), plans:units(plan)').not('plans.plan', 'is', null).order('updated_at', { ascending: false }).limit(200); if (status) q = q.eq('status', status); const { data, error } = await q; if (error) throw error; return data.map(p => ({ ...p, unitCount: (p.units && p.units[0] && p.units[0].count) || 0 })); },
async setProjectStatus(id, status, reason) { const { error } = await this.sb.from('projects').update({ status, reject_reason: status === 'rejected' ? reason || null : null }).eq('id', id); if (error) throw error; },
async sellerPhone(kind, id) { const { data, error } = await this.sb.rpc('listing_phone', { p_kind: kind, p_id: +id }); if (error) throw error; return data || null; },
async startConversation(kind, item) { const { data, error } = await this.sb.rpc('start_conversation', { p_kind: kind, p_item: +item }); if (error) throw error; return data; },
async conversations() {
const me = this.session && this.session.user.id; if (!me) return [];
const { data: cs, error } = await this.sb.from('conversations').select('*').order('last_at', { ascending: false }).limit(200); if (error) throw error;
if (!cs.length) return [];
const ids = cs.map(c => c.id);
const [{ data: names }, { data: ms }] = await Promise.all([this.sb.rpc('conversation_names', { cids: ids }), this.sb.from('messages').select('id, conversation_id, sender_id, body, created_at, read_at').in('conversation_id', ids).order('created_at', { ascending: true }).limit(3000)]);
return cs.map(c => { const m = (ms || []).filter(x => x.conversation_id === c.id);
return { ...c, other_name: ((names || []).find(n => n.id === c.id) || {}).other_name || 'משתמש', last: m[m.length - 1] || null, unread: m.filter(x => x.sender_id !== me && !x.read_at).length, mine: c.seller_id === me ? 'seller' : 'buyer' }; });
},
async messages(cid) { const { data, error } = await this.sb.from('messages').select('*').eq('conversation_id', cid).order('created_at', { ascending: true }).limit(500); if (error) throw error; return data; },
async sendMessage(cid, body) { const { error } = await this.sb.from('messages').insert({ conversation_id: cid, body: body.slice(0, 1000) }); if (error) throw error; },
async markRead(cid) { const { error } = await this.sb.from('messages').update({ read_at: new Date().toISOString() }).eq('conversation_id', cid).neq('sender_id', this.session.user.id).is('read_at', null); if (error) throw error; },
async ads(all) { const { data, error } = await this.sb.from('ads').select('*').order('created_at', { ascending: false }); if (error) throw error; return all ? data : data.filter(adActiveRow); },
async saveAd(ad) { const { id, created_at, ...f } = ad; const { error } = id ? await this.sb.from('ads').update(f).eq('id', id) : await this.sb.from('ads').insert(f); if (error) throw error; },
async deleteAd(id) { const { error } = await this.sb.from('ads').delete().eq('id', id); if (error) throw error; },
async leads() { const { data, error } = await this.sb.from('leads').select('*').order('created_at', { ascending: false }).limit(300); if (error) throw error; return data; },
async markLead(id, handled) { const { error } = await this.sb.from('leads').update({ handled }).eq('id', id); if (error) throw error; },
async addLead(type, data) { const { error } = await this.sb.from('leads').insert({ type, data }); if (error) throw error; },   // שגיאה = לא נשמר: הטופס מציג שגיאה ושומר את מה שהוקלד
async users() { const { data, error } = await this.sb.from('profiles').select('*, subscription:subscriptions(*), fc:fc_subscriptions(*)').order('created_at', { ascending: false }); if (error) throw error; return data.map(u => ({ ...u, subscription: Array.isArray(u.subscription) ? u.subscription[0] || null : u.subscription, fc: Array.isArray(u.fc) ? u.fc[0] || null : u.fc })); },
async myFc() { if (!this.session) return null; const { data, error } = await this.sb.from('fc_subscriptions').select('*').eq('user_id', this.session.user.id).maybeSingle(); if (error) throw error; return data; },
async startFcTrial() { const { error } = await this.sb.rpc('start_fc_trial'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
async cancelFc() { const { error } = await this.sb.rpc('cancel_fc'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
async resumeFc() { const { error } = await this.sb.rpc('resume_fc'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
async mySubscription() { if (!this.session) return null; const { data, error } = await this.sb.from('subscriptions').select('*').eq('user_id', this.session.user.id).maybeSingle(); if (error) throw error; return data; },
async startTrial(plan) { const { error } = await this.sb.rpc('start_trial', { p_plan: plan }); if (error) throw error; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user())); },
async cancelSubscription() { const { error } = await this.sb.rpc('cancel_subscription'); if (error) throw error; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user())); },
async resumeSubscription() { const { error } = await this.sb.rpc('resume_subscription'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
async setUser(id, patch) { const { error } = await this.sb.from('profiles').update(patch).eq('id', id); if (error) throw error; }
};
const UP_DONE = new WeakMap();
for (const E of [Live, Demo]) {
const vid = E.uploadVideo, ph = E.uploadPhotos;
E.uploadVideo = async function (f) { if (!UP_DONE.has(f)) UP_DONE.set(f, await vid.call(this, f)); return UP_DONE.get(f); };
E.uploadPhotos = async function (files, plan) { const out = []; for (const f of files) { if (!UP_DONE.has(f)) UP_DONE.set(f, (await ph.call(this, [f], plan))[0]); out.push(UP_DONE.get(f)); } return out; };
}
const SB_ON = !!(CONFIG.supabase && CONFIG.supabase.url && CONFIG.supabase.key) && !(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]demo\b/.test(location.search));
let SRV = SB_ON ? 'wait' : 'demo', srvWant = null, srvDone; const SRV_READY = new Promise(r => { srvDone = r; });
function whenServer(fn) {
if (SRV === 'up' || SRV === 'demo') { fn(); return; }
openDlg('html', { html: SRV === 'down' ? '<h3 id="dlgTitle">אין חיבור לשרת כרגע</h3><p class="tv-sub">כדי להיכנס, להירשם או לפרסם צריך חיבור.</p><p class="tv-sub">בדקו את החיבור לאינטרנט ונסו שוב.</p><button type="button" class="btn btn-primary btn-lg" data-srv-retry><i class="ti ti-refresh"></i>לנסות שוב</button>'
: '<h3 id="dlgTitle">מתחברים…</h3><p class="tv-sub srv-wait" role="status"><i class="ti ti-loader-2" aria-hidden="true"></i>עוד רגע ממשיכים.</p>' });
srvWant = SRV === 'wait' ? fn : null;
}
function srvGo() {   // החיבור מוכן (או נכשל): ממשיכים את מה שביקשו, אם החלון עוד פתוח
const fn = srvWant; srvWant = null; if (!fn || !dlg.open || !$('.srv-wait', dlgBody)) return;
dlg.addEventListener('close', () => setTimeout(() => whenServer(fn), 0), { once: true }); closeDlg();
}
document.addEventListener('click', e => { if (e.target.closest('[data-srv-retry]')) location.reload(); });
let Backend = Demo;
const backendLive = () => Backend.mode === 'live';
function noTags(r) {
const o = {}, c = v => typeof v === 'string' ? v.replace(/[<>]/g, '') : v;
for (const k in r) o[k] = k === 'description' ? r[k] : Array.isArray(r[k]) && k === 'tags' ? r[k].map(c) : c(r[k]);
return o;
}
function toSiteListing(r) {
r = noTags(r);
const c = CITY_CENTER[r.city] || [32.0853, 34.7818], h = (Number(String(r.id).replace(/\D/g, '')) || 1) * 2654435761 % 1000 / 1000;
const mode = r.mode, rent = mode === 'rent' || (mode === 'commercial' && r.sub === 'rent');
return { id: 'u' + r.id, user: true, mode, sub: mode === 'commercial' ? (r.sub || 'rent') : mode === 'business' ? 'sale' : undefined, kind: r.kind || undefined, unit: rent ? 'month' : undefined,
street: r.street, hood: r.hood || r.city, community: r.community || '', city: r.city, price: r.price, rooms: r.rooms != null ? +r.rooms : 0, sqm: r.sqm || 0, floor: r.floor != null ? r.floor : 0,
days: daysAgo(r.updated_at || r.approved_at), bumpAt: bumpTime(r), tags: r.tags || [], match: null, photos: (r.photos || []).filter(Boolean), video: r.video || null, plan: r.plan || null, description: r.description || '', demand: 50, deal: 0,
premium: r.premium ? 1 : 0, company: r.company || '', broker_license: r.broker_license || '', owner_role: r.owner_role || '',
...(r.lat != null && r.lng != null ? { lat: +r.lat, lng: +r.lng, approx: !r.loc_exact, locArea: !r.loc_exact } : { lat: c[0] + (h - .5) * .012, lng: c[1] + (((h * 7) % 1) - .5) * .012, approx: true }) };   // המיקום שהמפרסם סימן; בלי — משוער לפי מרכז העיר
}
async function loadUserListings() {
try {
const rows = await Backend.publicListings();
for (let i = LISTINGS.length - 1; i >= 0; i--) if (LISTINGS[i].user) LISTINGS.splice(i, 1);
rows.forEach(r => LISTINGS.push(toSiteListing(r)));
renderAll(); if (typeof renderHomeFeed === 'function') renderHomeFeed();
dispatchEvent(new Event('np:listings'));
} catch (e) { console.warn('טעינת מודעות משתמשים נכשלה', e); }
}
const CAR_COLORS = ['#C9CED6', '#2F3A4A', '#7A1F2B', '#3D6E8C', '#55606E', '#F2F2F0'];
function toSiteCar(r) {
r = noTags(r);
const n = Number(r.id) || 1;
return { id: 'uc' + r.id, user: true, make: r.make, model: r.model, year: r.year, hand: r.hand != null ? r.hand : 1, km: r.km || 0, price: r.price, city: r.city,
body: r.body || 'family', fuel: r.fuel || '', gear: r.gear || '', plate: r.plate || '', description: r.description || '', color: CAR_COLORS[n % CAR_COLORS.length],
days: daysAgo(r.updated_at || r.approved_at), bumpAt: bumpTime(r), premium: r.premium ? 1 : 0, photos: (r.photos || []).filter(Boolean), video: r.video || null,
company: r.company || '', owner_role: r.owner_role || '' };
}
async function loadUserCars() {
if (typeof CAR_LISTINGS === 'undefined') return;
try {
const rows = await Backend.publicCars();
for (let i = CAR_LISTINGS.length - 1; i >= 0; i--) if (CAR_LISTINGS[i].user) CAR_LISTINGS.splice(i, 1);
rows.forEach(r => CAR_LISTINGS.push(toSiteCar(r)));
if (typeof renderCars === 'function') renderCars();
dispatchEvent(new Event('np:cars'));
} catch (e) { console.warn('טעינת מודעות רכב נכשלה', e); }
}
async function initBackend() {
let down = false;
if (SB_ON) {
try { await Live.init(); Backend = Live; Demo.listeners.forEach(cb => Live.listeners.push(cb)); }   // מאזינים שנרשמו לפני ההחלפה (הודעות, כונס)
catch (e) { console.warn('Supabase לא נטען', e); down = true; HF.down = !DEMO_MODE; setTimeout(() => toast('אין חיבור לשרת כרגע. בדקו את החיבור לאינטרנט ורעננו את הדף.'), 800); }
}
const lists = (async () => {
await loadUserListings(); loadUserCars(); if (typeof loadProjects === 'function') loadProjects();
if (typeof loadAds === 'function') loadAds();
})();
await Promise.race([lists, new Promise(r => setTimeout(r, 4000))]);   // המודעות קודם (אחרי כניסה אפשר לחזור להודעה על מודעה), אבל שרת איטי לא מעכב את הכניסה
if (SB_ON) SRV = down ? 'down' : 'up';
if (typeof initAccount === 'function') initAccount();
srvDone(); srvGo();
await lists;
}
VIEWS.account = 'החשבון שלי'; VIEWS.admin = 'ניהול האתר';
let ACC = { editing: null, newPhotos: [], keptPhotos: [] };
function afterLogin(o = {}) {
closeDlg(); toast('נכנסת בהצלחה');
const n = o.next || sessionStorage.getItem('np_next'); sessionStorage.removeItem('np_next');
if (n === 'new' || n === 'car') { openEditorAfterRender(n === 'car' ? 'car' : 'home'); return; }
goTo('account'); if (!n) return; if (n === 'project') setTimeout(() => startProjectPublish(), 300);
if (n === 'fc') setTimeout(() => { goTo('foreclosure'); openFcSubscribe(); }, 300); if (n.startsWith('msg:')) { const [, k, id] = n.split(':'); setTimeout(() => startChat(k, id), 300); }
}
const AUTH_ERR = ex => { const m = [ex && ex.message, ex && ex.code, ex && ex.status].join(' '); return /invalid login|invalid_credentials|wrong password/i.test(m) ? 'המייל או הסיסמה לא נכונים. עוד אין לך חשבון? עברו ללשונית "הרשמה" למעלה.' : /already registered|already exists|user_already/i.test(m) ? 'כבר יש חשבון עם המייל הזה. עברו ל"כניסה", ואם אין לכם סיסמה — "שכחתי סיסמה".' : /email.not.confirmed/i.test(m) ? 'צריך לאשר את המייל קודם — בדקו את תיבת הדואר (גם בספאם).' : /failed to fetch|load failed|networkerror/i.test(m) ? 'בדקו את החיבור לאינטרנט ונסו שוב.' : /rate|429|too many|security purposes/i.test(m) ? 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.' : /different from the old|same_password/i.test(m) ? 'זאת הסיסמה הקודמת שלכם. בחרו סיסמה אחרת.' : /at least \d+ char/i.test(m) ? 'הסיסמה צריכה להיות לפחות 8 תווים.' : /weak|pwned|easy to guess/i.test(m) ? 'הסיסמה הזאת קלה לניחוש או הופיעה בדליפת מידע. בחרו סיסמה אחרת.' : /password/i.test(m) ? 'הסיסמה צריכה להיות לפחות 8 תווים.' : 'משהו השתבש. נסו שוב.'; };
const pwField = (name, label, ac) => `<label class="pw-wrap">${label}<span class="pw-box"><input type="password" name="${name}" required minlength="8" maxlength="72" autocomplete="${ac}" dir="ltr"><button type="button" class="pw-eye" data-pw-eye aria-label="הצגת הסיסמה"><i class="ti ti-eye"></i></button></span></label>`;
function googleBtnHTML() {
if (!(CONFIG.supabase && CONFIG.supabase.google) && backendLive()) return '';
return `<button type="button" class="btn btn-lg g-btn" data-google><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>המשך עם Google</button>
<p class="g-terms">בהמשך עם Google מאשרים את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a></p>
<div class="auth-or"><span>או עם מייל וסיסמה</span></div>`;
}
let AUTH_O = {};   // מה ביקשו כשחלון הכניסה נפתח (next, role): עובר גם ללשונית השנייה וגם ל-Google
function openAuth(o = {}, mode = 'login') {
if (SRV === 'wait' || SRV === 'down') { whenServer(() => { if (!Backend.user()) openAuth(o, mode); else if (o.next) afterLogin(o); }); return; }
const demo = !backendLive(), role = o.role || 'owner', signup = mode === 'signup';
AUTH_O = o; if (o.next) sessionStorage.setItem('np_next', o.next); else sessionStorage.removeItem('np_next');
const html = `<h3 id="dlgTitle">${o.title || (signup ? 'הרשמה ל-NexIL' : 'כניסה ל-NexIL')}</h3>
<div class="auth-tabs" role="tablist"><button type="button" role="tab" data-auth-mode="login" aria-selected="${!signup}">כניסה</button><button type="button" role="tab" data-auth-mode="signup" aria-selected="${signup}">הרשמה</button></div>
${demo ? '<p class="tv-sub">גרסת הדגמה: הנתונים נשמרים רק בדפדפן הזה.</p>' : ''}
${googleBtnHTML()}
<form id="authForm" novalidate>
${signup ? '<label>שם מלא *<input type="text" name="full_name" required autocomplete="name" maxlength="80"></label>' : ''}
<label>אימייל *<input type="email" name="email" required autocomplete="email" dir="ltr" maxlength="120"></label>
${pwField('password', signup ? 'סיסמה (לפחות 8 תווים) *' : 'סיסמה *', signup ? 'new-password' : 'current-password')}
${signup ? `<fieldset class="role-pick"><legend>אני…</legend>${['owner', 'broker', 'developer', 'dealer'].map(r => `<label class="opt"><input type="radio" name="role" value="${r}"${r === role ? ' checked' : ''}><span>${r === 'owner' ? 'בעל נכס / מחפש דירה' : ROLE_LABEL[r]}</span></label>`).join('')}</fieldset>
<label class="opt"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>` : `<div class="auth-row"><label class="opt"><input type="checkbox" name="remember" checked><span>זכור אותי</span></label><button type="button" class="link-btn auth-forgot" data-forgot>שכחתי סיסמה</button></div>
<p class="tv-hint auth-keep" role="status" hidden>הכניסה תסתיים כשתסגרו את הדפדפן. מתאים למחשב משותף.</p>`}
${demo ? '<label class="opt demo-admin"><input type="checkbox" name="admin"><span>כניסה כמנהל האתר (הדגמה בלבד)</span></label>' : ''}
<div class="form-err" role="alert"${o.err ? '' : ' hidden'}>${o.err || ''}</div>
<button class="btn btn-primary btn-lg" type="submit"><i class="ti ${signup ? 'ti-user-plus' : 'ti-login-2'}"></i>${signup ? 'הרשמה' : 'כניסה'}</button></form>`;
openDlg('html', { html, after: () => {
const f = $('#authForm'), valid = bindValidation(f), keep = f.elements.remember;
if (keep) keep.addEventListener('change', () => { $('.auth-keep', f).hidden = keep.checked; });
f.addEventListener('submit', async e => {
e.preventDefault(); const err = $('.form-err', f); err.hidden = true;
if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
const fd = Object.fromEntries(new FormData(f)), b = $('button[type=submit]', f); b.disabled = true;
try {
KEEP.set(signup || !!fd.remember);
if (signup) {
const r = await Backend.signUp(fd.email, fd.password, { role: fd.role, full_name: fd.full_name, admin: !!fd.admin });
if (r.confirm) { f.outerHTML = `<div class="ok" role="status">כמעט סיימנו: שלחנו מייל אישור ל-<b dir="ltr">${escH(fd.email)}</b>. לוחצים על הקישור במייל (בדקו גם בספאם), ואז נכנסים עם המייל והסיסמה.</div>`; return; }
} else await Backend.signInPassword(fd.email, fd.password, { admin: !!fd.admin });
afterLogin(o);
} catch (ex) { console.warn(ex); b.disabled = false; err.textContent = AUTH_ERR(ex); err.hidden = false; }
});
} });
}
dlg.addEventListener('close', () => setTimeout(() => { if (!dlg.open && !Backend.user()) sessionStorage.removeItem('np_next'); }, 0));
function handleEmailLink() {
const m = location.hash.match(/^#confirm\?(.+)$/); if (!m) return false;
const q = new URLSearchParams(m[1]), token = q.get('token_hash'), type = q.get('type') || 'email';
history.replaceState(null, '', location.pathname + location.search + '#account');
route('account', false); if (typeof renderAccount === 'function') renderAccount();
if (token && backendLive()) confirmDlg(type, () => Backend.verifyLink(token, type));
return true;
}
const LINK_ERR = 'הקישור כבר נוצל או פג תוקף. אפשר להיכנס עם המייל והסיסמה, או לבקש קישור חדש ב"שכחתי סיסמה".';
function confirmDlg(type, verify) {
const recovery = type === 'recovery';
openDlg('html', { html: `<h3 id="dlgTitle">${recovery ? 'בחירת סיסמה חדשה' : type === 'email_change' ? 'אישור המייל החדש' : 'אישור ההרשמה'}</h3><p class="tv-sub">לחצו כדי להמשיך.</p><div class="form-err" role="alert" hidden></div>
<button class="btn btn-primary btn-lg" data-verify-link><i class="ti ti-circle-check"></i>${recovery ? 'המשך לבחירת סיסמה' : 'אישור'}</button>`, after() {
$('[data-verify-link]').addEventListener('click', async e => {
const b = e.currentTarget, err = $('#dlgBody .form-err'); b.disabled = true;
try { await verify(); if (recovery) openNewPassword(); else { closeDlg(); toast(type === 'email_change' ? 'המייל עודכן' : 'המייל אושר — נכנסת לחשבון'); goTo('account'); } }
catch (ex) { console.warn(ex); b.disabled = false; err.textContent = /failed to fetch|load failed|networkerror/i.test(ex.message) ? AUTH_ERR(ex) : LINK_ERR; err.hidden = false; }
});
} });
}
async function backFromLogin() {
const b = OA.back, u = Backend.user();
if (!b && OA.at && OA.type && backendLive()) { confirmDlg(OA.type, () => Backend.useTokens(OA.at, OA.rt)); return; }
if (!OA.ok) {
const err = OA.google ? 'הכניסה עם Google לא הושלמה. אפשר לנסות שוב, או להיכנס עם מייל וסיסמה.' : LINK_ERR;
if (u) toast(err); else openAuth({ next: b && b.next || undefined, role: b && b.role || undefined, err }, b && b.tab === 'signup' ? 'signup' : 'login'); return;
}
if (u && u.role === 'owner' && ['broker', 'developer', 'dealer'].includes(b.role) && Date.now() - Date.parse(u.created_at) < 15 * 60e3) await Backend.saveProfile({ role: b.role }).catch(ex => console.warn('סוג החשבון', ex));
if (b.next) afterLogin({ next: b.next }); else toast('נכנסת בהצלחה');
}
function openForgot() {
openDlg('html', { html: `<h3 id="dlgTitle">איפוס סיסמה</h3><p class="tv-sub">נשלח קישור לבחירת סיסמה חדשה.</p>
<form id="forgotForm" novalidate><label>אימייל *<input type="email" name="email" required dir="ltr" autocomplete="email"></label><div class="form-err" role="alert" hidden></div>
<button class="btn btn-primary btn-lg" type="submit">שליחת קישור</button></form>`, after() {
const f = $('#forgotForm'), valid = bindValidation(f);
f.addEventListener('submit', async e => { e.preventDefault(); if (!valid()) return; const err = $('.form-err', f);
try { await Backend.resetPassword(f.email.value.trim()); f.outerHTML = '<div class="ok" role="status">אם יש חשבון עם המייל הזה, שלחנו אליו קישור לבחירת סיסמה חדשה (בדקו גם בספאם).</div>'; }
catch (ex) { err.textContent = AUTH_ERR(ex); err.hidden = false; } });
} });
}
function openNewPassword() {
openDlg('html', { html: `<h3 id="dlgTitle">בחירת סיסמה חדשה</h3><form id="newPwForm" novalidate><input type="text" autocomplete="username" value="${escH((Backend.user() || {}).email || '')}" hidden>${pwField('password', 'סיסמה חדשה (לפחות 8 תווים) *', 'new-password')}<div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit">שמירה</button></form>`, after() {
const f = $('#newPwForm'), valid = bindValidation(f);
f.addEventListener('submit', async e => { e.preventDefault(); if (!valid()) return; const err = $('.form-err', f);
try { await Backend.updatePassword(f.password.value); closeDlg(); toast('הסיסמה עודכנה'); goTo('top'); } catch (ex) { err.textContent = AUTH_ERR(ex); err.hidden = false; } });
} });
}
function openEditorAfterRender(kind) { ACC.kind = kind; (kind === 'car' ? openCarEditor : openEditor)(); }   // חלון צף מעל העמוד הנוכחי (חבילה 3ב)
function needProfile() { toast('לפני פרסום משלימים פרופיל: שם וטלפון'); if (curView !== 'account') goTo('account'); setTimeout(() => $('#profForm input')?.focus(), 400); }
function startCarPublish() { if (SRV === 'wait' || SRV === 'down') whenServer(startCarPublish); else if (Backend.user()) openEditorAfterRender('car'); else openAuth({ title: 'פרסום רכב — קודם נכנסים', next: 'car', role: 'owner' }); }
function startPublish() { if (SRV === 'wait' || SRV === 'down') whenServer(startPublish); else if (Backend.user()) openEditorAfterRender('home'); else openAuth({ title: 'פרסום נכס — קודם נכנסים', next: 'new' }); }
const profileIncomplete = u => !u.full_name || !u.phone || (u.role === 'broker' && !u.license_no);
const premiumActive = u => u && u.premium_until && u.premium_until >= new Date().toISOString().slice(0, 10);
const accUserKey = () => JSON.stringify(Backend.user() || null, (k, v) => k === 'bump_credits' ? undefined : v);   // יתרת ההקפצות מתעדכנת לבד (renderBumpUI)
const formDirty = r => $$('input,textarea,select', r).some(e => e.matches('[type=checkbox],[type=radio]') ? e.checked !== e.defaultChecked
: e.matches('select') ? e.selectedIndex !== Math.max(0, [...e.options].findIndex(o => o.defaultSelected)) : e.value !== e.defaultValue);
function viewBusy(sel) {
const r = $(sel), a = document.activeElement; if (!r) return false;
return scrollY > 160 || !!document.querySelector('dialog[open]') || (!!a && a !== document.body && r.contains(a))
|| formDirty(r);
}
const MY_ADS_KEY = 'nadlanplus_myads';   // מספרי המודעות שלי — דף הנחיתה (p/) לא סופר בהן צפיות שלי גם כשהאסימון השמור פג
async function renderAccount(quiet) {   // quiet === true: רענון אוטומטי של אותו משתמש
const root = $('#accountRoot'); if (!root) return;
const u = Backend.user(); ACC.key = accUserKey();
const seq = ACC.seq = (ACC.seq || 0) + 1, stale = () => seq !== ACC.seq;   // רינדור חדש התחיל (או יציאה מהחשבון) — הישן עוצר, בלי לוחות כפולים. ACC.done: הציור האחרון שהסתיים
if (!u) {
ACC.done = seq;
try { localStorage.removeItem(MY_ADS_KEY); } catch (e) { /* ignore */ }
root.innerHTML = `<div class="page-head"><h1>החשבון שלי</h1><p class="lead">בעלי נכסים, מתווכים ויזמים: מפרסמים נכסים, עוקבים אחרי הסטטוס ומעדכנים בכל רגע.</p></div>
<div class="acc-empty panel"><i class="ti ti-user-circle"></i><p>כדי לפרסם נכס צריך להיכנס. ההרשמה בחינם ולוקחת חצי דקה.</p><button class="btn btn-primary btn-lg" data-auth><i class="ti ti-login-2"></i>כניסה או הרשמה</button></div>`;
return;
}
let failed = false; const none = () => { failed = true; return []; };
const homes = await Backend.myListings().catch(none), cars = Backend.myCars ? await Backend.myCars().catch(none) : [];
if (stale()) return;
if (quiet === true && (failed || viewBusy('#accountRoot'))) { ACC.done = seq; return; }   // התחילו להקליד בזמן הטעינה, או שהרשת נפלה: מה שמוצג נשאר
if (Backend.mode === 'live' && !failed) try { localStorage.setItem(MY_ADS_KEY, JSON.stringify({ u: u.id, ids: [...homes.map(l => 'home' + l.id), ...cars.map(c => 'car' + c.id)] })); } catch (e) { /* ignore */ }
const list = [...homes.map(l => ({ ...l, _k: 'home' })), ...cars.map(c => ({ ...c, _k: 'car' }))].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
root.innerHTML = `<div class="page-head acc-head"><div><h1>שלום${u.full_name ? ', ' + escH(u.full_name.split(' ')[0]) : ''}</h1>
<p class="lead"><span class="role-tag">${ROLE_LABEL[u.role] || ''}</span>${premiumActive(u) ? `<span class="prem-tag static"><i class="ti ti-crown"></i>פרימיום עד ${new Date(u.premium_until).toLocaleDateString(LOCALE)}</span>` : ''} <span dir="ltr" class="acc-mail">${escH(u.email || '')}</span></p></div>
<div class="acc-actions">${u.role === 'admin' ? '<a class="btn btn-line" href="#admin"><i class="ti ti-shield-check"></i>ניהול האתר</a>' : ''}<button class="btn btn-primary" data-new-listing><i class="ti ti-home-plus"></i>מודעת נכס</button><button class="btn btn-primary" data-new-car><i class="ti ti-car"></i>מודעת רכב</button><button class="btn btn-line" data-signout><i class="ti ti-logout"></i>יציאה</button></div></div>
${backendLive() ? '' : '<p class="demo-note"><i class="ti ti-info-circle"></i>גרסת הדגמה: החשבון והמודעות נשמרים רק בדפדפן הזה. כשיחובר השרת הם יישמרו באמת.</p>'}
${profileIncomplete(u) ? `<div class="panel acc-warn"><b><i class="ti ti-alert-circle"></i>השלימו את הפרופיל לפני פרסום</b>${u.role === 'broker' ? '<span>למתווך חובה מספר רישיון תיווך — הוא יופיע במודעות, כפי שהחוק דורש.</span>' : ''}</div>` : ''}
<div class="acc-grid">
<section class="panel"><h2 class="acc-h2">המודעות שלי <small>${list.length}</small></h2>
${list.length ? `<div class="acc-list">${list.map(x => x._k === 'car' ? carRowHTML(x) : accRowHTML(x)).join('')}</div>` : '<p class="tv-hint">עוד אין מודעות. לחצו "מודעת נכס" או "מודעת רכב" כדי לפרסם.</p>'}
<div id="lstEditor"></div></section>
<aside class="panel"><h2 class="acc-h2">הפרופיל שלי</h2>${profileFormHTML(u)}
${pricingOn() && ['broker', 'developer'].includes(u.role) && !premiumActive(u) ? '<div class="acc-prem"><b><i class="ti ti-crown"></i>פרימיום</b><span>מודעות מודגשות בראש האתר ובראש הרשימה.</span><a class="btn btn-line" href="#pro">פרטים ומחירים</a></div>' : ''}</aside>
</div>`;
if (typeof renderMyProjects === 'function') await renderMyProjects(root); if (stale()) return;
if (typeof renderMyMessages === 'function') await renderMyMessages(root); if (stale()) return;
if (typeof renderMyOffers === 'function') await renderMyOffers(root); if (stale()) return;
if (typeof renderBizArea === 'function') await renderBizArea(root); if (stale()) return;
if (typeof renderBumpUI === 'function') await renderBumpUI(root); if (stale()) return;
if (typeof renderMySubscription === 'function') await renderMySubscription(root); if (stale()) return;
['#myMessages', '#mySub', '#myFc', '.prj-acc'].forEach(s => { const els = root.querySelectorAll(s); for (let i = 0; i < els.length - 1; i++) els[i].remove(); });   // ליתר ביטחון
bindProfileForm(); hydrateThumbs(root); ACC.done = seq;
}
function accRowHTML(l) {
const ph = (l.photos || [])[0];
return `<article class="acc-row" data-lid="${l.id}"><div class="acc-ph">${ph ? `<img data-ph="${escH(ph)}" alt="">` : '<i class="ti ti-photo"></i>'}</div>
<div class="acc-main"><b>${escH(l.street)}, ${escH(l.city)}</b><span>${l.mode === 'rent' || l.sub === 'rent' ? fmtPrice(l.price) + ' לחודש' : short(l.price)}${l.rooms ? ' · ' + l.rooms + ' חד׳' : ''}${l.sqm ? ' · ' + l.sqm + ' מ״ר' : ''}</span>
<span class="st st-${l.status}">${STATUS_LABEL[l.status]}</span>${l.status === 'rejected' && l.reject_reason ? `<small class="tv-err">סיבה: ${escH(l.reject_reason)}</small>` : ''}</div>
<div class="acc-btns">${l.status === 'approved' ? `<button class="tl" data-view-listing="u${l.id}"><i class="ti ti-eye"></i>צפייה</button>` : ''}${l.status !== 'removed' ? `<button class="tl" data-edit-listing="${l.id}"><i class="ti ti-pencil"></i>עריכה</button><button class="tl" data-remove-listing="${l.id}"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : `<button class="tl" data-edit-listing="${l.id}"><i class="ti ti-refresh"></i>פרסום מחדש</button>`}</div></article>`;
}
async function hydrateThumbs(root) { for (const im of $$('img[data-ph]', root)) im.src = await demoPhotoUrl(im.dataset.ph); for (const v of $$('video[data-vid]', root)) v.src = await demoPhotoUrl(v.dataset.vid); }
function profileFormHTML(u) {
return `<form id="profForm" class="adv-form" novalidate>
<label><span>שם מלא *</span><input name="full_name" required maxlength="80" value="${escH(u.full_name || '')}" autocomplete="name"></label>
<label><span>טלפון *</span><input name="phone" type="tel" required dir="ltr" inputmode="tel" value="${escH(u.phone || '')}" autocomplete="tel"></label>
<label><span>אני</span><select name="role">${u.role === 'admin' ? '<option value="admin" selected>מנהל האתר</option>' /* בלי אפשרויות אחרות: בחירה אחרת הייתה מוחקת את הרשאת המנהל */ : ['owner', 'broker', 'developer', 'dealer'].map(r => `<option value="${r}"${u.role === r ? ' selected' : ''}>${ROLE_LABEL[r]}</option>`).join('')}</select></label>
<label class="f-company"><span>משרד / חברה</span><input name="company" maxlength="80" value="${escH(u.company || '')}" autocomplete="organization"></label>
<label class="f-license"><span>מספר רישיון תיווך *</span><input name="license_no" maxlength="20" dir="ltr" value="${escH(u.license_no || '')}"></label>
<label class="chk"><input type="checkbox" name="email_alerts"${u.email_alerts === false ? '' : ' checked'}><span>מייל כשמגיעה אליי הודעה חדשה באתר (בלי תוכן ההודעה, לכל היותר פעם ברבע שעה לשיחה)</span></label>
<div class="form-err" role="alert" hidden></div><button class="btn btn-primary" type="submit"><i class="ti ti-device-floppy"></i>שמירה</button></form>`;
}
function bindProfileForm() {
const f = $('#profForm'); if (!f) return;
const sync = () => { const r = f.role.value; $('.f-license', f).hidden = r !== 'broker'; f.license_no.required = r === 'broker'; $('.f-company', f).hidden = r === 'owner'; $('.f-company span', f).textContent = r === 'dealer' ? 'שם הסוכנות / המגרש' : 'משרד / חברה'; };
sync(); f.role.addEventListener('change', sync); const valid = bindValidation(f);
f.addEventListener('submit', async e => {
e.preventDefault(); sync(); if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
const fd = Object.fromEntries(new FormData(f)); fd.email_alerts = !!fd.email_alerts; if (fd.role !== 'broker') fd.license_no = null; if (fd.role === 'owner') fd.company = null;
try { await Backend.saveProfile(fd); toast('הפרופיל נשמר'); renderAccount(); } catch (ex) { const er = $('.form-err', f); er.textContent = 'השמירה נכשלה. נסו שוב.'; er.hidden = false; }
});
}
async function openEditor(id) {
const u = Backend.user(); if (!u) { startPublish(); return; } if (profileIncomplete(u)) { needProfile(); return; } if (!closePrjForm()) return;
const l = id ? (await Backend.myListings()).find(x => String(x.id) === String(id)) : null;
const box = pubOpen(l ? 'עריכת מודעה' : 'פרסום נכס', 'home');
ACC.kind = 'home'; ACC.editing = id || 'new'; ACC.newPhotos = []; ACC.keptPhotos = l ? [...(l.photos || [])] : []; ACC.video = l && l.video || null; ACC.newVideo = null; ACC.plan = l && l.plan || null; ACC.newPlan = null;
const v = (k, d = '') => escH(l && l[k] != null ? l[k] : d), mode = l ? l.mode : 'buy', cityKnown = !l || CITY_CENTER[l.city];
const MODE_IC = { buy: 'ti-home-dollar', rent: 'ti-key', commercial: 'ti-building-store', business: 'ti-briefcase' };
box.innerHTML = `<form id="lstForm" class="adv-form adv-req lst-form pub-form" novalidate>
${l && l.status === 'approved' ? '<p class="demo-note"><i class="ti ti-info-circle"></i>המודעה באוויר. אחרי שמירה היא תחזור לבדיקה קצרה לפני שהשינויים יופיעו.</p>' : ''}
<section class="pub-step" data-title="סוג עסקה ונכס">
<fieldset><legend>מה מפרסמים?</legend><div class="pub-tiles mode-tiles">${[['buy', 'מכירה'], ['rent', 'השכרה'], ['commercial', 'מסחרי'], ['business', 'עסק למכירה']].map(([k, t]) => `<label class="tile"><input type="radio" name="mode" value="${k}"${mode === k ? ' checked' : ''}><span><i class="ti ${MODE_IC[k]}" aria-hidden="true"></i>${t}</span></label>`).join('')}</div>
<label class="f-com"><span>עסקה</span><select name="sub"><option value="rent"${l && l.sub === 'rent' ? ' selected' : ''}>השכרה</option><option value="sale"${l && l.sub === 'sale' ? ' selected' : ''}>מכירה</option></select></label></fieldset>
<fieldset><legend class="f-kind-lab">סוג נכס</legend><div class="pub-tiles kind-tiles" id="kindTiles" data-cur="${escH(l && l.kind || '')}" role="radiogroup"></div></fieldset></section>
<section class="pub-step" data-title="מיקום" hidden>
<fieldset><legend>איפה הנכס?</legend><p class="pub-help">כותבים עיר ורחוב, והמפה עוברת למקום. אפשר לגרור את הסיכה בדיוק על הבניין.</p>
<div class="adv-2"><label><span>עיר או יישוב *</span><input name="citySel" required maxlength="40" data-ac="city" data-strict value="${v('city')}" placeholder="התחילו להקליד, למשל: מעלות" autocomplete="off"></label>
<label class="f-city" hidden><span>שם העיר *</span><input name="cityOther" maxlength="40" value=""></label></div>
<div class="adv-2"><label><span>שכונה</span><input name="hood" maxlength="60" value="${v('hood')}"></label><label><span>רחוב ומספר *</span><input name="street" required maxlength="80" value="${v('street')}"></label></div>
<label><span>אזור קהילתי <small>(לא חובה)</small></span><input name="community" maxlength="60" data-ac="comm" value="${v('community')}" placeholder="למשל: יישוב קהילתי, קהילה דתית-לאומית" autocomplete="off"><small class="hint">מתאר את האזור בלבד. אסור להגביל קונים או שוכרים לפי דת, מגזר או מוצא.</small></label>
${locFieldHTML(l)}</fieldset></section>
<section class="pub-step" data-title="פרטים ומאפיינים" hidden>
<fieldset><legend>על הנכס</legend>
<div class="f-rooms"><span class="pub-lab">חדרים</span><div class="pub-rooms" role="group" aria-label="מספר חדרים">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="num" data-rb="${n}" aria-pressed="false">${n === 5 ? '5+' : n}</button>`).join('')}<button type="button" class="num half" data-rhalf aria-pressed="false">וחצי</button></div>
<label hidden><span>מספר חדרים מדויק</span><select name="rooms"><option value="">—</option>${[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8].map(r => `<option${l && +l.rooms === r ? ' selected' : ''}>${r}</option>`).join('')}</select></label></div>
<div class="adv-2"><label><span>שטח (מ״ר)</span><input name="sqm" type="number" inputmode="numeric" min="5" max="99999" value="${v('sqm')}"></label><label><span>קומה</span><input name="floor" type="number" inputmode="numeric" min="-5" max="120" value="${v('floor')}"></label></div></fieldset>
<fieldset><legend>מאפיינים</legend><p class="pub-help">מסמנים כל מה שיש. המאפיינים מופיעים במודעה עם אותם סמלים.</p>
<div class="lst-tags pub-chips">${LISTING_TAGS.map(t => `<label class="chk"><input type="checkbox" name="tags" value="${t}"${l && (l.tags || []).includes(t) ? ' checked' : ''}><span><i class="ti ${tagIcon(t)}" aria-hidden="true"></i>${t}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>תיאור</legend><p class="pub-help">טיפ: מודעה עם תיאור מקבלת יותר פניות.</p><label><span class="sr-only">תיאור</span><textarea name="description" rows="4" maxlength="2000" placeholder="מה מיוחד בנכס? כיווני אוויר, מצב, סביבה…">${v('description')}</textarea></label></fieldset></section>
<section class="pub-step" data-title="תמונות וסרטון" hidden>
<fieldset><legend>תמונות (עד 12)</legend><p class="pub-help">התמונה הראשונה היא הראשית. מודעה עם תמונות מקבלת הרבה יותר פניות.</p><div class="lst-photos" id="lstPhotos"></div>
<label class="ed-drop"><input type="file" id="lstFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-photo-plus"></i><b>הוספת תמונות</b><span>התמונות מוקטנות במכשיר, ונתוני המיקום מהטלפון נמחקים.</span></label></fieldset>
${planFieldHTML()}
<fieldset><legend>סרטון קצר ל-Reels (לא חובה)</legend><div id="lstVideo"></div>
<label class="ed-drop"><input type="file" id="lstVid" accept="video/mp4,video/webm,video/quicktime"><i class="ti ti-video-plus"></i><b>הוספת סרטון</b><span>סרטון אנכי מהטלפון, עד 60 שניות ועד 50MB. מופיע ב-Reels באפליקציה.</span></label></fieldset></section>
<section class="pub-step" data-title="מחיר ופרסום" hidden>
<fieldset><legend>מחיר</legend><label><span class="f-price-lab">מחיר (₪) *</span><input name="price" type="number" inputmode="numeric" min="100" max="999999999" required value="${v('price')}"></label><p class="pub-ppm sm" aria-live="polite"></p></fieldset>
<fieldset><legend>לפני השליחה</legend>
<label class="chk"><input type="checkbox" name="show_phone"${l && l.show_phone === false ? "" : " checked"}><span>להציג את מספר הטלפון שלי במודעה (מוצג רק למי שלוחץ "הצגת מספר טלפון")</span></label>
<label class="chk"><input type="checkbox" name="consent" required><span>אני בעל/ת הזכות בנכס או מורשה לשווק אותו, הפרטים נכונים, ויש לי זכות להשתמש בתמונות *</span></label></fieldset>
<div class="pub-preview"></div></section>
${pubFootHTML(l ? 'שמירה ושליחה לאישור' : 'שליחה לאישור')}</form>`;
const f = $('#lstForm'), valid = bindValidation(f);
let kMode = null;
const sync = () => { const m = f.mode.value;
if (kMode !== m) { const kt = $('#kindTiles', f), cur = (f.querySelector('[name=kind]:checked') || {}).value || kt.dataset.cur, ks = kindsFor(m), pick = ks.includes(cur) ? cur : ks[0];
kt.innerHTML = ks.map(k => `<label class="tile sm"><input type="radio" name="kind" value="${escH(k)}"${k === pick ? ' checked' : ''}><span><i class="ti ${kindIcon(k)}" aria-hidden="true"></i>${escH(k)}</span></label>`).join(''); kt.dataset.cur = pick; kMode = m; }   // סוגים לפי מגורים / מסחרי / עסק
$('.f-kind-lab', f).textContent = m === 'business' ? 'תחום העסק' : 'סוג נכס';
$('.f-com', f).hidden = m !== 'commercial'; $('.f-rooms', f).hidden = nonRes(m) || NO_ROOMS.includes(f.kind.value); const rent = m === 'rent' || (m === 'commercial' && f.sub.value === 'rent'); $('.f-price-lab', f).textContent = rent ? 'שכר דירה לחודש (₪) *' : m === 'business' ? 'מחיר מבוקש לעסק (₪) *' : 'מחיר (₪) *'; const oth = f.citySel.value === '__other'; $('.f-city', f).hidden = !oth; f.cityOther.required = oth; };
sync(); f.addEventListener('change', sync);
const dr = !l && pubDraftLoad('home'); if (dr) pubDraftApply(f, dr, () => { kMode = null; sync(); });
renderEditorPhotos(); renderEditorVideo(); renderEditorPlan(); initLocPicker(f, l || (dr && dr.x) || null);
pubRooms(f); pubPpm(f); if (!l) pubDraftWatch(f, 'home', () => LOC.set ? { lat: LOC.lat, lng: LOC.lng } : null); pubSteps(f, { draftKey: l ? null : 'home' });
$('#lstVid').addEventListener('change', async e => { const file = e.target.files[0]; e.target.value = ''; if (file) await pickEditorVideo(file); });
$('#lstFiles').addEventListener('change', async e => {
const files = [...e.target.files], room = 12 - ACC.keptPhotos.length - ACC.newPhotos.length;
if (files.length > room) toast(`אפשר עוד ${Math.max(0, room)} תמונות`);
for (const file of files.slice(0, Math.max(0, room))) { try { const bm = await toBitmap(file), b = await encode(bm, 1600); if (bm.close) bm.close(); ACC.newPhotos.push(b); } catch (ex) { toast('תמונה אחת לא נקראה'); } }
e.target.value = ''; renderEditorPhotos();
});
f.addEventListener('submit', async e => {
e.preventDefault(); sync(); const err = $('.form-err', f); err.hidden = true;
if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { pubShowField(bad); bad.focus(); bad.reportValidity(); } return; }
const fd = new FormData(f), m = fd.get('mode'), b = $('button[type=submit]', f), label = b.innerHTML;
const row = { show_phone: !!fd.get('show_phone'), mode: m, sub: m === 'commercial' ? fd.get('sub') : m === 'business' ? 'sale' : null, kind: fd.get('kind') || null,
city: fd.get('citySel') === '__other' ? fd.get('cityOther').trim() : fd.get('citySel'), hood: fd.get('hood').trim() || null, community: String(fd.get('community') || '').trim() || null, street: fd.get('street').trim(),
price: Math.round(+fd.get('price')), rooms: nonRes(m) || NO_ROOMS.includes(fd.get('kind')) || !fd.get('rooms') ? null : +fd.get('rooms'), sqm: fd.get('sqm') ? Math.round(+fd.get('sqm')) : null,
floor: fd.get('floor') !== '' ? Math.round(+fd.get('floor')) : null, tags: fd.getAll('tags'), description: fd.get('description').trim() || null };
if (!(row.price > 0)) { f.price.setCustomValidity('צריך מחיר'); f.price.reportValidity(); return; }
b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
try {
Object.assign(row, await locRow(f));
const up = ACC.newPhotos.length ? await Backend.uploadPhotos(ACC.newPhotos) : [];
row.photos = [...ACC.keptPhotos, ...up]; if (l) row.id = l.id;
row.video = ACC.newVideo ? await Backend.uploadVideo(ACC.newVideo) : ACC.video;
row.plan = ACC.newPlan ? (await Backend.uploadPhotos([ACC.newPlan], true))[0] : ACC.plan;
await Backend.saveListing(row); ACC.editing = null; pubDone('home');
} catch (ex) { console.warn(ex); b.disabled = false; b.innerHTML = label; err.textContent = 'השליחה נכשלה. בדקו חיבור ונסו שוב.'; err.hidden = false; }
});
}
async function pickEditorVideo(file) {   // אותן מגבלות בנכס, ברכב ובפרויקט
if (file.size > 50 * 1024 * 1024) { toast('הסרטון גדול מ-50MB. אפשר לקצר אותו בטלפון ולנסות שוב.'); return; }
const dur = await videoDuration(file); if (dur > 61) { toast(`הסרטון ארוך מדי (${Math.round(dur)} שניות). עד 60 שניות.`); return; }
ACC.newVideo = file; ACC.video = null; renderEditorVideo();
}
function videoDuration(file) {   // אורך הסרטון בשניות (0 אם הדפדפן לא קורא את הסוג)
return new Promise(res => { const v = document.createElement('video'), u = URL.createObjectURL(file); v.preload = 'metadata'; v.onloadedmetadata = () => { URL.revokeObjectURL(u); res(Number.isFinite(v.duration) ? v.duration : 0); }; v.onerror = () => { URL.revokeObjectURL(u); res(0); }; v.src = u; });
}
async function renderEditorVideo() {
const box = $('#lstVideo'); if (!box) return;
const src = ACC.newVideo ? URL.createObjectURL(ACC.newVideo) : ACC.video ? await demoPhotoUrl(ACC.video) : '';
box.innerHTML = src ? `<figure class="lst-vid"><video src="${escH(src)}" muted playsinline controls preload="metadata"></video><button type="button" class="btn btn-line" data-rm-video><i class="ti ti-trash"></i>הסרת הסרטון</button></figure>` : '';
}
async function renderEditorPhotos() {
const box = $('#lstPhotos'); if (!box) return;
const kept = await Promise.all(ACC.keptPhotos.map(demoPhotoUrl)), fresh = ACC.newPhotos.map(b => URL.createObjectURL(b));
box.innerHTML = [...kept.map((u, i) => [u, 'k' + i]), ...fresh.map((u, i) => [u, 'n' + i])].map(([u, k], i) => `<figure><img src="${escH(u)}" alt="תמונה ${i + 1}">${i === 0 ? '<span>ראשית</span>' : ''}<button type="button" data-rm-photo="${k}" aria-label="הסרת תמונה ${i + 1}"><i class="ti ti-x"></i></button></figure>`).join('') || '<p class="tv-hint">עוד אין תמונות. מודעה עם תמונות מקבלת הרבה יותר פניות.</p>';
}
function syncAuthButtons() {
const u = Backend.user();
$$('[data-open="login"]:not(.mb-me)').forEach(b => { const t = b.childNodes[b.childNodes.length - 1]; if (t && t.nodeType === 3) t.textContent = u ? 'החשבון שלי' : 'כניסה'; else b.lastChild.textContent = u ? 'החשבון שלי' : 'כניסה'; });
}
document.addEventListener('click', e => {
const op = e.target.closest('[data-open="login"],[data-open="register"],[data-open="publish"],[data-open="pro"],[data-open="developers"]'); if (!op) return;
e.preventDefault(); e.stopImmediatePropagation(); if ($('#nav').classList.contains('open')) $('#navClose').click();
const k = op.dataset.open; if (k === 'publish') { startPublish(); return; }
const go = () => { if (Backend.user()) goTo('account'); else openAuth(k === 'pro' ? { role: 'broker', title: 'הצטרפות מתווכים' } : k === 'developers' ? { role: 'developer', title: 'הצטרפות יזמים וקבלנים' } : {}, k === 'login' ? 'login' : 'signup'); };
whenServer(go);
}, true);
function initAccount() {
document.addEventListener('click', async e => {
const t = e.target;
if (t.closest('[data-auth]')) { openAuth(); return; }
const am = t.closest('[data-auth-mode]'); if (am) { openAuth({ next: AUTH_O.next, role: AUTH_O.role }, am.dataset.authMode); return; }
const eye = t.closest('[data-pw-eye]'); if (eye) { const i = eye.parentElement.querySelector('input'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; eye.setAttribute('aria-label', show ? 'הסתרת הסיסמה' : 'הצגת הסיסמה'); eye.innerHTML = `<i class="ti ${show ? 'ti-eye-off' : 'ti-eye'}"></i>`; return; }
if (t.closest('[data-forgot]')) { openForgot(); return; }
const gb = t.closest('[data-google]'); if (gb) {
const f = $('#authForm'), role = f && new FormData(f).get('role'), keep = f && f.elements.remember; gb.disabled = true;
try { KEEP.set(!keep || keep.checked); await Backend.signInGoogle({ next: AUTH_O.next, role: role || AUTH_O.role, tab: role ? 'signup' : 'login' }); }
catch (ex) { console.warn(ex); gb.disabled = false; toast(backendLive() ? 'הכניסה עם Google לא הצליחה. נסו שוב.' : 'בגרסת ההדגמה אין כניסה עם Google'); } return;
}
if (t.closest('[data-signout]')) { await Backend.signOut(); KEEP.set(true); toast('יצאת מהחשבון'); goTo('top'); return; }
if (t.closest('[data-new-listing]')) { openEditor(); return; }
if (t.closest('[data-new-car]')) { openCarEditor(); return; }
const ec = t.closest('[data-edit-car]'); if (ec) { openCarEditor(ec.dataset.editCar); return; }
const rc = t.closest('[data-remove-car]'); if (rc) { if (confirm('להוריד את מודעת הרכב מהאתר? התמונות והסרטון שלה יימחקו. אפשר לפרסם אותה מחדש אחר כך, ואז מעלים אותם שוב.')) { await Backend.removeCar(+rc.dataset.removeCar || rc.dataset.removeCar); toast('המודעה הורדה'); renderAccount(); loadUserCars(); } return; }
const vc = t.closest('[data-view-car]'); if (vc) { openCar(vc.dataset.viewCar); return; }
if (t.closest('[data-cancel-editor]')) { ACC.editing = null; pubTryClose(); return; }
const ed = t.closest('[data-edit-listing]'); if (ed) { openEditor(ed.dataset.editListing); return; }
const rm = t.closest('[data-remove-listing]'); if (rm) { if (confirm('להוריד את המודעה מהאתר? התמונות והסרטון שלה יימחקו. אפשר לפרסם אותה מחדש אחר כך, ואז מעלים אותם שוב.')) { await Backend.removeListing(+rm.dataset.removeListing || rm.dataset.removeListing); toast('המודעה הורדה'); renderAccount(); loadUserListings(); } return; }
const vw = t.closest('[data-view-listing]'); if (vw) { openListing(vw.dataset.viewListing); return; }
if (t.closest('[data-rm-video]')) { ACC.video = null; ACC.newVideo = null; renderEditorVideo(); return; }
const rp = t.closest('[data-rm-photo]'); if (rp) { const k = rp.dataset.rmPhoto, i = +k.slice(1); if (k[0] === 'k') ACC.keptPhotos.splice(i, 1); else ACC.newPhotos.splice(i, 1); renderEditorPhotos(); }
}, true);
ACC.key = accUserKey();
Backend.onChange(() => {
const k = accUserKey(), same = k === ACC.key; ACC.key = k;
syncAuthButtons(); if (typeof renderAdsLive === 'function') renderAdsLive();
if (curView === 'account' && !(same && (ACC.seq !== ACC.done || viewBusy('#accountRoot')))) renderAccount(same);
if (curView === 'admin' && typeof renderAdmin === 'function' && !(same && viewBusy('#adminRoot'))) renderAdmin(same);
});
addEventListener('hashchange', () => { if (location.hash === '#account') renderAccount().then(() => hydrateThumbs($('#accountRoot'))); if (location.hash === '#admin' && typeof renderAdmin === 'function') renderAdmin(); });
addEventListener('pageshow', e => { if (e.persisted) $$('[data-google]').forEach(b => { b.disabled = false; }); });   // חזרו מ-Google בכפתור "אחורה"
syncAuthButtons();
if (/^#confirm\?/.test(location.hash)) { if (SRV === 'down') whenServer(() => { }); else handleEmailLink(); }   // initAccount רץ אחרי שהשרת נטען. בלי חיבור הקישור נשאר בכתובת, ו"לנסות שוב" ממשיך ממנו
if (OA) backFromLogin();
if (location.hash === '#account') renderAccount().then(() => hydrateThumbs($('#accountRoot')));
if (location.hash === '#admin' && typeof renderAdmin === 'function') renderAdmin();
}
let ADM_TAB = 'pending';
const ADM_TABS = [['pending', 'ממתינות לאישור', 'ti-hourglass'], ['listings', 'כל המודעות', 'ti-home'], ['ads', 'פרסומות', 'ti-speakerphone'], ['leads', 'פניות', 'ti-inbox'], ['users', 'משתמשים ופרימיום', 'ti-users']];
async function renderAdmin(quiet) {   // quiet === true: רענון אוטומטי של אותו משתמש (app18)
const root = $('#adminRoot'); if (!root) return;
const u = Backend.user();
if (!u || u.role !== 'admin') {
root.innerHTML = `<div class="page-head"><h1>ניהול האתר</h1></div><div class="acc-empty panel"><i class="ti ti-lock"></i><p>העמוד הזה פתוח רק למנהל האתר.</p>${u ? '' : '<button class="btn btn-primary" data-auth>כניסה</button>'}</div>`;
return;
}
const pend = (await Backend.allListings('pending').catch(() => [])).length + (Backend.allCars ? (await Backend.allCars('pending').catch(() => [])).length : 0) + (Backend.allProjects ? (await Backend.allProjects('pending').catch(() => [])).length : 0);
if (quiet === true && viewBusy('#adminRoot')) return;   // התחילו להקליד בזמן הטעינה
root.innerHTML = `<div class="page-head acc-head"><div><h1>ניהול האתר</h1><p class="lead">אישור מודעות, פרסומות, פניות ומנויים.</p></div><div class="acc-actions"><a class="btn btn-line" href="#account"><i class="ti ti-user"></i>החשבון שלי</a></div></div>
${backendLive() ? '' : '<p class="demo-note"><i class="ti ti-info-circle"></i>גרסת הדגמה: כל הנתונים כאן נשמרים רק בדפדפן הזה.</p>'}
<div class="cat-tabs adm-tabs" role="tablist">${ADM_TABS.map(([k, t, ic]) => `<button class="ct" role="tab" data-adm-tab="${k}" aria-selected="${ADM_TAB === k}"><i class="ti ${ic}"></i>${t}${k === 'pending' && pend ? ` <b class="adm-count">${pend}</b>` : ''}</button>`).join('')}</div>
<div id="admBody" class="panel"><p class="tv-hint">טוען…</p></div>`;
const body = $('#admBody');
try { body.innerHTML = await ADM_RENDER[ADM_TAB](); await hydrateThumbs(body); } catch (e) { console.warn(e); body.innerHTML = '<p class="tv-err">הטעינה נכשלה. בדקו חיבור והרשאות.</p>'; }
}
const fmtDate = d => d ? new Date(d).toLocaleDateString(LOCALE) : '';
const priceTxt = l => (l.mode === 'rent' || l.sub === 'rent') ? fmtPrice(l.price) + ' לחודש' : short(l.price);
const admWait = it => it.status === 'approved' ? '' : ' adm-wait';
function admMedia(it, vidLabel, plans = []) {
const full = !!admWait(it), ph = it.photos || [];
const pic = (u, i, name) => { const im = `<img data-ph="${escH(u)}" alt="${full ? name + ' ' + (i + 1) : ''}" loading="lazy" decoding="async">`; return full && /^https:\/\//.test(u) ? `<a href="${escH(u)}" target="_blank" rel="noopener">${im}</a>` : im; };
return `<div class="adm-photos${full ? ' adm-full' : ''}">${(full ? ph : ph.slice(0, 4)).map((u, i) => pic(u, i, 'תמונה')).join('') || '<span class="tv-hint">בלי תמונות</span>'}${it.video ? `<video data-vid="${escH(it.video)}" muted playsinline controls preload="metadata" class="adm-vid" aria-label="${vidLabel}"></video>` : ''}</div>`
+ (full && plans.length ? `<div class="adm-plans"><b>תוכניות (לחיצה פותחת בגודל מלא)</b><div class="adm-photos adm-full">${plans.map((u, i) => pic(u, i, 'תוכנית')).join('')}</div></div>` : '');
}
function admListingHTML(l, actions) {
const o = l.owner || {};
return `<article class="adm-item${admWait(l)}" data-lid="${l.id}">
${admMedia(l, 'סרטון ל-Reels', l.plan ? [l.plan] : [])}
<div class="adm-main"><b>${escH(l.street)}, ${escH(l.hood ? l.hood + ', ' : '')}${escH(l.city)}</b>
<span>${priceTxt(l)} · ${l.mode === 'buy' ? 'מכירה' : l.mode === 'rent' ? 'השכרה' : l.mode === 'business' ? 'עסק למכירה' : 'מסחרי'}${l.kind ? ' · ' + escH(l.kind) : ''}${l.rooms ? ' · ' + l.rooms + ' חד׳' : ''}${l.sqm ? ' · ' + l.sqm + ' מ״ר' : ''}${l.floor != null ? ' · קומה ' + l.floor : ''}</span>
${l.description ? `<p class="adm-desc">${escH(l.description)}</p>` : ''}
<small>מפרסם: ${escH(o.full_name || '—')} · ${ROLE_LABEL[o.role] || ''}${o.company ? ' · ' + escH(o.company) : ''}${o.role === 'broker' ? ` · רישיון ${escH(o.license_no || 'חסר!')}` : ''}${o.phone ? ` · <span dir="ltr">${escH(o.phone)}</span>` : ''} · עודכן ${fmtDate(l.updated_at)}</small>
<span class="st st-${l.status}">${STATUS_LABEL[l.status]}</span>${l.reject_reason ? `<small class="tv-err">סיבת דחייה: ${escH(l.reject_reason)}</small>` : ''}</div>
<div class="adm-btns">${actions}</div></article>`;
}
const ADM_RENDER = {
async pending() {
const list = await Backend.allListings('pending'), cars = (typeof admCarsBlock === 'function' ? await admCarsBlock('pending') : '') + (typeof admProjectsBlock === 'function' ? await admProjectsBlock('pending') : '');
if (!list.length && cars) return `<p class="tv-hint">בדקו: הפרטים סבירים, התמונות אמיתיות, ואין תוכן פוגעני.</p>` + cars;
return list.length ? `<p class="tv-hint">בדקו: הפרטים סבירים, התמונות של הנכס, אין תוכן פוגעני או מפלה, ולמתווך יש מספר רישיון.</p>` + list.map(l => admListingHTML(l, `<button class="btn btn-primary" data-adm-approve="${l.id}"><i class="ti ti-check"></i>אישור</button><button class="btn btn-line" data-adm-reject="${l.id}"><i class="ti ti-x"></i>דחייה</button>`)).join('') + cars : '<p class="adm-empty"><i class="ti ti-circle-check"></i>אין מודעות שממתינות לאישור.</p>';
},
async listings() {
const list = await Backend.allListings(), cars = (typeof admCarsBlock === 'function' ? await admCarsBlock() : '') + (typeof admProjectsBlock === 'function' ? await admProjectsBlock() : '');
if (!list.length && cars) return cars;
return list.length ? list.map(l => admListingHTML(l, l.status === 'approved' ? `<button class="btn btn-line" data-adm-status="${l.id}:removed"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : l.status === 'pending' ? `<button class="btn btn-primary" data-adm-approve="${l.id}">אישור</button>` : `<button class="btn btn-line" data-adm-approve="${l.id}">אישור</button>`)).join('') + cars : '<p class="adm-empty">עוד אין מודעות.</p>';
},
async ads() {
const ads = await Backend.ads(true);
return `<div class="tv-actions" style="margin-top:0"><button class="btn btn-primary" data-adm-ad="new"><i class="ti ti-plus"></i>פרסומת חדשה</button></div><div id="admAdForm"></div>
${ads.length ? ads.map(a => `<article class="adm-item"><div class="adm-main"><b>${escH(a.headline)}</b><span>${escH(a.advertiser)} · ${AD_SLOTS[a.slot] || a.slot}${a.cities && a.cities.length ? ' · ' + a.cities.map(escH).join(', ') : ' · כל הארץ'}</span><small>${a.start_date ? 'מ-' + fmtDate(a.start_date) : ''} ${a.end_date ? 'עד ' + fmtDate(a.end_date) : ''}</small>
<span class="st ${adActiveRow(a) ? 'st-approved' : a.approved ? 'st-pending' : 'st-removed'}">${adActiveRow(a) ? 'באוויר' : a.approved ? 'מאושרת, מחוץ לתאריכים' : 'כבויה'}</span></div>
<div class="adm-btns"><button class="btn btn-line" data-adm-ad="${a.id}"><i class="ti ti-pencil"></i>עריכה</button><button class="btn btn-line" data-adm-ad-toggle="${a.id}">${a.approved ? 'כיבוי' : 'הפעלה'}</button><button class="tl" data-adm-ad-del="${a.id}" aria-label="מחיקה"><i class="ti ti-trash"></i></button></div></article>`).join('') : '<p class="adm-empty">עוד אין פרסומות. בקשות של מפרסמים מגיעות בלשונית "פניות".</p>'}
<p class="tv-hint">פרסומות מהקובץ data/ads.json ממשיכות לעבוד גם הן.</p>`;
},
async leads() {
const list = await Backend.leads();
return list.length ? list.map(r => { const d = r.data || {}, rows = Object.entries(d).filter(([k]) => !['subject', '_handled', 'עמוד'].includes(k) && d[k] !== '');
return `<article class="adm-item${r.handled ? ' done' : ''}"><div class="adm-main"><b>${escH(TYPE_LABEL[r.type] || r.type || d['סוג פנייה'] || 'פנייה')}</b><dl class="adm-dl">${rows.map(([k, v]) => `<dt>${escH(k)}</dt><dd>${k === 'email' && /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(String(v)) ? `<a href="mailto:${escH(v)}" dir="ltr">${escH(v)}</a>` : escH(Array.isArray(v) ? v.join(', ') : v)}</dd>`).join('')}</dl></div>
<div class="adm-btns"><button class="btn btn-line" data-adm-lead="${r.id}:${r.handled ? 0 : 1}">${r.handled ? 'סימון כלא טופל' : '<i class="ti ti-check"></i>טופל'}</button></div></article>`; }).join('') : '<p class="adm-empty">עוד אין פניות.</p>';
},
async users() {
const list = await Backend.users(), today = new Date().toISOString().slice(0, 10);
return list.length ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>שם</th><th>תפקיד</th><th>טלפון</th><th>רישיון</th><th>מנוי</th><th>כונס</th><th>פרימיום</th><th></th></tr></thead><tbody>${list.map(p => `<tr><td>${escH(p.full_name || '—')}${p.email ? `<small dir="ltr">${escH(p.email)}</small>` : ''}</td><td>${ROLE_LABEL[p.role] || p.role}</td><td dir="ltr">${escH(p.phone || '')}</td><td dir="ltr">${escH(p.license_no || '')}</td><td>${p.subscription && typeof subState === 'function' ? `${PLANS[p.subscription.plan] ? PLANS[p.subscription.plan].name : ''} · ${({ none: '', trial_over: 'ניסיון הסתיים', ...SUB_LABEL })[subState(p.subscription)]}` : '—'}</td><td>${p.fc && typeof fcActive === 'function' ? (fcActive(p.fc) ? 'פעיל עד ' + fmtDate(p.fc.current_period_end) : 'הסתיים') : '—'}</td><td>${p.premium_until && p.premium_until >= today ? 'עד ' + fmtDate(p.premium_until) : '—'}</td>
<td class="adm-btns"><button class="tl" data-adm-bumps="${p.id}:${p.bump_credits || 0}" title="חבילת הקפצות (בלי מנוי)">הקפצות: ${p.bump_credits || 0}</button><button class="tl" data-adm-prem="${p.id}:30"><i class="ti ti-crown"></i>+חודש</button>${p.premium_until && p.premium_until >= today ? `<button class="tl" data-adm-prem="${p.id}:0">ביטול</button>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="tv-hint">פרימיום מתעדכן אוטומטית ממנוי "מקצועי" (ניסיון או תשלום); אפשר גם להוסיף ידנית כאן (למשל בתקופת ההשקה). מודעות של מנוי פרימיום מסומנות "פרימיום · מקודם" ומוצגות ראשונות.</p>` : '<p class="adm-empty">עוד אין משתמשים.</p>';
}
};
function admAdForm(a = {}) {
return `<form id="admAd" class="adv-form adv-req" novalidate><fieldset><legend>${a.id ? 'עריכת פרסומת' : 'פרסומת חדשה'}</legend>
<div class="adv-2"><label><span>מקום</span><select name="slot">${Object.entries(AD_SLOTS).map(([k, t]) => `<option value="${k}"${a.slot === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label><span>תחום</span><select name="field">${Object.keys(AD_ICONS).map(x => `<option${a.field === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
<label><span>מפרסם *</span><input name="advertiser" required maxlength="60" value="${escH(a.advertiser || '')}"></label><label><span>כותרת *</span><input name="headline" required maxlength="70" value="${escH(a.headline || '')}"></label>
<label><span>טקסט</span><input name="text" maxlength="140" value="${escH(a.text || '')}"></label>
<div class="adv-2"><label><span>כפתור</span><input name="cta" maxlength="20" value="${escH(a.cta || 'לפרטים')}"></label><label><span>קישור (https) *</span><input name="url" type="url" required dir="ltr" value="${escH(a.url || '')}"></label></div>
<label><span>תמונה (https, לא חובה)</span><input name="image" dir="ltr" value="${escH(a.image || '')}"></label><label><span>אזהרה (חובה במודעות אשראי)</span><input name="disclaimer" maxlength="160" value="${escH(a.disclaimer || '')}"></label>
<label><span>ערים (בפסיקים, ריק = כל הארץ)</span><input name="cities" value="${escH((a.cities || []).join(', '))}"></label>
<div class="adv-2"><label><span>מתאריך</span><input name="start_date" type="date" value="${escH(a.start_date || '')}"></label><label><span>עד תאריך</span><input name="end_date" type="date" value="${escH(a.end_date || '')}"></label></div>
<label class="chk"><input type="checkbox" name="approved"${a.approved ? ' checked' : ''}><span>מאושרת להצגה</span></label></fieldset>
<div class="adv-preview"><b>תצוגה מקדימה</b><div id="admAdPrev"></div></div><div class="form-err" role="alert" hidden></div>
<div class="tv-actions"><button class="btn btn-primary" type="submit"><i class="ti ti-device-floppy"></i>שמירה</button><button class="btn btn-line" type="button" data-adm-ad-cancel>ביטול</button></div></form>`;
}
function adFromForm(f, id) {
const o = Object.fromEntries(new FormData(f)), ad = { slot: o.slot, field: o.field, advertiser: o.advertiser.trim(), headline: o.headline.trim(), text: o.text.trim() || null, cta: o.cta.trim() || 'לפרטים', url: o.url.trim(),
image: o.image.trim() || null, disclaimer: o.disclaimer.trim() || null, cities: o.cities.split(',').map(s => s.trim()).filter(Boolean), start_date: o.start_date || null, end_date: o.end_date || null, approved: !!o.approved };
if (id) ad.id = id; return ad;
}
async function openAdEditor(id) {
const ads = await Backend.ads(true), a = id === 'new' ? {} : ads.find(x => String(x.id) === String(id)) || {};
const box = $('#admAdForm'); box.innerHTML = admAdForm(a); const f = $('#admAd'), valid = bindValidation(f);
const prev = () => { const ad = adFromForm(f); $('#admAdPrev').innerHTML = adHTML(ad, true, true); }; f.addEventListener('input', prev); prev();
f.addEventListener('submit', async e => {
e.preventDefault(); const err = $('.form-err', f), ad = adFromForm(f, a.id); err.hidden = true;
if (!valid()) return; if (!/^https:\/\//.test(ad.url)) { err.textContent = 'הקישור חייב להתחיל ב-https://'; err.hidden = false; return; }
if (CREDIT_FIELDS.includes(ad.field) && !ad.disclaimer) { err.textContent = 'במודעת אשראי חובה אזהרה'; err.hidden = false; return; }
try { await Backend.saveAd(ad); toast('הפרסומת נשמרה'); renderAdmin(); loadAds(); } catch (ex) { err.textContent = 'השמירה נכשלה'; err.hidden = false; }
});
box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
function initAdmin() {
document.addEventListener('click', async e => {
const t = e.target; if (!t.closest('#adminRoot')) return;
const tab = t.closest('[data-adm-tab]'); if (tab) { ADM_TAB = tab.dataset.admTab; renderAdmin(); return; }
const ap = t.closest('[data-adm-approve]'); if (ap) { await Backend.setListingStatus(+ap.dataset.admApprove || ap.dataset.admApprove, 'approved'); toast('המודעה אושרה ועלתה לאתר'); renderAdmin(); loadUserListings(); return; }
const rj = t.closest('[data-adm-reject]'); if (rj) { const why = prompt('סיבת הדחייה (המפרסם יראה אותה):', 'חסרים פרטים או תמונות של הנכס'); if (why === null) return; await Backend.setListingStatus(+rj.dataset.admReject || rj.dataset.admReject, 'rejected', why.slice(0, 300)); toast('המודעה נדחתה'); renderAdmin(); return; }
const st = t.closest('[data-adm-status]'); if (st) { const [id, s] = st.dataset.admStatus.split(':'); await Backend.setListingStatus(+id || id, s); renderAdmin(); loadUserListings(); return; }
const ad = t.closest('[data-adm-ad]'); if (ad) { openAdEditor(ad.dataset.admAd); return; }
if (t.closest('[data-adm-ad-cancel]')) { $('#admAdForm').innerHTML = ''; return; }
const tg = t.closest('[data-adm-ad-toggle]'); if (tg) { const a = (await Backend.ads(true)).find(x => String(x.id) === tg.dataset.admAdToggle); if (a) { await Backend.saveAd({ ...a, approved: !a.approved }); renderAdmin(); loadAds(); } return; }
const dl = t.closest('[data-adm-ad-del]'); if (dl) { if (confirm('למחוק את הפרסומת לצמיתות?')) { await Backend.deleteAd(+dl.dataset.admAdDel || dl.dataset.admAdDel); renderAdmin(); loadAds(); } return; }
const ld = t.closest('[data-adm-lead]'); if (ld) { const [id, h] = ld.dataset.admLead.split(':'); await Backend.markLead(+id, h === '1'); renderAdmin(); return; }
const pr = t.closest('[data-adm-prem]'); if (pr) { const [id, days] = pr.dataset.admPrem.split(':'), d = new Date(); d.setDate(d.getDate() + (+days)); await Backend.setUser(id, { premium_until: +days ? d.toISOString().slice(0, 10) : null }); toast(+days ? 'פרימיום הופעל לחודש' : 'הפרימיום בוטל'); renderAdmin(); loadUserListings(); }
});
}
VIEWS.cars = 'רכב';
const CAR_BODY = { family: 'משפחתי', suv: 'ג׳יפון / SUV', small: 'קטן', ev: 'חשמלי', van: 'מסחרי' };
const CAR_LISTINGS = [   // דוגמה בלבד: יצרנים ודגמים נפוצים, מחירים ומספרים מומצאים להמחשה
{ id: 'c1', make: 'טויוטה', model: 'קורולה היברידית', year: 2022, hand: 1, km: 38000, price: 118000, city: 'תל אביב', body: 'family', fuel: 'היברידי', gear: 'אוטומט', color: '#C9CED6', days: 0, premium: 1 },
{ id: 'c2', make: 'יונדאי', model: 'טוסון', year: 2021, hand: 2, km: 64000, price: 129000, city: 'ראשון לציון', body: 'suv', fuel: 'בנזין', gear: 'אוטומט', color: '#2F3A4A', days: 1, premium: 1 },
{ id: 'c3', make: 'קיה', model: 'פיקנטו', year: 2020, hand: 2, km: 71000, price: 52000, city: 'חיפה', body: 'small', fuel: 'בנזין', gear: 'אוטומט', color: '#B5413A', days: 2 },
{ id: 'c4', make: 'טסלה', model: 'Model 3', year: 2023, hand: 1, km: 22000, price: 159000, city: 'הרצליה', body: 'ev', fuel: 'חשמלי', gear: 'אוטומט', color: '#F2F2F0', days: 0, premium: 1 },
{ id: 'c5', make: 'סקודה', model: 'אוקטביה', year: 2019, hand: 3, km: 112000, price: 74000, city: 'פתח תקווה', body: 'family', fuel: 'בנזין', gear: 'אוטומט', color: '#55606E', days: 4 },
{ id: 'c6', make: 'מאזדה', model: 'CX-5', year: 2022, hand: 1, km: 41000, price: 149000, city: 'מודיעין', body: 'suv', fuel: 'בנזין', gear: 'אוטומט', color: '#7A1F2B', days: 3 },
{ id: 'c7', make: 'BYD', model: 'Atto 3', year: 2024, hand: 1, km: 9000, price: 142000, city: 'רמת גן', body: 'ev', fuel: 'חשמלי', gear: 'אוטומט', color: '#3D6E8C', days: 1 },
{ id: 'c8', make: 'סוזוקי', model: 'סוויפט', year: 2021, hand: 1, km: 47000, price: 66000, city: 'באר שבע', body: 'small', fuel: 'בנזין', gear: 'אוטומט', color: '#E2B33C', days: 6 },
{ id: 'c9', make: 'פורד', model: 'טרנזיט', year: 2020, hand: 2, km: 138000, price: 98000, city: 'אשדוד', body: 'van', fuel: 'דיזל', gear: 'ידני', color: '#E9ECEF', days: 9 },
{ id: 'c10', make: 'קיה', model: 'ספורטאז׳', year: 2019, hand: 3, km: 96000, price: 84000, city: 'נתניה', body: 'suv', fuel: 'בנזין', gear: 'אוטומט', color: '#F4F4F2', days: 12 },
{ id: 'c11', make: 'יונדאי', model: 'איוניק 5', year: 2023, hand: 1, km: 18000, price: 189000, city: 'ירושלים', body: 'ev', fuel: 'חשמלי', gear: 'אוטומט', color: '#8C9A8A', days: 2 },
{ id: 'c12', make: 'טויוטה', model: 'יאריס', year: 2018, hand: 2, km: 89000, price: 58000, city: 'כפר סבא', body: 'small', fuel: 'בנזין', gear: 'אוטומט', color: '#1F4E8C', days: 18 }
];
const CAR_PRICES = [
['טויוטה', 'קורולה', 'משפחתי', [[2024, 142, 152], [2022, 112, 124], [2020, 92, 102], [2018, 74, 82]]],
['יונדאי', 'טוסון', 'ג׳יפון / SUV', [[2024, 168, 182], [2022, 136, 148], [2020, 112, 122], [2018, 88, 96]]],
['קיה', 'פיקנטו', 'קטן', [[2024, 82, 88], [2022, 66, 72], [2020, 52, 58], [2018, 40, 46]]],
['סקודה', 'אוקטביה', 'משפחתי', [[2024, 148, 160], [2022, 116, 126], [2020, 92, 100], [2018, 70, 78]]],
['מאזדה', 'CX-5', 'ג׳יפון / SUV', [[2024, 182, 196], [2022, 146, 158], [2020, 118, 128], [2018, 92, 100]]],
['טסלה', 'Model 3', 'חשמלי', [[2024, 178, 192], [2022, 140, 152], [2020, 112, 124], [2018, 0, 0]]],
['סוזוקי', 'סוויפט', 'קטן', [[2024, 92, 98], [2022, 72, 78], [2020, 58, 64], [2018, 46, 52]]]
];
const CAR = { body: 'all', q: '', max: 0, sort: 'new', tab: 'buy' };
const kmF = n => nf.format(n) + ' ק״מ';
const handTxt = h => ['חדש', 'יד ראשונה', 'יד שנייה', 'יד שלישית', 'יד רביעית'][h] || `יד ${h}`;
function carArt(c, big, k = '') {   // k: אותו רכב בשני מקומות בדף (דף הבית והמדור) — מזהה נפרד לצבע
const body = {
small: 'M38 118 C40 96 58 92 74 90 L112 66 C122 60 132 58 150 58 L214 58 C232 58 244 66 256 80 L276 98 C292 100 302 108 302 120 L302 132 L38 132 Z',
family: 'M24 120 C26 104 44 98 66 96 L110 70 C120 64 134 60 154 60 L222 60 C240 60 252 66 266 78 L292 98 C312 100 326 108 326 122 L326 134 L24 134 Z',
suv: 'M26 122 L28 98 C30 88 40 84 54 82 L92 58 C100 52 112 50 128 50 L246 50 C258 50 266 56 272 66 L288 86 C308 88 322 96 322 110 L322 134 L26 134 Z',
ev: 'M24 122 C26 106 44 100 66 98 L118 68 C130 62 144 58 166 58 L220 58 C238 58 254 66 270 80 L296 100 C314 102 326 110 326 124 L326 134 L24 134 Z',
van: 'M24 134 L24 60 C24 48 32 40 46 40 L236 40 C252 40 262 48 270 60 L300 96 C316 98 326 106 326 120 L326 134 Z'
}[c.body] || '';
const win = {
small: 'M118 72 L150 64 L184 64 L184 90 L96 90 Z M192 64 L216 64 C228 64 238 70 246 80 L254 90 L192 90 Z',
family: 'M118 74 L154 66 L190 66 L190 94 L94 94 Z M198 66 L222 66 C236 66 246 72 256 82 L266 94 L198 94 Z',
suv: 'M102 62 L130 56 L178 56 L178 84 L80 84 Z M186 56 L244 56 C254 56 260 62 266 70 L276 84 L186 84 Z',
ev: 'M124 72 L166 64 L196 64 L196 96 L100 96 Z M204 64 L220 64 C236 64 250 72 262 84 L272 96 L204 96 Z',
van: 'M236 48 C248 48 256 54 262 62 L286 92 L236 92 Z'
}[c.body] || '';
const light = c.color && /^#[EF]/i.test(c.color), id = 'cg' + k + c.id + (big ? 'b' : '');
return `<svg class="car-svg" viewBox="0 0 350 170" role="img" aria-label="איור להמחשה: ${escH(c.make)} ${escH(c.model)}">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.color}"/><stop offset="1" stop-color="${c.color}" stop-opacity=".78"/></linearGradient></defs>
<ellipse cx="175" cy="150" rx="150" ry="9" style="fill:rgb(var(--ink-rgb) / .14)"/>
<path d="${body}" fill="url(#${id})" style="stroke:rgb(var(--ink-rgb) / ${light ? '.28' : '.12'});stroke-width:1.5"/>
<path d="${win}" style="fill:rgb(var(--night-rgb) / .72)"/>
<rect x="300" y="108" width="20" height="7" rx="3" style="fill:var(--sun)"/><rect x="28" y="110" width="14" height="6" rx="3" style="fill:var(--danger)"/>
${[[92, 136], [262, 136]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" style="fill:var(--night)"/><circle cx="${x}" cy="${y}" r="11" style="fill:var(--line)"/><circle cx="${x}" cy="${y}" r="4" style="fill:var(--night-3)"/>`).join('')}
${c.body === 'ev' ? '<path d="M178 104 l-8 14 h8 l-4 12 l12 -16 h-8 l4 -10 z" style="fill:var(--sun)"/>' : ''}
</svg>`;
}
function carCardHTML(c) {
const [lab, hot] = dateLabel(c.days);
return `<article class="card car-card${c.premium ? ' prem' : ''}" data-car="${c.id}" tabindex="0" role="button" aria-label="${escH(c.make)} ${escH(c.model)} ${c.year} — ${fmtPrice(c.price)}">
<div class="car-art${c.photos && c.photos.length ? ' has-ph' : ''}">${c.photos && c.photos.length ? phImg(c.photos[0], 'card') : carArt(c)}<span class="badge ${hot ? 'hot' : ''}">${hot ? '<i class="ti ti-bolt"></i>' : ''}${lab}</span>${c.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}${c.photos && c.photos.length ? '' : '<span class="car-ill">איור להמחשה</span>'}${shrBtn('c', c.id, 'shr car-shr')}</div>
<div class="car-body"><h3>${escH(c.make)} ${escH(c.model)}</h3>
<div class="car-facts"><span>${c.year}</span><span>${handTxt(c.hand)}</span><span>${kmF(c.km)}</span></div>
<div class="car-foot"><b class="num">${fmtPrice(c.price)}</b><small>${escH(c.city)} · ${escH(c.fuel)}</small></div></div></article>`;
}
function carList() {
const q = CAR.q.trim();
const l = CAR_LISTINGS.filter(c => (CAR.body === 'all' || c.body === CAR.body) && (!CAR.max || c.price <= CAR.max) && (!q || (c.make + ' ' + c.model + ' ' + c.city).includes(q)) && (typeof advCarOk !== 'function' || advCarOk(c)));
const s = { new: (a, b) => a.days - b.days, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, km: (a, b) => a.km - b.km, year: (a, b) => b.year - a.year }[CAR.sort];
return l.sort((a, b) => (CAR.sort === 'new' ? (b.premium || 0) - (a.premium || 0) : 0) || s(a, b));
}
function renderCars() {
const g = $('#carGrid'); if (!g) return;
const l = carList(); $('#carCount').textContent = `${l.length} רכבים`;
g.innerHTML = l.length ? l.map(carCardHTML).join('') : '<p class="empty">לא נמצאו רכבים. נסו לשנות את הסינון.</p>';
}
function carGallery(c) {   // תמונות אמיתיות של מודעת משתמש, או איור לרכב לדוגמה
if (!(c.photos && c.photos.length)) return `<div class="car-dlg-art">${carArt(c, true)}<span class="car-ill">${c.user ? 'איור להמחשה — המפרסם לא הוסיף תמונות' : 'איור להמחשה · רכב לדוגמה'}</span></div>`;
return `<div class="car-gal"><img class="car-gal-main" src="${escH(c.photos[0])}" alt="${escH(c.make)} ${escH(c.model)}" decoding="async" fetchpriority="high">
${c.photos.length > 1 ? `<div class="car-gal-th">${c.photos.map((p, i) => `<button type="button" data-car-ph="${i}" aria-label="תמונה ${i + 1}"${i === 0 ? ' aria-current="true"' : ''} data-full="${escH(p)}"><img src="${escH(phUrl(p, 400))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}${vidHTML(c)}</div>`;
}
function openCar(id) {
const c = CAR_LISTINGS.find(x => x.id === id); if (!c) return;
openDlg('html', { wide: true, ovX: true, html: `<div class="car-dlg">${carGallery(c)}
<div><p class="eyebrow">${CAR_BODY[c.body] || ''} · ${escH(c.city)}</p><h3 id="dlgTitle">${escH(c.make)} ${escH(c.model)} ${c.year}</h3>
<div class="car-price num">${fmtPrice(c.price)}</div>
<dl class="car-spec"><div><dt>שנה</dt><dd>${c.year}</dd></div><div><dt>יד</dt><dd>${handTxt(c.hand)}</dd></div><div><dt>קילומטראז׳</dt><dd>${kmF(c.km || 0)}</dd></div>${c.fuel ? `<div><dt>מנוע</dt><dd>${escH(c.fuel)}</dd></div>` : ''}${c.gear ? `<div><dt>תיבה</dt><dd>${escH(c.gear)}</dd></div>` : ''}<div><dt>עלה</dt><dd>${dateLabel(c.days)[0]}</dd></div></dl>
${c.description ? `<p class="car-desc"${UC(c.user)}>${escH(c.description)}</p>` : ''}${typeof car360HTML === 'function' ? car360HTML(c) : ''}${typeof carCostHTML === 'function' ? carCostHTML(c) : ''}
${c.user && typeof msgBtnHTML === 'function' ? msgBtnHTML('car', String(c.id).slice(2), `${c.make} ${c.model} ${c.year}`) : ''}${c.user && typeof offerBtnHTML === 'function' ? offerBtnHTML('car', String(c.id).slice(2), `${c.make} ${c.model} ${c.year}`, c.price) : ''}
${c.user ? `<p class="sm">מפרסם: ${c.company ? escH(c.company) + ' · ' : ''}${ROLE_LABEL[c.owner_role] || 'פרטי'}</p>${typeof agCardSlot === 'function' ? agCardSlot('car', String(c.id).slice(2), c.owner_role) : ''}` : ''}
${c.plate ? `<div class="car-plate"><button type="button" class="btn btn-line" data-car-plate="${escH(c.plate)}"><i class="ti ti-id"></i>בדיקת הרכב במאגר משרד התחבורה</button><div id="carPlateOut" aria-live="polite"></div></div>` : ''}
<p class="demo-note"><i class="ti ti-info-circle"></i>${c.user ? 'לפני קנייה' : 'רכב לדוגמה. לפני קנייה של רכב אמיתי'}: בודקים את הרכב במאגר משרד התחבורה, עושים בדיקה במכון, ובודקים שאין עליו שעבוד. NexIL לא בודקת את הרכבים.</p>
<div class="tv-actions"><button class="btn btn-primary" data-car-lead="${c.id}"><i class="ti ti-message"></i>השארת פרטים למוכר</button>
<button class="btn btn-line" data-car-fin="${c.id}"><i class="ti ti-calculator"></i>חישוב מימון לרכב הזה</button><button class="btn btn-line" data-shr="c:${escH(c.id)}"><i class="ti ti-share-3"></i>שיתוף</button></div></div></div>${carDockHTML(c)}` });
}
function carDockHTML(c) {
const uid = escH(String(c.id).slice(2)), title = escH(`${c.make} ${c.model} ${c.year}`);
const main = c.user
? `<button type="button" class="btn btn-primary" data-phone="car:${uid}" data-phone-title="${title}"><i class="ti ti-phone"></i>התקשרו</button><button type="button" class="btn btn-line" data-msg-start="car:${uid}" data-msg-title="${title}"><i class="ti ti-message-2"></i>צ׳אט</button>`
: `<button class="btn btn-primary" data-car-lead="${c.id}"><i class="ti ti-message"></i>השארת פרטים</button><button class="btn btn-line" data-car-fin="${c.id}"><i class="ti ti-calculator"></i>מימון</button>`;
return `<div class="ld-dock">${main}<button class="btn btn-line ic" data-shr="c:${escH(c.id)}" aria-label="שיתוף"><i class="ti ti-share-3"></i></button></div>`;
}
function openCarLead(c, kind) {
const t = kind === 'loan' ? 'בקשת הצעת מימון לרכב' : `פנייה למוכר: ${c.make} ${c.model} ${c.year}`;
openDlg('html', { html: `<h3 id="dlgTitle">${escH(t)}</h3>
<form id="carLeadForm" class="adv-form" novalidate>
<label>שם *<input name="name" required maxlength="80" autocomplete="name"></label>
<label>טלפון *<input name="phone" type="tel" required inputmode="tel" dir="ltr" maxlength="30" autocomplete="tel"></label>
<label>הודעה<textarea name="msg" rows="3" maxlength="1000"></textarea></label>${HONEY}
<label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>
<div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit">שליחה</button></form>`,
after() {
const f = $('#carLeadForm'), valid = bindValidation(f), opened = Date.now();
f.addEventListener('submit', async e => {
e.preventDefault(); if (!valid()) { $('[aria-invalid=true]', f)?.focus(); return; }
const b = $('button[type=submit]', f); b.disabled = true;
const d = Object.fromEntries(new FormData(f)); d.car = c ? `${c.make} ${c.model} ${c.year} (${c.id})` : '';
if (kind === 'loan') Object.assign(d, finValues());
const r = await submitLead(kind === 'loan' ? 'carloan' : 'car', d, opened);
if (FAIL[r]) { const err = $('.form-err', f); err.textContent = FAIL[r]; err.hidden = false; b.disabled = false; return; }
f.outerHTML = `<p class="form-ok"><i class="ti ti-circle-check"></i>${OK[r] || OK.sent}</p>`;
});
} });
}
function finValues() {
const v = id => +($('#' + id)?.value || 0);
return { price: v('finPrice'), down: v('finDown'), months: v('finMonths'), rate: v('finRate'), balloon: v('finBalloon') };
}
function calcFin() {
const { price, down, months, rate, balloon } = finValues(), out = $('#finOut'); if (!out) return;
const loan = Math.max(0, price - down), bal = loan * balloon / 100, r = rate / 1200;
const pmt = loan <= 0 || months <= 0 ? 0 : r === 0 ? (loan - bal) / months : (loan - bal / Math.pow(1 + r, months)) * r / (1 - Math.pow(1 + r, -months));
const total = pmt * months + bal, interest = Math.max(0, total - loan);
$('#finPriceO').textContent = fmtPrice(price); $('#finDownO').textContent = fmtPrice(down) + (price ? ` (${Math.round(down / price * 100)}%)` : '');
$('#finMonthsO').textContent = months + ' חודשים'; $('#finBalloonO').textContent = balloon ? balloon + '%' : 'בלי בלון'; $('#finRateO').textContent = rate.toFixed(1) + '%';
out.innerHTML = `<div class="fin-big"><span>החזר חודשי משוער</span><b class="num">${fmtPrice(Math.round(pmt))}</b></div>
<div class="fin-kv"><div><span>סכום ההלוואה</span><b class="num">${fmtPrice(Math.round(loan))}</b></div><div><span>סך הריבית</span><b class="num">${fmtPrice(Math.round(interest))}</b></div><div><span>סך כל התשלומים</span><b class="num">${fmtPrice(Math.round(total))}</b></div>${bal ? `<div><span>תשלום בלון בסוף</span><b class="num">${fmtPrice(Math.round(bal))}</b></div>` : ''}</div>`;
}
function renderPrices() {
const t = $('#cpBody'); if (!t) return;
const yrs = [2024, 2022, 2020, 2018];
$('#cpHead').innerHTML = `<tr><th>יצרן ודגם</th><th>סוג</th>${yrs.map(y => `<th class="num">${y}</th>`).join('')}</tr>`;
t.innerHTML = CAR_PRICES.map(([mk, md, tp, rows]) => `<tr><td><b>${mk}</b> ${md}</td><td>${tp}</td>${yrs.map(y => { const r = rows.find(x => x[0] === y); return `<td class="num">${r && r[1] ? `₪${r[1]}–${r[2]} אלף` : '—'}</td>`; }).join('')}</tr>`).join('');
}
function calcValue() {
const v = id => +($('#' + id)?.value || 0), price = v('cvNew'), age = v('cvAge'), km = v('cvKm'), hand = v('cvHand'), out = $('#cvOut'); if (!out) return;
let val = price * Math.pow(0.86, age); const avgKm = 15000 * Math.max(age, 0.5);
val *= 1 - Math.max(-0.06, Math.min(0.15, (km - avgKm) / 100000 * 0.08)); val *= 1 - Math.max(0, hand - 1) * 0.04;
const lo = Math.round(val * 0.92 / 1000) * 1000, hi = Math.round(val * 1.06 / 1000) * 1000;
$('#cvNewO').textContent = fmtPrice(price); $('#cvAgeO').textContent = age + ' שנים'; $('#cvKmO').textContent = kmF(km); $('#cvHandO').textContent = handTxt(hand);
out.innerHTML = `<div class="fin-big"><span>טווח משוער (הערכה גסה)</span><b class="num">${fmtPrice(lo)}–${nf.format(hi)}</b></div>`;
}
const MOT_RES = '053cea08-09bc-40ec-8f7a-156f0677aff3';   // "כלי רכב פרטיים ומסחריים" — משרד התחבורה, data.gov.il
const MOT_LABEL = { tozeret_nm: 'יצרן', kinuy_mishari: 'דגם', shnat_yitzur: 'שנת ייצור', tzeva_rechev: 'צבע', sug_delek_nm: 'סוג דלק', ramat_gimur: 'רמת גימור', baalut: 'בעלות', moed_aliya_lakvish: 'עלה לכביש', tokef_dt: 'טסט בתוקף עד', mivchan_acharon_dt: 'טסט אחרון', degem_nm: 'קוד דגם' };
async function plateLookup(raw, out = $('#plateOut'), expect = null) {
const n = String(raw).replace(/\D/g, '');
if (n.length < 5 || n.length > 8) { out.innerHTML = '<p class="form-err">מספר רישוי צריך להיות 5 עד 8 ספרות.</p>'; return; }
out.innerHTML = '<p class="sm"><span class="tv-spin sm"></span>בודק במאגר משרד התחבורה…</p>';
try {
const u = `https://data.gov.il/api/3/action/datastore_search?resource_id=${MOT_RES}&filters=${encodeURIComponent(JSON.stringify({ mispar_rechev: +n }))}&limit=1`;
const r = await fetch(u); if (!r.ok) throw new Error(r.status);
const rec = ((await r.json()).result || {}).records || [];
if (!rec.length) { out.innerHTML = '<p class="sm">לא נמצא רכב פרטי או מסחרי עם המספר הזה במאגר. (אופנועים, רכב כבד ורכב שירד מהכביש נמצאים במאגרים אחרים.)</p>'; return; }
const x = rec[0];
const norm = s => String(s || '').replace(/[^֐-׿A-Za-z0-9]/g, '').toLowerCase(), mk = norm(expect && expect.make).slice(0, 3);
const off = expect && ((mk && !norm(x.tozeret_nm).includes(mk) && !norm(x.kinuy_mishari).includes(mk)) || (expect.year && x.shnat_yitzur && +x.shnat_yitzur !== +expect.year));
out.innerHTML = (off ? `<p class="plate-warn"><i class="ti ti-alert-triangle"></i>שימו לב: הפרטים במאגר (${escH(x.tozeret_nm || '')}, ${escH(x.shnat_yitzur || '')}) לא תואמים למה שכתוב במודעה. כדאי לברר עם המוכר לפני שממשיכים.</p>` : expect ? '<p class="plate-ok"><i class="ti ti-circle-check"></i>היצרן והשנה במאגר תואמים למודעה.</p>' : '') + `<dl class="car-spec">${Object.entries(MOT_LABEL).filter(([k]) => x[k] != null && x[k] !== '').map(([k, t]) => `<div><dt>${t}</dt><dd>${escH(String(x[k]).slice(0, 10))}</dd></div>`).join('')}</dl>
<p class="sm">מקור: מאגר כלי הרכב של משרד התחבורה ב-<a href="https://data.gov.il" target="_blank" rel="noopener">data.gov.il</a>. המידע מוצג כמו שהוא במאגר.</p>`;
} catch (e) { out.innerHTML = '<p class="form-err">המאגר לא ענה כרגע. נסו שוב בעוד רגע.</p>'; }
}
function setCarTab(t) {
CAR.tab = t;
$$('#carTabs [data-ct]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ct === t)));
$$('#cars [data-cpanel]').forEach(p => p.hidden = p.dataset.cpanel !== t);
if (t === 'news' && typeof renderCarNews === 'function') renderCarNews();
}
function renderCarNews() {
const box = $('#carNews'); if (!box || typeof ARTS === 'undefined') return;
const list = (ARTS.list || []).filter(a => a.category === 'cars');
box.innerHTML = list.length ? list.map(a => `<article class="card cn-card" data-art="${escH(a.id)}" tabindex="0" role="button"><div class="meta"><span class="ccat"><i class="ti ti-car"></i>רכב</span><span class="${a.sample ? 'sample' : ''}">${artDate(a)}</span></div><h3>${escH(a.title)}</h3><p>${escH(a.dek || '')}</p></article>`).join('')
: '<p class="empty">עוד אין כתבות רכב. המערכת היומית תוסיף אותן כשתופעל.</p>';
}
function initCars() {
const root = $('#cars'); if (!root) return;
renderCars(); renderPrices(); calcFin(); calcValue();
root.addEventListener('click', e => {
const t = e.target;
if (t.closest('[data-car-publish]')) { if (typeof startCarPublish === 'function') startCarPublish(); return; }
const tab = t.closest('[data-ct]'); if (tab) { setCarTab(tab.dataset.ct); return; }
const bd = t.closest('[data-cbody]'); if (bd) { CAR.body = bd.dataset.cbody; $$('[data-cbody]', root).forEach(b => b.setAttribute('aria-pressed', String(b === bd))); renderCars(); return; }
const cc = t.closest('[data-car]'); if (cc && !t.closest('button')) { openCar(cc.dataset.car); return; }
const ar = t.closest('[data-art]'); if (ar && typeof openArticle === 'function') { openArticle(ar.dataset.art); return; }
if (t.closest('#finLead')) openCarLead(null, 'loan');
});
root.addEventListener('keydown', e => { const cc = e.target.closest('[data-car]'); if (cc && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCar(cc.dataset.car); } });
$('#carQ').addEventListener('input', e => { CAR.q = e.target.value; renderCars(); });
$('#carMax').addEventListener('change', e => { CAR.max = +e.target.value; renderCars(); });
$('#carSort').addEventListener('change', e => { CAR.sort = e.target.value; renderCars(); });
$$('#carFin input').forEach(i => i.addEventListener('input', calcFin));
$$('#carVal input').forEach(i => i.addEventListener('input', calcValue));
$('#plateForm').addEventListener('submit', e => { e.preventDefault(); plateLookup($('#plateNo').value); });
document.addEventListener('click', e => {
const pl = e.target.closest('[data-car-plate]'); if (pl) { pl.disabled = true; plateLookup(pl.dataset.carPlate, $('#carPlateOut'), CAR_LISTINGS.find(c => c.plate === pl.dataset.carPlate)); return; }
const cp = e.target.closest('[data-car-ph]'); if (cp) { const g = cp.closest('.car-gal'); $('.car-gal-main', g).src = cp.dataset.full || $('img', cp).src; $$('[data-car-ph]', g).forEach(b => b.toggleAttribute('aria-current', b === cp)); return; }
const l = e.target.closest('[data-car-lead]'); if (l) { openCarLead(CAR_LISTINGS.find(c => c.id === l.dataset.carLead), 'car'); return; }
const f = e.target.closest('[data-car-fin]'); if (f) {
const c = CAR_LISTINGS.find(x => x.id === f.dataset.carFin); $('[data-close]')?.click();
$('#finPrice').value = c.price; $('#finDown').value = Math.round(c.price * 0.2 / 1000) * 1000; calcFin(); setCarTab('fin'); goTo('cars');
}
});
}
VIEWS.reels = 'Reels';
const IS_APP = (() => {
try { if (new URLSearchParams(location.search).has('app')) sessionStorage.setItem('np_app', '1'); } catch (e) { /* ignore */ }
try { return standalone() || sessionStorage.getItem('np_app') === '1'; } catch (e) { return standalone(); }
})();
const REELS_OK = () => IS_APP || matchMedia('(max-width:720px)').matches;
const RL = { cat: 'home', at: null, got: new Set(), io: null, timers: new Map(), sound: false, f: { home: { mode: '', city: '', min: '', max: '', rooms: '' }, car: { make: '', min: '', max: '', kmin: '', kmax: '', hmin: '', hmax: '', year: '' }, prj: {} }, open: false };   // at: באיזו מודעה להיפתח (openReelAt); prj: פרויקטים, בלי סינון (חבילה 17)
const rlObj = it => it.kind === 'car' ? it.c : it.kind === 'prj' ? it.p : it.l;
const rlCount = () => Object.values(RL.f[RL.cat]).filter(Boolean).length;
function rlNum(v) {
const t = String(v || '').replace(/,/g, '').trim(); if (!t) return 0;
const n = parseFloat(t.replace(/[^\d.]/g, '')); if (!n) return 0;
return /מיל|m/i.test(t) ? n * 1e6 : /אלף|k/i.test(t) ? n * 1e3 : n;
}
const rlIn = (lo, hi) => (x, f, a, b) => (!f[a] || x >= rlNum(f[a])) && (!f[b] || x <= rlNum(f[b]));
function rlFilterHTML() {
const f = RL.f[RL.cat], opt = (v, t, cur) => `<option value="${escH(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${escH(t)}</option>`, uniq = a => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'he'));
const box = (name, label, ph, list) => `<label><span>${label}</span><input name="${name}" list="rl-${name}" inputmode="decimal" autocomplete="off" value="${escH(f[name])}" placeholder="${ph}"><datalist id="rl-${name}">${list.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</datalist></label>`;
if (RL.cat === 'car') {
const pr = [30000, 50000, 80000, 100000, 150000, 200000, 300000, 500000].map(v => [v, fmtPrice(v)]);
const km = [10000, 30000, 50000, 80000, 100000, 150000, 200000].map(v => [v, nf.format(v) + ' ק״מ']);
const hd = [1, 2, 3, 4, 5].map(v => [v, 'יד ' + v]);
return `<label class="rl-wide"><span>יצרן</span><input name="make" data-ac="maker" value="${escH(f.make)}" placeholder="כל היצרנים" autocomplete="off"></label>
<label class="rl-wide"><span>סוג הנעה</span><select name="fuel">${opt('', 'הכול', f.fuel)}${['חשמלי', 'בנזין', 'היברידי', 'פלאג-אין', 'דיזל'].map(m => opt(m, m, f.fuel)).join('')}</select></label>
${box('min', 'מחיר מ- (₪)', 'מינימום', pr)}${box('max', 'מחיר עד (₪)', 'ללא הגבלה', pr)}
${box('kmin', 'ק״מ מ-', 'מינימום', km)}${box('kmax', 'ק״מ עד', 'ללא הגבלה', km)}
${box('hmin', 'יד מ-', 'כל יד', hd)}${box('hmax', 'יד עד', 'כל יד', hd)}
<label class="rl-wide"><span>משנת</span><input name="year" inputmode="numeric" list="rl-year" autocomplete="off" value="${escH(f.year)}" placeholder="כל שנה"><datalist id="rl-year">${[2024, 2022, 2020, 2018, 2015].map(y => `<option value="${y}">`).join('')}</datalist></label>`;
}
const rent = f.mode === 'rent', pr = (rent ? [2000, 3000, 4000, 5000, 6000, 8000, 10000, 15000] : [500000, 1000000, 1500000, 2000000, 2500000, 3000000, 4000000, 6000000]).map(v => [v, fmtPrice(v) + (rent ? ' לחודש' : '')]);
return `<label><span>סוג</span><select name="mode">${opt('', 'הכול', f.mode)}${Object.keys(MODE_LABEL).map(m => opt(m, MODE_LABEL[m], f.mode)).join('')}</select></label>
<label><span>עיר</span><input name="city" data-ac="city" value="${escH(f.city)}" placeholder="כל הערים" autocomplete="off"></label>
<label class="rl-wide"><span>סוג נכס</span><select name="kind">${opt('', 'הכול', f.kind)}${REEL_KINDS.home.map(k => opt(k, k, f.kind)).join('')}${opt('__com', 'מסחרי (הכול)', f.kind)}${opt('משרד', 'משרד', f.kind)}</select></label>
${box('min', 'מחיר מ- (₪)', 'מינימום', pr)}${box('max', 'מחיר עד (₪)', 'ללא הגבלה', pr)}
<label class="rl-wide"><span>חדרים לפחות</span><select name="rooms">${opt('', 'הכול', f.rooms)}${[1, 2, 3, 4, 5].map(n => opt(n, n + '+', f.rooms)).join('')}</select></label>
<p class="rl-hint">אפשר לבחור מהרשימה או להקליד, למשל "1.5 מיליון" או "800 אלף".</p>`;
}
function reelItems(cat) {
const f = RL.f[cat];
if (cat === 'prj') { const sc = p => (p.video ? 4 : 0) + (p.sample ? 0 : 2) + (p.premium ? 1 : 0); return PRJ.list.filter(p => (p.photos && p.photos.length) || p.video).sort((a, b) => sc(b) - sc(a)).map(p => ({ kind: 'prj', p })); }
if (cat === 'car') { const sc = c => (c.video ? 4 : 0) + (c.user ? 2 : 0) + (c.premium ? 1 : 0); return CAR_LISTINGS.filter(c => { const r = rlIn(); return (!f.make || normHe(c.make) === normHe(f.make)) && (!f.fuel || c.fuel === f.fuel) && r(c.price, f, 'min', 'max') && r(c.km || 0, f, 'kmin', 'kmax') && r(c.hand || 0, f, 'hmin', 'hmax') && (!f.year || c.year >= rlNum(f.year)); }).sort((a, b) => sc(b) - sc(a) || a.days - b.days).map(c => ({ kind: 'car', c })); }
const score = l => (l.video ? 4 : 0) + (l.user ? 2 : 0) + (l.premium ? 1 : 0);
return LISTINGS.filter(l => (!f.mode || l.mode === f.mode) && (!f.city || normHe(l.city) === normHe(f.city)) && reelKindOk(l, f.kind || '') && rlIn()(l.price, f, 'min', 'max') && (!f.rooms || (l.rooms || 0) >= +f.rooms)).sort((a, b) => score(b) - score(a) || a.days - b.days).slice(0, 40).map(l => ({ kind: 'home', l }));
}
function reelMedia(it, i) {
const car = it.kind === 'car', l = rlObj(it);
if (l.video) return `<video class="reel-vid" data-src="${escH(l.video)}"${l.photos && l.photos[0] ? ` poster="${escH(phUrl(l.photos[0], 800))}"` : ''} muted playsinline loop preload="none" aria-label="${car ? 'סרטון של הרכב' : it.kind === 'prj' ? 'סרטון של הפרויקט' : 'סרטון של הנכס'}"></video>`;
if (car && !(l.photos && l.photos.length)) return `<div class="reel-car">${carArt(l, true)}</div>`;
const ph = (l.photos && l.photos.length ? l.photos : [listingPhoto(l)]).slice(0, 6);
if (ph.length > 1) return `<div class="reel-strip" dir="ltr" role="group" aria-roledescription="גלריית תמונות" aria-label="תמונה 1 מתוך ${ph.length}" data-n="${ph.length}">${ph.map((p, k) => k === 0
? `<img src="${i < 2 ? escH(phUrl(p, 800)) : ''}" data-src="${escH(phUrl(p, 800))}" alt="" decoding="async">`
: `<img src="${escH(phUrl(p, 800))}" alt="" loading="lazy" decoding="async" aria-hidden="true">`).join('')}</div>`;
return `<div class="reel-phs"><img src="${i < 2 ? escH(phUrl(ph[0], 800)) : ''}" data-src="${escH(phUrl(ph[0], 800))}" alt="" class="on"></div>`;
}
function reelDots(it) {
const l = rlObj(it);
if (l.video || !(l.photos && l.photos.length > 1)) return '';
const n = Math.min(l.photos.length, 6);
return `<div class="reel-dots" dir="ltr" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === 0 ? 'on' : ''}"></i>`).join('')}</div>`;
}
function reelInfo(it) {
if (it.kind === 'prj') {
const p = it.p, c = prjCounts(p), min = prjMin(p), land = p.country && p.country !== 'IL' ? (AB.find(x => x.code === p.country) || {}).name : '';
return { id: p.id, sample: p.sample, prem: p.premium, title: p.name, sub: c.total ? `${aptTxt(c.total)} · ${c.available} פנויות` : '', where: [p.hood, p.city, land].filter(Boolean).join(', '), price: min ? `החל מ-${moneyIn(p.currency, min)}` : 'מחיר בפנייה', tag: 'פרויקט חדש' };
}
if (it.kind === 'car') {
const c = it.c;
return { id: c.id, sample: !c.user, illus: !(c.photos && c.photos.length) && !c.video, prem: c.premium, title: `${c.make} ${c.model}`, sub: `${c.year} · ${handTxt(c.hand)} · ${kmF(c.km)}`, where: c.city, price: fmtPrice(c.price), tag: CAR_BODY[c.body] };
}
const l = it.l;
return { id: l.id, sample: !l.user, prem: l.premium, title: l.street, sub: factsText(l), where: `${l.hood}, ${l.city}`, price: money(l) + (l.unit === 'month' ? ' לחודש' : ''), tag: MODE_LABEL[l.mode] };
}
function factsText(l) { return [l.rooms ? l.rooms + ' חדרים' : l.kind, l.sqm ? l.sqm + ' מ״ר' : '', l.floor != null && !nonRes(l.mode) ? 'קומה ' + l.floor : ''].filter(Boolean).join(' · '); }
function reelHTML(it, i) {
const r = reelInfo(it), fav = it.kind === 'home';
return `<article class="reel" data-kind="${it.kind}" data-rid="${escH(r.id)}" aria-roledescription="ריל" aria-label="${escH(r.title)} — ${escH(r.price)}">
${reelMedia(it, i)}<div class="reel-shade" aria-hidden="true"></div>
<div class="reel-side">
${fav ? `<button type="button" class="rs-btn" data-fav="${escH(r.id)}" aria-pressed="${S.fav.has(r.id)}" aria-label="שמירה למועדפים"><i class="ti ti-heart"></i></button>` : ''}
${it.kind !== 'prj' ? '<button type="button" class="rs-btn" data-rl-msg aria-label="פנייה למפרסם"><i class="ti ti-message-circle"></i></button>' : r.sample ? '' : `<button type="button" class="rs-btn" data-msg-start="project:${escH(String(r.id).slice(1))}" data-msg-title="${escH(r.title)}" aria-label="פנייה ליזם"><i class="ti ti-message-circle"></i></button>`}
<button type="button" class="rs-btn" data-rl-share aria-label="שיתוף"><i class="ti ti-share-3"></i></button>
${rlObj(it).video ? `<button type="button" class="rs-btn" data-rl-sound aria-label="${RL.sound ? 'השתקה' : 'הפעלת קול'}"><i class="ti ${RL.sound ? 'ti-volume' : 'ti-volume-off'}"></i></button>` : ''}
</div>
<div class="reel-info">${reelDots(it)}
<div class="reel-tags">${r.prem ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}<span class="rl-chip">${escH(r.tag)}</span>${r.sample ? `<span class="rl-chip">${it.kind === 'car' ? 'איור · דוגמה' : 'דוגמה'}</span>` : r.illus ? '<span class="rl-chip">איור להמחשה</span>' : ''}</div>
<h2>${escH(r.title)}</h2><p>${escH(r.sub)}</p><p class="rl-where"><i class="ti ti-map-pin"></i>${escH(r.where)}</p>
<div class="reel-cta"><b${it.kind === 'prj' ? '' : ' class="num"'}>${escH(r.price)}</b><button type="button" class="btn btn-primary" data-rl-open><i class="ti ti-list-details"></i>לפרטים</button></div>
</div></article>`;
}
const REEL_AD_EVERY = 8;
function reelAdPool(cat) {
const slot = cat === 'car' ? 'cars' : 'listings', city = cat === 'home' ? RL.f.home.city : '';
return (typeof LIVE_ADS !== 'undefined' ? LIVE_ADS : []).filter(a => adActive(a) && a.slot === slot && (!a.cities || !a.cities.length || !city || a.cities.some(c => normHe(c) === normHe(city))));
}
function reelAdHTML(a, cat) {
if (!a) {
const p = ADS[cat === 'car' ? 'cars' : 'mortgage'] || ADS.mortgage;
return `<article class="reel reel-ad reel-ad-free" data-kind="ad" aria-roledescription="פרסומת" aria-label="מקום פנוי לפרסום">
<div class="rad-bg" aria-hidden="true"><i class="ti ${escH(p.icon)}"></i></div><div class="reel-shade" aria-hidden="true"></div>
<span class="rad-tag">מקום פנוי לפרסום</span>
<div class="reel-info"><small class="rad-who">${escH(p.who)}</small><h2>${escH(p.t)}</h2><p>${escH(p.d)}</p>
<div class="reel-cta"><a class="btn btn-primary" href="#advertise" data-go="advertise"><i class="ti ti-speakerphone"></i>לפרסום באתר</a></div></div></article>`;
}
const vid = /^https:\/\//i.test(a.video || '') ? a.video : '', img = a.image ? safeUrl(a.image) : '', ic = a.icon || AD_ICONS[a.field] || 'ti-speakerphone';
const media = vid
? `<video class="rad-vid" data-src="${escH(vid)}"${img ? ` poster="${img}"` : ''} muted playsinline loop preload="none" disablepictureinpicture aria-label="סרטון של הפרסומת"></video>${reduce ? '<button type="button" class="rs-btn rad-play" data-rad-play aria-label="הפעלת סרטון הפרסומת (בלי קול)"><i class="ti ti-player-play"></i></button>' : ''}`
: img ? `<img class="rad-img" src="${img}" alt="" loading="lazy" decoding="async">`
: `<div class="rad-bg" aria-hidden="true"><i class="ti ${escH(ic)}"></i></div>`;
return `<article class="reel reel-ad" data-kind="ad" aria-roledescription="פרסומת" aria-label="פרסומת: ${escH(a.headline || a.advertiser || '')}">
${media}<div class="reel-shade" aria-hidden="true"></div><span class="rad-tag">פרסומת</span>
<div class="reel-info"><small class="rad-who">${escH(a.advertiser || '')}</small><h2>${escH(a.headline || '')}</h2>${a.text ? `<p>${escH(a.text)}</p>` : ''}${a.disclaimer ? `<p class="rad-disc">${escH(a.disclaimer)}</p>` : ''}
<div class="reel-cta"><a class="btn btn-primary" href="${safeUrl(a.url)}" target="_blank" rel="sponsored noopener" data-ad-click="${escH(a.id || '')}">${escH(a.cta || 'לפרטים')}</a></div></div></article>`;
}
function reelsFeedHTML(items, cat) {
const pool = reelAdPool(cat), free = !pool.length && adSeesFreeSlots();
let n = Math.floor(Math.random() * Math.max(pool.length, 1));   // סבב: מתחילים ממודעה אקראית וממשיכים לפי הסדר
return items.map((it, i) => {
let h = reelHTML(it, i);
if ((i + 1) % REEL_AD_EVERY === 0 && i < items.length - 1 && (pool.length || free)) h += reelAdHTML(pool.length ? pool[n++ % pool.length] : null, cat);
return h;
}).join('');
}
function reelsAdsLate() {
const feed = $('#reelFeed'); if (!feed || location.hash !== '#reels' || !REELS_OK()) return;
const h = feed.clientHeight || 1, cur = Math.round(feed.scrollTop / h), pool = reelAdPool(RL.cat), sees = adSeesFreeSlots();
let n = Math.floor(Math.random() * Math.max(pool.length, 1));
[...feed.children].forEach((el, i) => {   // "מקום פנוי": מתחלף במודעה אמיתית (אותו גודל), או יורד אם המשתמש כבר לא בעל עסק
if (!el.classList.contains('reel-ad-free') || i === cur) return;
if (pool.length) { el.insertAdjacentHTML('afterend', reelAdHTML(pool[n++ % pool.length], RL.cat)); const ad = el.nextElementSibling; if (RL.io) { RL.io.unobserve(el); RL.io.observe(ad); } el.remove(); }
else if (!sees) { if (RL.io) RL.io.unobserve(el); el.remove(); if (i < cur) feed.scrollTop -= h; }
});
if ($('.reel-ad', feed) || !(pool.length || sees)) return;
const kids = [...feed.children];
kids.forEach((c, i) => {
if ((i + 1) % REEL_AD_EVERY !== 0 || i >= kids.length - 1 || i <= cur) return;
c.insertAdjacentHTML('afterend', reelAdHTML(pool.length ? pool[n++ % pool.length] : null, RL.cat));
if (RL.io) RL.io.observe(c.nextElementSibling);
});
}
function renderReels() {
const root = $('#reelsRoot'); if (!root) return;
if (!REELS_OK()) {
root.innerHTML = `<div class="wrap reels-off"><span class="ro-ic"><i class="ti ti-player-play"></i></span><h1>Reels זמינים באפליקציה</h1>
<p class="lead">סרטונים קצרים של נכסים ורכבים, בגלילה אחת אחרי השנייה. מתקינים את האפליקציה של NexIL ופותחים משם.</p>
<button type="button" class="install-btn" data-install><i class="ti ti-device-mobile-down"></i>התקנת האפליקציה</button>
<p class="sm">אין כפתור התקנה? באייפון: שיתוף ← "הוספה למסך הבית". באנדרואיד: תפריט הדפדפן ← "התקנת אפליקציה".</p></div>`;
return;
}
const items = reelItems(RL.cat);
root.innerHTML = `<div class="reels-top"><button type="button" class="rs-btn rl-close" data-go="home" aria-label="סגירת ה-Reels"><i class="ti ti-x"></i></button>
<div class="rl-tabs" role="tablist" aria-label="קטגוריה"><button type="button" role="tab" data-rl-cat="home" aria-selected="${RL.cat === 'home'}">נדל״ן</button><button type="button" role="tab" data-rl-cat="car" aria-selected="${RL.cat === 'car'}">רכב</button><button type="button" role="tab" data-rl-cat="prj" aria-selected="${RL.cat === 'prj'}">פרויקטים</button></div><span class="rl-tools"><span class="rl-count">${items.length}</span>
${RL.cat === 'prj' ? '' : `<button type="button" class="rs-btn rl-filt-btn" data-rl-filter aria-expanded="${RL.open}" aria-label="סינון"><i class="ti ti-adjustments-horizontal"></i>${rlCount() ? `<span class="rl-fc">${rlCount()}</span>` : ''}</button>`}</span></div>
${RL.cat === 'prj' ? '' : `<form class="rl-filt" ${RL.open ? '' : 'hidden'}>${rlFilterHTML()}<div class="rl-fa"><button class="btn btn-primary sm">הצגה</button><button type="button" class="btn btn-ghost sm" data-rl-clear>ניקוי</button></div></form>`}
${items.length ? '' : `<p class="rl-empty">${RL.cat === 'prj' ? 'עדיין אין כאן פרויקטים.' : 'אין מודעות שמתאימות לסינון. נסו לשנות או לנקות.'}</p>`}
<div class="reel-feed" id="reelFeed" tabindex="0" aria-label="${RL.cat === 'car' ? 'Reels רכב' : RL.cat === 'prj' ? 'Reels פרויקטים' : 'Reels נדל״ן'}">${reelsFeedHTML(items, RL.cat)}</div>`;
if (RL.at) { const el = $$('#reelFeed .reel').find(x => x.dataset.rid === String(RL.at)); if (el) $('#reelFeed').scrollTop = el.offsetTop; if (el || RL.got.has(RL.cat)) RL.at = null; }   // המודעות מהשרת עוד לא הגיעו (גם כשיש כבר דוגמאות): מחכים להן
watchReels();
}
function stopReel(el) {
const v = $('video', el); if (v) v.pause();
const pb = $('[data-rad-play]', el); if (pb) { pb.innerHTML = '<i class="ti ti-player-play"></i>'; pb.setAttribute('aria-label', 'הפעלת סרטון הפרסומת (בלי קול)'); }
clearInterval(RL.timers.get(el)); RL.timers.delete(el);
}
function startReel(el) {
if (el.classList.contains('reel-ad')) { const av = $('.rad-vid', el); if (av) adVid(av, !reduce); return; }
const fs = $('.reel-strip img[data-src]', el); if (fs && !fs.getAttribute('src')) fs.src = fs.dataset.src;
const v = $('video', el);
if (v) { if (!v.src) v.src = v.dataset.src; v.muted = !RL.sound; v.play().catch(() => { /* חוסם הפעלה: נשאר עצור */ }); return; }
const imgs = $$('.reel-phs img', el), dots = $$('.reel-dots i', el);
imgs.forEach(im => { if (!im.getAttribute('src')) im.src = im.dataset.src; });
if (imgs.length < 2 || reduce) return;
let k = 0;
RL.timers.set(el, setInterval(() => { imgs[k].classList.remove('on'); dots[k] && dots[k].classList.remove('on'); k = (k + 1) % imgs.length; imgs[k].classList.add('on'); dots[k] && dots[k].classList.add('on'); }, 3500));
}
function adVid(v, play) {
if (!v.getAttribute('src')) { v.preload = 'metadata'; v.src = v.dataset.src + (v.poster ? '' : '#t=0.1'); }
v.muted = true; v.defaultMuted = true;
if (play) v.play().catch(() => { /* חוסם הפעלה: נשאר עצור */ });
}
function watchReels() {
if (RL.io) RL.io.disconnect();
RL.timers.forEach((t, el) => stopReel(el));
const feed = $('#reelFeed'); if (!feed) return;
RL.io = new IntersectionObserver(es => es.forEach(e => {
const ad = e.target.classList.contains('reel-ad');
if (e.isIntersecting && (ad ? e.intersectionRatio >= .5 : e.intersectionRatio > .6)) { startReel(e.target); if (RL.at && e.target.previousElementSibling) RL.at = null; rlKeep(e.target.dataset.rid); const n = e.target.nextElementSibling; if (n) $$('img[data-src]', n).slice(0, 1).forEach(im => { if (!im.getAttribute('src')) im.src = im.dataset.src; }); }
else stopReel(e.target);
}), { root: feed, threshold: [0, .5, .6] });
$$('.reel', feed).forEach(r => RL.io.observe(r));
}
function rlKeep(id) { if (!id || RL.at || location.hash !== '#reels') return;   // RL.at: עוד מחכים לריל שצריך לחזור אליו, לא דורסים אותו
try { history.replaceState({ ...history.state, rl: [RL.cat, id] }, ''); } catch (e) { /* דפדפן שמגביל */ } }
function openReelAt(cat, id) {   // מדף הבית: פותח את ה-Reels על הפרויקט שנבחר
if (!REELS_OK()) { if (id && cat === 'prj') openProjectPage(id); else { if (cat === 'prj') PRJ.cur = null; goTo('projects'); } return; }
RL.cat = cat; RL.at = id || null; RL.open = false; goTo('reels');
}
function reelsActive(on) {
document.documentElement.classList.toggle('reels-on', on && REELS_OK());
if (!on) { RL.at = null; if (RL.io) RL.io.disconnect(); RL.timers.forEach((t, el) => stopReel(el)); $$('#reelsRoot video').forEach(v => v.pause()); }
else { const s = (history.state || {}).rl; if (s && !RL.at) [RL.cat, RL.at] = s; renderReels(); }
}
function reelData(el) {
const id = el.dataset.rid;
if (el.dataset.kind === 'prj') return { p: prjById(id) };
return el.dataset.kind === 'car' ? { car: CAR_LISTINGS.find(c => c.id === id) } : { l: LISTINGS.find(x => x.id === id) };
}
function initReels() {
const root = $('#reelsRoot'); if (!root) return;
if (IS_APP) document.documentElement.classList.add('is-app');
const nav = $('#nav');
if (nav && !$('a[href="#reels"]', nav)) { const h = '<a href="#reels" class="nav-reels"><i class="ti ti-player-play"></i>Reels</a>', acc = $('.nav-acc', nav); if (acc) acc.insertAdjacentHTML('afterend', h); else nav.insertAdjacentHTML('afterbegin', h); }
if (IS_APP) { const bar = $('.mbar'); if (bar && !$('a[href="#reels"]', bar)) bar.insertAdjacentHTML('afterbegin', '<a href="#reels" class="mb-reels"><i class="ti ti-player-play"></i>Reels</a>'); }
const sync = () => reelsActive(location.hash === '#reels');
addEventListener('hashchange', sync); sync();
root.addEventListener('scroll', e => {   // חישוב קל: משנים את ה-DOM רק כשהתמונה המוצגת מתחלפת
const st = e.target; if (!st.classList || !st.classList.contains('reel-strip')) return;
const n = +st.dataset.n || 1, k = Math.max(0, Math.min(n - 1, Math.round(Math.abs(st.scrollLeft) / (st.clientWidth || 1))));
if ((st._k || 0) === k) return; st._k = k;
st.setAttribute('aria-label', `תמונה ${k + 1} מתוך ${n}`);
$$('.reel-dots i', st.closest('.reel')).forEach((d, j) => d.classList.toggle('on', j === k));
}, { capture: true, passive: true });
let p0 = null;
root.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; RL.swiped = false; }, { passive: true });
root.addEventListener('pointermove', e => { if (p0 && Math.abs(e.clientX - p0.x) > 10) RL.swiped = true; }, { passive: true });
root.addEventListener('pointercancel', () => { RL.swiped = true; }, { passive: true });   // הדפדפן לקח את המגע לגלילה
root.addEventListener('click', async e => {
const t = e.target; RL.at = null;   // הגולש כבר פועל כאן: לא קופצים לריל אחר
const cat = t.closest('[data-rl-cat]'); if (cat) { RL.cat = cat.dataset.rlCat; renderReels(); return; }
if (t.closest('[data-rl-filter]')) { RL.open = !RL.open; renderReels(); return; }
if (t.closest('[data-rl-clear]')) { Object.keys(RL.f[RL.cat]).forEach(k => { RL.f[RL.cat][k] = ''; }); RL.open = false; renderReels(); return; }
const reel = t.closest('.reel'); if (!reel) return;
if (reel.classList.contains('reel-ad')) {   // פרסומת: הקישור עובד כרגיל; כפתור הפעלה רק ב"הפחתת תנועה"
const pb = t.closest('[data-rad-play]'), av = $('.rad-vid', reel);
if (pb && av) { if (av.paused) adVid(av, true); else av.pause(); pb.innerHTML = `<i class="ti ${av.paused ? 'ti-player-play' : 'ti-player-pause'}"></i>`; pb.setAttribute('aria-label', av.paused ? 'הפעלת סרטון הפרסומת (בלי קול)' : 'עצירת סרטון הפרסומת'); }
return;
}
const d = reelData(reel);
if (t.closest('[data-rl-open]')) { if (d.p) { rlKeep(d.p.id); openProjectPage(d.p.id); }
else if (d.car) openCar(d.car.id); else if (d.l) openListing(d.l.id); return; }
if (t.closest('[data-rl-msg]')) { if (d.car) openCarLead(d.car, 'car'); else if (d.l) openDlg('contact', { l: d.l }); return; }
if (t.closest('[data-rl-share]')) {
const title = d.p ? d.p.name : d.car ? `${d.car.make} ${d.car.model}` : `${d.l.street}, ${d.l.city}`, url = location.origin + location.pathname + (d.p ? '?prj=' + encodeURIComponent(d.p.id) : d.car ? '?car=' + encodeURIComponent(d.car.id) : '?listing=' + encodeURIComponent(d.l.id));   // קישור למודעה עצמה
try { if (navigator.share) await navigator.share({ title: title + ' | NexIL', url }); else { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } } catch (ex) { /* בוטל */ }
return;
}
const snd = t.closest('[data-rl-sound]'); if (snd) {
RL.sound = !RL.sound; $$('#reelFeed .reel-vid').forEach(v => { v.muted = !RL.sound; });
$$('[data-rl-sound]', root).forEach(b => { b.setAttribute('aria-label', RL.sound ? 'השתקה' : 'הפעלת קול'); b.innerHTML = `<i class="ti ${RL.sound ? 'ti-volume' : 'ti-volume-off'}"></i>`; });
return;
}
if (!RL.swiped && !t.closest('button,a,input,select,label')) { if (d.p) { rlKeep(d.p.id); openProjectPage(d.p.id); } else if (d.car)   // החלקה הצידה בין תמונות לא פותחת את המודעה
openCar(d.car.id); else if (d.l) openListing(d.l.id); }
});
root.addEventListener('keydown', e => {
const feed = $('#reelFeed'); if (!feed) return;
if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('input,select,textarea')) {   // חיצים הצידה: התמונה הבאה/הקודמת בריל שעל המסך
const cur = $$('.reel', feed).find(r => Math.abs(r.offsetTop - feed.scrollTop) < feed.clientHeight / 2), st = cur && $('.reel-strip', cur);
if (st) { e.preventDefault(); st.scrollBy({ left: (e.key === 'ArrowLeft' ? 1 : -1) * st.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); }
return;
}
if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) return;
e.preventDefault(); feed.scrollBy({ top: (e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : -1) * feed.clientHeight, behavior: reduce ? 'auto' : 'smooth' });
});
root.addEventListener('change', e => { if (e.target.name !== 'mode' || !e.target.closest('.rl-filt')) return; const fd = new FormData(e.target.form); Object.keys(RL.f.home).forEach(k => { RL.f.home[k] = String(fd.get(k) || '').trim(); }); renderReels(); });
root.addEventListener('submit', e => { if (!e.target.closest('.rl-filt')) return; e.preventDefault(); const fd = new FormData(e.target); Object.keys(RL.f[RL.cat]).forEach(k => { RL.f[RL.cat][k] = String(fd.get(k) || '').trim(); }); RL.open = false; renderReels(); });
const late = cat => {   // מי שכבר גלל נשאר על אותו ריל; מי שעוד בראשון רואה קודם את המודעות האמיתיות (בפרויקטים נשארים גם על הראשון)
RL.got.add(cat); if (location.hash !== '#reels' || !REELS_OK() || RL.cat !== cat) return;
const feed = $('#reelFeed'); let cur = feed && $$('.reel', feed).find(r => Math.abs(r.offsetTop - feed.scrollTop) < feed.clientHeight / 2);
if (!RL.at && cur && (cat === 'prj' || cur.previousElementSibling)) { while (cur && !cur.dataset.rid) cur = cur.previousElementSibling; RL.at = cur ? cur.dataset.rid : null; }   // פרסומת: הריל שלפניה
renderReels();
};
[['np:listings', 'home'], ['np:cars', 'car'], ['np:projects', 'prj']].forEach(([ev, cat]) => addEventListener(ev, () => late(cat)));
}
const CAR_MAKES = ['טויוטה', 'יונדאי', 'קיה', 'מאזדה', 'סקודה', 'מיצובישי', 'סוזוקי', 'שברולט', 'פולקסווגן', 'ניסאן', 'רנו', 'פיג׳ו', 'סיטרואן', 'הונדה', 'סובארו', 'פורד', 'BYD', 'טסלה', 'ג׳ילי', 'MG', 'שקודה', 'מרצדס', 'BMW', 'אאודי', 'וולוו', 'לקסוס', 'דאצ׳יה', 'סיאט', 'אופל', 'ג׳יפ'];
const CAR_FUELS = ['בנזין', 'היברידי', 'פלאג-אין', 'חשמלי', 'דיזל', 'גז'];
const CAR_GEARS = ['אוטומט', 'ידני', 'רובוטי'];
const carPrice = c => fmtPrice(c.price);
function carRowHTML(c) {
const ph = (c.photos || [])[0];
return `<article class="acc-row" data-cid="${c.id}"><div class="acc-ph">${ph ? `<img data-ph="${escH(ph)}" alt="">` : '<i class="ti ti-car"></i>'}</div>
<div class="acc-main"><b><i class="ti ti-car" aria-hidden="true"></i> ${escH(c.make)} ${escH(c.model)} ${c.year}</b><span>${carPrice(c)} · ${escH(c.city)}${c.km ? ' · ' + nf.format(c.km) + ' ק״מ' : ''}</span>
<span class="st st-${c.status}">${STATUS_LABEL[c.status]}</span>${c.status === 'rejected' && c.reject_reason ? `<small class="tv-err">סיבה: ${escH(c.reject_reason)}</small>` : ''}</div>
<div class="acc-btns">${c.status === 'approved' ? `<button class="tl" data-view-car="uc${c.id}"><i class="ti ti-eye"></i>צפייה</button>` : ''}${c.status !== 'removed' ? `<button class="tl" data-edit-car="${c.id}"><i class="ti ti-pencil"></i>עריכה</button><button class="tl" data-remove-car="${c.id}"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : `<button class="tl" data-edit-car="${c.id}"><i class="ti ti-refresh"></i>פרסום מחדש</button>`}</div></article>`;
}
async function openCarEditor(id) {
const u = Backend.user(); if (!u) { startCarPublish(); return; } if (profileIncomplete(u)) { needProfile(); return; } if (!closePrjForm()) return;
const c = id ? (await Backend.myCars()).find(x => String(x.id) === String(id)) : null;
const box = pubOpen(c ? 'עריכת מודעת רכב' : 'פרסום רכב', 'car');
ACC.kind = 'car'; ACC.editing = id || 'new'; ACC.newPhotos = []; ACC.keptPhotos = c ? [...(c.photos || [])] : []; ACC.video = c && c.video || null; ACC.newVideo = null;
const v = (k, d = '') => escH(c && c[k] != null ? c[k] : d), sel = (k, x) => c && String(c[k]) === String(x) ? ' selected' : '';
const yNow = new Date().getFullYear(), years = Array.from({ length: yNow - 1989 }, (_, i) => yNow + 1 - i);
const FUEL_IC = { 'בנזין': 'ti-gas-station', 'היברידי': 'ti-leaf', 'פלאג-אין': 'ti-plug-connected', 'חשמלי': 'ti-bolt', 'דיזל': 'ti-droplet', 'גז': 'ti-flame' };
const GEAR_IC = { 'אוטומט': 'ti-automatic-gearbox', 'ידני': 'ti-manual-gearbox', 'רובוטי': 'ti-steering-wheel' };
const chk = (k, x, d) => (c ? String(c[k]) === String(x) : d) ? ' checked' : '';
box.innerHTML = `<form id="carForm" class="adv-form adv-req lst-form pub-form" novalidate>
${c && c.status === 'approved' ? '<p class="demo-note"><i class="ti ti-info-circle"></i>המודעה באוויר. אחרי שמירה היא תחזור לבדיקה קצרה לפני שהשינויים יופיעו.</p>' : ''}
<section class="pub-step" data-title="יצרן ודגם">
<fieldset><legend>איזה רכב?</legend>
<div class="adv-2"><label><span>יצרן *</span><input name="make" required maxlength="40" list="carMakes" data-ac="maker" value="${v('make')}" autocomplete="off" placeholder="למשל: BYD, טויוטה"></label><label><span>דגם *</span><input name="model" required maxlength="60" value="${v('model')}" placeholder="למשל: קורולה היברידית"></label></div>
<datalist id="carMakes">${CAR_MAKES.map(m => `<option value="${m}">`).join('')}</datalist>
<label><span>סוג</span><select name="body">${Object.entries(CAR_BODY).map(([k, t]) => `<option value="${k}"${sel('body', k)}>${t}</option>`).join('')}</select></label>
<label><span>מספר רישוי (לא חובה)</span><input name="plate" inputmode="numeric" dir="ltr" maxlength="10" value="${v('plate')}" placeholder="12-345-67"></label>
<p class="pub-help">עם מספר רישוי, קונים יכולים לבדוק את הרכב במאגר של משרד התחבורה בלחיצה. זה מגדיל אמון.</p></fieldset></section>
<section class="pub-step" data-title="שנה וקילומטראז׳" hidden>
<fieldset><legend>שנה וקילומטראז׳</legend>
<div class="adv-2"><label><span>שנה *</span><select name="year" required>${years.map(y => `<option${sel('year', y) || (!c && y === yNow - 3 ? ' selected' : '')}>${y}</option>`).join('')}</select></label>
<label><span>קילומטראז׳</span><input name="km" type="number" inputmode="numeric" min="0" max="3000000" value="${v('km')}"></label></div></fieldset></section>
<section class="pub-step" data-title="סוג הנעה" hidden>
<fieldset><legend>סוג הנעה</legend><div class="pub-tiles">${CAR_FUELS.map((x, i) => `<label class="tile"><input type="radio" name="fuel" value="${x}"${chk('fuel', x, i === 0)}><span><i class="ti ${FUEL_IC[x] || 'ti-engine'}" aria-hidden="true"></i>${x}</span></label>`).join('')}</div></fieldset></section>
<section class="pub-step" data-title="יד ותיבת הילוכים" hidden>
<fieldset><legend>יד</legend><div class="pub-chips seg-chips">${[0, 1, 2, 3, 4, 5, 6].map(h => `<label class="chk"><input type="radio" name="hand" value="${h}"${chk('hand', h, h === 1)}><span>${h === 0 ? 'חדש (0 ק״מ)' : handTxt(h)}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>תיבת הילוכים</legend><div class="pub-tiles">${CAR_GEARS.map((x, i) => `<label class="tile"><input type="radio" name="gear" value="${x}"${chk('gear', x, i === 0)}><span><i class="ti ${GEAR_IC[x]}" aria-hidden="true"></i>${x}</span></label>`).join('')}</div></fieldset></section>
<section class="pub-step" data-title="תמונות וסרטון" hidden>
<fieldset><legend>תמונות (עד 12)</legend><p class="pub-help">התמונה הראשונה היא הראשית.</p><div class="lst-photos" id="lstPhotos"></div>
<label class="ed-drop"><input type="file" id="lstFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-photo-plus"></i><b>הוספת תמונות</b><span>מקדימה, מאחור, מהצד ומבפנים. מומלץ לטשטש את לוחית הרישוי אם לא רוצים שתופיע.</span></label></fieldset>
<fieldset><legend>סרטון קצר ל-Reels (לא חובה)</legend><div id="lstVideo"></div>
<label class="ed-drop"><input type="file" id="lstVid" accept="video/mp4,video/webm,video/quicktime"><i class="ti ti-video-plus"></i><b>הוספת סרטון</b><span>סרטון אנכי מהטלפון, עד 60 שניות ועד 50MB. מופיע ב-Reels רכב באפליקציה.</span></label></fieldset></section>
<section class="pub-step" data-title="מחיר ופרסום" hidden>
<fieldset><legend>מחיר ומיקום</legend>
<div class="adv-2"><label><span>מחיר (₪) *</span><input name="price" type="number" inputmode="numeric" min="500" max="99999999" required value="${v('price')}"></label>
<label><span>עיר *</span><input name="city" required maxlength="40" data-ac="city" data-strict value="${v('city')}" autocomplete="off"></label></div>
<datalist id="carCities">${Object.keys(CITY_CENTER).map(x => `<option value="${x}">`).join('')}</datalist>
<label><span>תיאור</span><textarea name="description" rows="4" maxlength="2000" placeholder="מצב הרכב, טיפולים, תוספות, סיבת מכירה…">${v('description')}</textarea></label><p class="pub-help">טיפ: מודעה עם תיאור מקבלת יותר פניות.</p></fieldset>
<fieldset><legend>לפני השליחה</legend>
<label class="chk"><input type="checkbox" name="show_phone"${c && c.show_phone === false ? "" : " checked"}><span>להציג את מספר הטלפון שלי במודעה (מוצג רק למי שלוחץ "הצגת מספר טלפון")</span></label>
<label class="chk"><input type="checkbox" name="consent" required><span>הרכב שלי או שאני מורשה למכור אותו, הפרטים נכונים, ויש לי זכות להשתמש בתמונות *</span></label></fieldset>
<div class="pub-preview"></div></section>
${pubFootHTML(c ? 'שמירה ושליחה לאישור' : 'שליחה לאישור')}</form>`;
const f = $('#carForm'), valid = bindValidation(f);
const dr = !c && pubDraftLoad('car'); if (dr) pubDraftApply(f, dr);
renderEditorPhotos(); renderEditorVideo(); if (!c) pubDraftWatch(f, 'car'); pubSteps(f, { draftKey: c ? null : 'car' });
$('#lstFiles').addEventListener('change', async e => {
const files = [...e.target.files], room = 12 - ACC.keptPhotos.length - ACC.newPhotos.length;
if (files.length > room) toast(`אפשר עוד ${Math.max(0, room)} תמונות`);
for (const file of files.slice(0, Math.max(0, room))) { try { const bm = await toBitmap(file), b = await encode(bm, 1600); if (bm.close) bm.close(); ACC.newPhotos.push(b); } catch (ex) { toast('תמונה אחת לא נקראה'); } }
e.target.value = ''; renderEditorPhotos();
});
$('#lstVid').addEventListener('change', async e => {
const file = e.target.files[0]; e.target.value = ''; if (!file) return;
if (file.size > 50 * 1024 * 1024) { toast('הסרטון גדול מ-50MB. אפשר לקצר אותו בטלפון ולנסות שוב.'); return; }
const dur = await videoDuration(file); if (dur > 61) { toast(`הסרטון ארוך מדי (${Math.round(dur)} שניות). עד 60 שניות.`); return; }
ACC.newVideo = file; ACC.video = null; renderEditorVideo();
});
f.addEventListener('submit', async e => {
e.preventDefault(); const err = $('.form-err', f); err.hidden = true;
const plate = f.plate.value.replace(/\D/g, '');
f.plate.setCustomValidity(plate && (plate.length < 5 || plate.length > 8) ? 'מספר רישוי: 5 עד 8 ספרות' : '');
if (!valid() || !f.plate.checkValidity()) { const bad = $('[aria-invalid=true]', f) || f.plate; pubShowField(bad); bad.focus(); bad.reportValidity(); return; }
const fd = new FormData(f), b = $('button[type=submit]', f), label = b.innerHTML;
const row = { show_phone: !!fd.get('show_phone'), make: fd.get('make').trim(), model: fd.get('model').trim(), year: +fd.get('year'), hand: +fd.get('hand'), km: fd.get('km') !== '' ? Math.round(+fd.get('km')) : null,
price: Math.round(+fd.get('price')), city: fd.get('city').trim(), body: fd.get('body'), fuel: fd.get('fuel'), gear: fd.get('gear'), plate: plate || null, description: fd.get('description').trim() || null };
if (!(row.price > 0)) { f.price.setCustomValidity('צריך מחיר'); f.price.reportValidity(); return; }
b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
try {
const up = ACC.newPhotos.length ? await Backend.uploadPhotos(ACC.newPhotos) : [];
row.photos = [...ACC.keptPhotos, ...up]; if (c) row.id = c.id;
row.video = ACC.newVideo ? await Backend.uploadVideo(ACC.newVideo) : ACC.video;
await Backend.saveCar(row); ACC.editing = null; ACC.kind = 'home'; pubDone('car');
} catch (ex) { console.warn(ex); b.disabled = false; b.innerHTML = label; err.textContent = 'השליחה נכשלה. בדקו חיבור ונסו שוב.'; err.hidden = false; }
});
}
function admCarHTML(c, actions) {
const o = c.owner || {};
return `<article class="adm-item${admWait(c)}" data-cid="${c.id}">
${admMedia(c, 'סרטון ל-Reels')}
<div class="adm-main"><b><i class="ti ti-car" aria-hidden="true"></i> רכב · ${escH(c.make)} ${escH(c.model)} ${c.year}</b>
<span>${carPrice(c)} · ${escH(c.city)} · ${c.hand === 0 ? 'חדש' : handTxt(c.hand || 1)}${c.km != null ? ' · ' + nf.format(c.km) + ' ק״מ' : ''} · ${CAR_BODY[c.body] || ''}${c.fuel ? ' · ' + escH(c.fuel) : ''}${c.plate ? ` · רישוי <span dir="ltr">${escH(c.plate)}</span>` : ''}</span>
${c.description ? `<p class="adm-desc">${escH(c.description)}</p>` : ''}
<small>מפרסם: ${escH(o.full_name || '—')} · ${ROLE_LABEL[o.role] || ''}${o.company ? ' · ' + escH(o.company) : ''}${o.phone ? ` · <span dir="ltr">${escH(o.phone)}</span>` : ''} · עודכן ${fmtDate(c.updated_at)}</small>
<span class="st st-${c.status}">${STATUS_LABEL[c.status]}</span>${c.reject_reason ? `<small class="tv-err">סיבת דחייה: ${escH(c.reject_reason)}</small>` : ''}</div>
<div class="adm-btns">${actions}</div></article>`;
}
async function admCarsBlock(status) {
const list = Backend.allCars ? await Backend.allCars(status).catch(() => []) : [];
if (!list.length) return '';
return `<h3 class="adm-sub"><i class="ti ti-car"></i>מודעות רכב</h3>` + list.map(c => admCarHTML(c, status === 'pending' || c.status === 'pending'
? `<button class="btn btn-primary" data-adm-car-approve="${c.id}"><i class="ti ti-check"></i>אישור</button><button class="btn btn-line" data-adm-car-reject="${c.id}"><i class="ti ti-x"></i>דחייה</button>`
: c.status === 'approved' ? `<button class="btn btn-line" data-adm-car-status="${c.id}:removed"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : `<button class="btn btn-line" data-adm-car-approve="${c.id}">אישור</button>`)).join('');
}
function initCarListings() {
document.addEventListener('click', async e => {
const t = e.target; if (!t.closest('#adminRoot')) return;
const id = el => +el || el;
const ap = t.closest('[data-adm-car-approve]'); if (ap) { await Backend.setCarStatus(id(ap.dataset.admCarApprove), 'approved'); toast('מודעת הרכב אושרה ועלתה לאתר'); renderAdmin(); loadUserCars(); return; }
const rj = t.closest('[data-adm-car-reject]'); if (rj) { const why = prompt('סיבת הדחייה (המפרסם יראה אותה):', 'חסרים פרטים או תמונות של הרכב'); if (why === null) return; await Backend.setCarStatus(id(rj.dataset.admCarReject), 'rejected', why.slice(0, 300)); toast('המודעה נדחתה'); renderAdmin(); return; }
const st = t.closest('[data-adm-car-status]'); if (st) { const [i, s] = st.dataset.admCarStatus.split(':'); await Backend.setCarStatus(id(i), s); renderAdmin(); loadUserCars(); }
});
document.addEventListener('click', e => { if (e.target.closest('#adminRoot [data-adm-prem]')) setTimeout(loadUserCars, 400); });
}
VIEWS.projects = 'פרויקטים חדשים';
const UNIT_ST = { available: ['פנוי', 'ok'], reserved: ['בהרשמה', 'mid'], sold: ['נמכר', 'no'] };
const OUTDOOR = ['מרפסת', 'גינה', 'גג'];
const DIRS = ['צפון', 'דרום', 'מזרח', 'מערב', 'צפון-מערב', 'דרום-מערב', 'צפון-מזרח', 'דרום-מזרח'];
function sampleUnits(seed, perSqm) {
const r = rng(seed), out = []; let id = 1;
for (const b of ['A', 'B']) for (let fl = 0; fl <= 5; fl++) for (let k = 0; k < 2; k++) {
const top = fl === 5, ground = fl === 0, rooms = top || ground ? 5 : k ? 3 : 4;
const sqm = top ? 150 + Math.round(r() * 20) : rooms === 5 ? 124 + Math.round(r() * 12) : rooms === 4 ? 104 + Math.round(r() * 8) : 82 + Math.round(r() * 8);
const x = r(), status = x < .5 ? 'available' : x < .68 ? 'reserved' : 'sold';
out.push({ id: seed * 100 + id++, building: b, number: String(fl * 2 + k + 1), floor: fl, rooms, sqm, outdoor_type: ground ? 'גינה' : top ? 'גג' : 'מרפסת',
outdoor_sqm: ground ? 55 + Math.round(r() * 25) : top ? 60 + Math.round(r() * 20) : 11 + Math.round(r() * 6), direction: DIRS[(fl + k * 3 + (b === 'B' ? 1 : 0)) % DIRS.length],
price: Math.round((sqm * perSqm * (1 + fl * .015) + (top ? 600000 : 0)) / 10000) * 10000, status, plan: null });
}
return out;
}
const SAMPLE_PROJECTS = [
{ id: 'demo1', sample: true, name: 'פרויקט לדוגמה בהרצליה', city: 'הרצליה', hood: 'מרכז העיר', address: '', company: 'יזם לדוגמה', delivery: 'סוף 2027',
description: 'שני בניינים בני 6 קומות, דירות 3–5 חדרים, דירות גן ופנטהאוזים. פרויקט לדוגמה בלבד: הנתונים והמחירים להמחשה.', photos: [imgURL(CONFIG.buildings[0].image, 900)], units: sampleUnits(7, 32000) },
{ id: 'demo2', sample: true, name: 'פרויקט לדוגמה בראשון לציון', city: 'ראשון לציון', hood: 'מערב העיר', address: '', company: 'קבלן לדוגמה', delivery: 'אמצע 2028',
description: 'שכונה חדשה ליד פארק. פרויקט לדוגמה בלבד: הנתונים והמחירים להמחשה.', photos: [imgURL(CONFIG.buildings[1].image, 900)], units: sampleUnits(11, 24000) }
];
const PRJ = { list: SAMPLE_PROJECTS.slice(), cur: null, f: { b: 'all', r: 'all', s: 'all', min: 0, q: '' }, cmp: [], diff: false };
const prjById = id => PRJ.list.find(p => String(p.id) === String(id));
const unitTitle = u => `דירה ${escH(u.number)} · בניין ${escH(u.building)}`;
const CUR_SYM = { ILS: '₪', EUR: '€', USD: '$', AED: 'AED ', GBP: '£' };
const curSym = c => CUR_SYM[c || 'ILS'] || '₪';
const PRJ_TYPES = [['apartment', 'דירות'], ['studio', 'סטודיו'], ['penthouse', 'פנטהאוזים'], ['villa', 'וילות / בתים'], ['mixed', 'כמה סוגים']];
const prjTypeName = k => (PRJ_TYPES.find(t => t[0] === k) || [])[1] || '';
function moneyIn(cur, n) { if (!cur || cur === 'ILS') return short(n); const s = curSym(cur); return n >= 1e6 ? s + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : s + nf.format(n); }
const curOf = () => ((typeof PRJ !== 'undefined' && prjById(PRJ.cur)) || {}).currency;
const unitPrice = u => u.price ? moneyIn(curOf(), u.price) : 'מחיר בפנייה';
const unitOut = u => u.outdoor_sqm ? `${u.outdoor_type || 'מרפסת'} ${u.outdoor_sqm} מ״ר` : '';
function planSVG(u) {
const beds = Math.max(1, Math.floor(u.rooms || 3) - 2), W = 320, H = 210, out = u.outdoor_sqm ? 46 : 0, iw = W - out - 8;
const cell = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" style="fill:var(--paper);stroke:var(--ink-3);stroke-width:2"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" style="fill:var(--ink-2);font:700 11px var(--font)">${t}</text>`;
let s = cell(4, 4, iw * .55, 100, 'סלון') + cell(4 + iw * .55, 4, iw * .25, 100, 'מטבח') + cell(4 + iw * .8, 4, iw * .2, 100, 'ממ״ד');
const bw = (iw * .8) / beds; for (let i = 0; i < beds; i++) s += cell(4 + i * bw, 104, bw, 102, i === 0 ? 'הורים' : 'חדר');
s += cell(4 + iw * .8, 104, iw * .2, 102, 'רחצה');
if (out) s += `<rect x="${W - out}" y="4" width="${out - 4}" height="202" rx="3" style="fill:rgb(var(--brand-rgb) / .12);stroke:var(--brand-2);stroke-dasharray:4 3"/><text x="${W - out / 2 - 2}" y="110" text-anchor="middle" transform="rotate(-90 ${W - out / 2 - 2} 110)" style="fill:var(--brand-d);font:700 11px var(--font)">${u.outdoor_type || 'מרפסת'}</text>`;
return `<svg class="plan-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="סכמה להמחשה של דירת ${u.rooms} חדרים">${s}</svg>`;
}
const planHTML = u => u.plan ? `<img class="unit-plan" src="${escH(u.plan)}" alt="תוכנית ${unitTitle(u)}">` : ((PRJ.list.find(p => p.id === PRJ.cur) || {}).sample ? `<div class="unit-plan sch">${planSVG(u)}<small>סכמה להמחשה — לא התוכנית האמיתית</small></div>` : '');   // פרויקט אמיתי בלי תוכנית: בלי סכמה
function prjCounts(p) { const c = { total: p.units.length, available: 0, reserved: 0, sold: 0 }; p.units.forEach(u => c[u.status]++); return c; }
function prjCardHTML(p) {
const c = prjCounts(p), av = p.units.filter(u => u.status === 'available' && u.price), min = av.length ? Math.min(...av.map(u => u.price)) : 0;
return `<article class="card prj-card${p.premium ? ' prem' : ''}" data-prj="${escH(p.id)}" tabindex="0" role="button" aria-label="${escH(p.name)}">
<div class="prj-ph">${p.photos && p.photos[0] ? phImg(p.photos[0], "card") : '<i class="ti ti-building-skyscraper"></i>'}${p.sample ? '<span class="rl-chip dark">דוגמה</span>' : ''}${p.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}</div>
<div class="prj-body"><h3>${escH(p.name)}</h3><p class="where">${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)}${p.delivery ? ' · אכלוס <span>' + escH(p.delivery) + '</span>' : ''}</p>
<div class="prj-stats"><span class="st-dot ok">${c.available} פנויות</span><span class="st-dot mid">${c.reserved} בהרשמה</span><span class="st-dot no">${c.sold} נמכרו</span></div>
<div class="prj-foot"><small>${escH(p.company || '')}</small>${min ? `<b>החל מ-${moneyIn(p.currency, min)}</b>` : ''}</div></div></article>`;
}
function renderProjects() {
const root = $('#projectsRoot'); if (!root) return;
const p = PRJ.cur && prjById(PRJ.cur);
if (!p) {
PRJ.cur = null;
root.innerHTML = `<div class="page-head"><p class="crumbs"><a href="#top">דף הבית</a><i class="ti ti-chevron-left"></i>פרויקטים חדשים</p>
<h1>פרויקטים חדשים</h1><p class="lead">דירות חדשות מיזמים וקבלנים: מה פנוי, מה בהרשמה ומה נמכר — בטבלה אחת, עם השוואה בין דירות.</p>
<button type="button" class="btn btn-primary btn-lg" data-prj-publish><i class="ti ti-building-plus"></i>יזמים וקבלנים: פרסום פרויקט</button>
<button type="button" class="btn btn-line btn-lg" data-prj-quote><i class="ti ti-speakerphone"></i>הצעת מחיר לפרסום</button></div>
<div class="prj-grid">${PRJ.list.filter(p => !p.country || p.country === 'IL').slice().sort((a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0) || (a.sample ? 1 : 0) - (b.sample ? 1 : 0)).map(prjCardHTML).join('')}</div>`;
return;
}
const c = prjCounts(p), f = PRJ.f, rooms = [...new Set(p.units.map(u => +u.rooms).filter(Boolean))].sort((a, b) => a - b), blds = [...new Set(p.units.map(u => u.building))].sort();
const maxSqm = Math.max(50, ...p.units.map(u => u.sqm || 0)), last = p.units.map(u => u.updated_at).filter(Boolean).sort().pop();
const seg = (k, vals, lab) => `<div class="uf-row"><span class="uf-lab">${lab}</span><div class="uf-chips" role="group" aria-label="${lab.replace(/<[^>]*>/g, "")}"><button type="button" data-uf="${k}:all" aria-pressed="${f[k] === 'all'}">הכול</button>${vals.map(([v, t]) => `<button type="button" data-uf="${k}:${v}" aria-pressed="${String(f[k]) === String(v)}">${t}</button>`).join('')}</div></div>`;
root.innerHTML = `<div class="page-head prj-head"><p class="crumbs"><a href="#projects" data-prj-back>פרויקטים חדשים</a><i class="ti ti-chevron-left"></i>${escH(p.name)}</p>
<h1>${escH(p.name)}${p.sample ? ' <span class="sample">דוגמה</span>' : ''}</h1>
<p class="lead">${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)}${p.country && p.country !== 'IL' ? ', ' + escH((AB.find(c => c.code === p.country) || {}).name || '') : ''}${p.address ? ' · ' + escH(p.address) : ''}${p.delivery ? ' · אכלוס משוער ' + escH(p.delivery) : ''}${p.company ? ' · ' + escH(p.company) : ''}</p>
<div class="prj-acts">${!p.sample && typeof msgBtnHTML === 'function' ? msgBtnHTML('project', String(p.id).slice(1), p.name) : ''}<button type="button" class="btn btn-line" data-shr="p:${escH(p.id)}"><i class="ti ti-share-3"></i>שיתוף הפרויקט</button></div>${!p.sample && typeof agCardSlot === 'function' ? agCardSlot('project', String(p.id).slice(1)) : ''}
${p.description ? `<p class="prj-desc"${UC(!p.sample)}>${escH(p.description)}</p>` : ''}
${p.photos && p.photos.length ? `<div class="prj-strip">${p.photos.map(ph => `<img src="${escH(ph)}" alt="" loading="lazy">`).join('')}</div>` : ''}${p.video ? vidHTML(p) : ''}</div>
<div class="unit-board panel">
<div class="ub-top"><div class="ub-counts"><span class="ub-c"><i class="ti ti-list"></i>סה״כ <b>${c.total}</b></span><span class="ub-c st-dot ok">פנוי <b>${c.available}</b></span><span class="ub-c st-dot mid">בהרשמה <b>${c.reserved}</b></span><span class="ub-c st-dot no">נמכר <b>${c.sold}</b></span></div>
<span class="ub-live">${p.sample ? 'נתוני דוגמה' : `<i class="ti ti-point-filled"></i>מתעדכן על ידי היזם${last ? ' · עודכן ' + new Date(last).toLocaleDateString(LOCALE) : ''}`}</span></div>
<div class="ub-filters">
${blds.length > 1 ? seg('b', blds.map(b => [b, b]), '<i class="ti ti-building"></i>בניין') : ''}
${seg('r', rooms.map(r => [r, r]), '<i class="ti ti-bed"></i>חדרים')}
${seg('s', [['available', 'פנוי'], ['reserved', 'בהרשמה'], ['sold', 'נמכר']], '<i class="ti ti-tag"></i>סטטוס')}
<div class="uf-row"><label class="uf-lab" for="ufMin"><i class="ti ti-ruler-measure"></i>משטח</label><input type="range" id="ufMin" min="0" max="${maxSqm}" step="5" value="${f.min}"><output id="ufMinO">${f.min ? f.min + '+ מ״ר' : 'הכול'}</output></div>
<label class="car-q"><i class="ti ti-search"></i><input id="ufQ" type="search" placeholder="מספר דירה, כיוון…" value="${escH(f.q)}" aria-label="חיפוש דירה"></label>
</div>
<div class="unit-list" id="unitList"></div></div>
<div class="cmp-bar" id="uCmpBar" hidden><span id="uCmpTxt"></span><button type="button" class="btn btn-primary" data-ucmp-go><i class="ti ti-columns"></i>השוואה</button><button type="button" class="btn btn-ghost" data-ucmp-clear>ניקוי</button></div>`;
renderUnits();
}
function filteredUnits(p) {
const f = PRJ.f, q = f.q.trim();
return p.units.filter(u => (f.b === 'all' || u.building === f.b) && (f.r === 'all' || +u.rooms === +f.r) && (f.s === 'all' || u.status === f.s) && (!f.min || (u.sqm || 0) >= f.min)
&& (!q || [u.number, u.building, u.direction, u.outdoor_type].join(' ').includes(q)))
.sort((a, b) => a.building.localeCompare(b.building) || (a.floor - b.floor) || String(a.number).localeCompare(String(b.number), 'he', { numeric: true }));
}
function renderUnits() {
const p = prjById(PRJ.cur), box = $('#unitList'); if (!p || !box) return;
const list = filteredUnits(p);
box.innerHTML = list.length ? list.map(u => `<article class="unit-row st-${u.status}" data-unit="${u.id}" tabindex="0" role="button" aria-label="${unitTitle(u)} — ${UNIT_ST[u.status][0]}">
<span class="u-num">${escH(u.number)}</span>
<div class="u-main"><b>${unitTitle(u)}</b><span>${u.rooms ? u.rooms + ' חדרים' : ''}${u.sqm ? ' · ' + u.sqm + ' מ״ר' : ''}${u.floor != null ? ' · קומה ' + u.floor : ''}${unitOut(u) ? ' · ' + unitOut(u) : ''}</span></div>
<span class="u-st ${UNIT_ST[u.status][1]}">${UNIT_ST[u.status][0]}</span>
<span class="u-price">${u.status === 'sold' ? '' : unitPrice(u)}</span>
<button type="button" class="u-cmp" data-ucmp="${u.id}" aria-pressed="${PRJ.cmp.includes(u.id)}" aria-label="הוספה להשוואה"><i class="ti ${PRJ.cmp.includes(u.id) ? 'ti-check' : 'ti-plus'}"></i></button></article>`).join('')
: '<p class="empty">אין דירות שמתאימות לסינון.</p>';
const bar = $('#uCmpBar'); if (bar) { bar.hidden = !PRJ.cmp.length; $('#uCmpTxt').textContent = PRJ.cmp.length === 1 ? 'נבחרה דירה אחת — בחרו עוד אחת' : `נבחרו ${PRJ.cmp.length} דירות`; $('[data-ucmp-go]').disabled = PRJ.cmp.length < 2; }
}
function openUnit(id) {
const p = prjById(PRJ.cur), u = p && p.units.find(x => String(x.id) === String(id)); if (!u) return;
openDlg('html', { wide: true, html: `<div class="unit-dlg">${planHTML(u)}
<div><p class="eyebrow">${escH(p.name)}</p><h3 id="dlgTitle">${unitTitle(u)}</h3>
<div class="unit-dlg-top"><span class="u-st ${UNIT_ST[u.status][1]}">${UNIT_ST[u.status][0]}</span><b class="car-price num">${u.status === 'sold' ? '' : unitPrice(u)}</b></div>
<dl class="car-spec"><div><dt>חדרים</dt><dd>${u.rooms || '—'}</dd></div><div><dt>שטח</dt><dd>${u.sqm ? u.sqm + ' מ״ר' : '—'}</dd></div><div><dt>קומה</dt><dd>${u.floor != null ? u.floor : '—'}</dd></div>
${u.outdoor_sqm ? `<div><dt>${escH(u.outdoor_type || 'מרפסת')}</dt><dd>${u.outdoor_sqm} מ״ר</dd></div>` : ''}${u.direction ? `<div><dt>כיוון</dt><dd>${escH(u.direction)}</dd></div>` : ''}${u.price && u.sqm ? `<div><dt>מחיר למ״ר</dt><dd>${curSym(p.currency)}${nf.format(Math.round(u.price / u.sqm))}</dd></div>` : ''}</dl>
${p.sample ? '<p class="demo-note"><i class="ti ti-info-circle"></i>דירה לדוגמה. הנתונים והמחיר להמחשה בלבד.</p>' : ''}
<div class="tv-actions">${u.status !== 'sold' ? `<button class="btn btn-primary" data-unit-lead="${u.id}"><i class="ti ti-message"></i>אני מעוניין/ת בדירה</button>` : ''}
<button class="btn btn-line" data-ucmp="${u.id}" aria-pressed="${PRJ.cmp.includes(u.id)}"><i class="ti ti-columns"></i>${PRJ.cmp.includes(u.id) ? 'בהשוואה' : 'להשוואה'}</button>
${u.price && (!p.currency || p.currency === 'ILS') ? `<button class="btn btn-line" data-unit-mort="${u.id}"><i class="ti ti-calculator"></i>מחשבון משכנתא</button>` : ''}
<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(unitShareText(p, [u]))}"><i class="ti ti-brand-whatsapp"></i>שליחה בוואטסאפ</a></div></div></div>` });
}
function unitShareText(p, units) {
const line = u => `• ${u.number ? 'דירה ' + u.number : ''} בניין ${u.building}: ${u.rooms || '?'} חד׳, ${u.sqm || '?'} מ״ר, קומה ${u.floor != null ? u.floor : '?'}${unitOut(u) ? ', ' + unitOut(u) : ''} — ${UNIT_ST[u.status][0]}${u.price && u.status !== 'sold' ? ', ' + moneyIn(p.currency, u.price) : ''}`;
return `${p.name} (${p.city})${p.sample ? ' — דוגמה' : ''}\n${units.map(line).join('\n')}\n${location.origin + location.pathname}#projects`;
}
function openUnitCompare() {
const p = prjById(PRJ.cur); if (!p) return;
const us = PRJ.cmp.map(id => p.units.find(u => u.id === id)).filter(Boolean); if (us.length < 2) return;
const rows = [['בניין', u => u.building], ['מצב', u => UNIT_ST[u.status][0]], ['חדרים', u => u.rooms || '—'], ['שטח', u => u.sqm ? u.sqm + ' מ״ר' : '—', u => u.sqm || 0],
['מרפסת / גינה', u => unitOut(u) || '—', u => u.outdoor_sqm || 0], ['קומה', u => u.floor != null ? u.floor : '—'], ['כיוון', u => u.direction || '—'],
['מחיר', u => u.status === 'sold' ? '—' : unitPrice(u)], ['מחיר למ״ר', u => u.price && u.sqm ? curSym(p.currency) + nf.format(Math.round(u.price / u.sqm)) : '—', u => u.price && u.sqm ? -u.price / u.sqm : -Infinity]];
const body = () => rows.map(([t, fmt, best]) => {
const vals = us.map(fmt); if (PRJ.diff && vals.every(v => String(v) === String(vals[0]))) return '';
const b = best ? Math.max(...us.map(best)) : null;
return `<tr><th>${t}</th>${us.map((u, i) => `<td class="${best && best(u) === b && b !== 0 && b !== -Infinity && us.filter(x => best(x) === b).length < us.length ? 'best' : ''}">${escH(String(vals[i]))}${best && best(u) === b && b !== 0 && b !== -Infinity && us.filter(x => best(x) === b).length < us.length ? ' <i class="ti ti-star-filled" aria-label="הכי טוב"></i>' : ''}</td>`).join('')}</tr>`;
}).join('');
openDlg('html', { wide: true, html: `<h3 id="dlgTitle">השוואת דירות · ${escH(p.name)}</h3>
<div class="ucmp-top"><label class="chk"><input type="checkbox" id="uDiff"${PRJ.diff ? ' checked' : ''}><span>רק הבדלים</span></label>
<a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(unitShareText(p, us))}"><i class="ti ti-brand-whatsapp"></i>שליחה בוואטסאפ</a></div>
<div class="cp-wrap"><table class="ucmp-table"><thead><tr><th></th>${us.map(u => `<th><div class="ucmp-plan">${u.plan ? `<img src="${escH(u.plan)}" alt="">` : planSVG(u)}</div>דירה ${escH(u.number)}</th>`).join('')}</tr></thead><tbody id="uCmpBody">${body()}</tbody></table></div>
${p.sample ? '<p class="sm">נתוני דוגמה. התוכניות הן סכמות להמחשה.</p>' : ''}`,
after() { $('#uDiff').addEventListener('change', e => { PRJ.diff = e.target.checked; $('#uCmpBody').innerHTML = body(); }); } });
}
function toggleUnitCmp(id) {
id = +id || id; const i = PRJ.cmp.indexOf(id);
if (i >= 0) PRJ.cmp.splice(i, 1); else { if (PRJ.cmp.length >= 3) { toast('אפשר להשוות עד 3 דירות'); return; } PRJ.cmp.push(id); }
renderUnits(); $$('#dlgBody [data-ucmp]').forEach(b => { const on = PRJ.cmp.includes(+b.dataset.ucmp || b.dataset.ucmp); b.setAttribute('aria-pressed', on); b.innerHTML = `<i class="ti ti-columns"></i>${on ? 'בהשוואה' : 'להשוואה'}`; });
}
function openUnitLead(u) {
const p = prjById(PRJ.cur);
openDlg('html', { html: `<h3 id="dlgTitle">התעניינות: ${unitTitle(u)}</h3><p class="tv-sub">${escH(p.name)}. הפרטים יועברו ליזם${p.sample ? ' (בפרויקט לדוגמה — לא נשלח לאף יזם)' : ''}.</p>
<form id="unitLeadForm" class="adv-form" novalidate><label>שם *<input name="name" required maxlength="80" autocomplete="name"></label>
<label>טלפון *<input name="phone" type="tel" required inputmode="tel" dir="ltr" maxlength="30" autocomplete="tel"></label><label>הודעה<textarea name="msg" rows="3" maxlength="1000"></textarea></label>${HONEY}
<label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>
<div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit">שליחה</button></form>`,
after() {
const f = $('#unitLeadForm'), valid = bindValidation(f), opened = Date.now();
f.addEventListener('submit', async e => {
e.preventDefault(); if (!valid()) { $('[aria-invalid=true]', f)?.focus(); return; }
const b = $('button[type=submit]', f); b.disabled = true;
const d = Object.fromEntries(new FormData(f)); d.project = p.name; d.unit = `דירה ${u.number}, בניין ${u.building}, ${u.rooms} חד׳, ${u.sqm} מ״ר`;
const r = await submitLead('unit', d, opened);
if (FAIL[r]) { const err = $('.form-err', f); err.textContent = FAIL[r]; err.hidden = false; b.disabled = false; return; }
f.outerHTML = `<p class="form-ok"><i class="ti ti-circle-check"></i>${OK[r] || OK.sent}</p>`;
});
} });
}
async function loadProjects() {
try {
const rows = await Backend.publicProjects();
PRJ.list = [...rows.map(p => ({ ...noTags(p), id: 'p' + p.id, sample: false, country: p.country || 'IL', currency: p.currency || 'ILS', units: (p.units || []).map(u => ({ ...noTags(u), rooms: u.rooms != null ? +u.rooms : null })) })), ...SAMPLE_PROJECTS, ...SAMPLE_ABROAD];   // SAMPLE_ABROAD מוגדר ב-app28.js (נטען לפני שהפונקציה רצה)
dispatchEvent(new Event('np:projects'));
if (curView === 'projects') renderProjects();
} catch (e) { console.warn('טעינת פרויקטים נכשלה', e); }
}
function startProjectPublish() {
const u = Backend.user();
if (!u) { openAuth({ role: 'developer', title: 'הצטרפות יזמים וקבלנים', next: 'project' }); return; }
if (!['developer', 'admin'].includes(u.role)) { toast('פרסום פרויקטים פתוח ליזמים וקבלנים. אפשר לשנות את התפקיד בפרופיל.'); goTo('account'); return; }
goTo('account'); setTimeout(() => openProjectEditor(), 200);
}
async function renderMyProjects(root) {
const u = Backend.user(); if (!u || !['developer', 'admin'].includes(u.role) || !Backend.myProjects) return;
const list = await Backend.myProjects().catch(() => []);
const units = await Promise.all(list.map(p => Backend.projectUnits(p.id).catch(() => [])));
const sec = document.createElement('section'); sec.className = 'panel prj-acc';
sec.innerHTML = `<div class="prj-acc-head"><h2 class="acc-h2"><i class="ti ti-building-skyscraper"></i> הפרויקטים שלי <small>${list.length}</small></h2><button class="btn btn-primary" data-prj-new><i class="ti ti-building-plus"></i>פרויקט חדש</button></div>
${list.length ? `<div class="acc-list">${list.map((p, i) => { const us = units[i], av = us.filter(x => x.status === 'available').length;
return `<article class="acc-row"><div class="acc-ph"><i class="ti ti-building"></i></div><div class="acc-main"><b>${escH(p.name)}</b><span>${escH(p.city)} · ${us.length} דירות · ${av} פנויות</span>
<span class="st st-${p.status}">${STATUS_LABEL[p.status]}</span>${p.status === 'rejected' && p.reject_reason ? `<small class="tv-err">סיבה: ${escH(p.reject_reason)}</small>` : ''}</div>
<div class="acc-btns"><button class="tl" data-prj-units="${p.id}"><i class="ti ti-table"></i>דירות ומצב</button><button class="tl" data-prj-edit="${p.id}"><i class="ti ti-pencil"></i>פרטי הפרויקט</button>${p.status === 'approved' ? `<button class="tl" data-prj-view="p${p.id}"><i class="ti ti-eye"></i>צפייה</button>` : ''}${p.status !== 'removed' ? `<button class="tl" data-prj-remove="${p.id}"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : ''}</div></article>`; }).join('')}</div>`
: '<p class="tv-hint">עוד אין פרויקטים. פותחים פרויקט, מוסיפים את הדירות, ומעדכנים מה פנוי ומה נמכר — הגולשים רואים את זה מיד.</p>'}
<p class="prj-quote-line">רוצים חשיפה גדולה יותר? <button type="button" class="tl" data-prj-quote>הצעת מחיר לפרסום</button></p>
<div id="prjEditor"></div>`;
const grid = $('.acc-grid', root); if (grid) grid.after(sec); else root.append(sec);
}
function closePrjForm() {
const f = $('#prjForm'); if (!f) return true;
const changed = formDirty(f) || ACC.newPhotos.length || ACC.newVideo || f._was !== JSON.stringify([ACC.keptPhotos, ACC.video]);
if (changed && !confirm('בטופס הפרויקט יש שינויים שלא נשמרו. לסגור אותו בלי לשמור?')) return false;
$('#prjEditor').innerHTML = ''; return true;
}
async function openProjectEditor(id) {
const box = $('#prjEditor'); if (!box) return;
const u = Backend.user(); if (profileIncomplete(u)) { toast('קודם משלימים את הפרופיל'); return; }
const p = id ? (await Backend.myProjects()).find(x => String(x.id) === String(id)) : null;
ACC.editing = null; const le = $('#lstEditor'); if (le) le.innerHTML = '';
ACC.newPhotos = []; ACC.keptPhotos = p ? [...(p.photos || [])] : []; ACC.video = p && p.video || null; ACC.newVideo = null;
const v = k => escH(p && p[k] != null ? p[k] : '');
box.innerHTML = `<form id="prjForm" class="adv-form adv-req lst-form" novalidate><h3 class="acc-h2">${p ? 'פרטי הפרויקט' : 'פרויקט חדש'}</h3>
${p && p.status === 'approved' ? '<p class="demo-note"><i class="ti ti-info-circle"></i>הפרויקט באוויר. שינוי בפרטים מחזיר אותו לבדיקה קצרה. עדכון מצב דירות ומחירים — לא.</p>' : ''}
<label><span>שם הפרויקט *</span><input name="name" required maxlength="80" value="${v('name')}"></label>
<div class="adv-2"><label><span>עיר *</span><input name="city" required maxlength="40" data-ac="city" value="${v('city')}" autocomplete="off"></label><label><span>שכונה</span><input name="hood" maxlength="60" value="${v('hood')}"></label></div>
<datalist id="carCitiesP">${Object.keys(CITY_CENTER).map(x => `<option value="${x}">`).join('')}</datalist>
<div class="adv-2"><label><span>מדינה</span><select name="country">${[['IL', 'ישראל'], ...AB.map(c => [c.code, c.name])].map(([k, t]) => `<option value="${k}"${(p ? p.country || 'IL' : 'IL') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
<label><span>מטבע המחירים</span><select name="currency">${Object.keys(CUR_SYM).map(k => `<option value="${k}"${(p ? p.currency || 'ILS' : 'ILS') === k ? ' selected' : ''}>${k} ${CUR_SYM[k].trim()}</option>`).join('')}</select></label></div>
<div class="adv-2"><label><span>סוג נכס</span><select name="prop_type"><option value="">לא צוין</option>${PRJ_TYPES.map(([k, t]) => `<option value="${k}"${p && p.prop_type === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
<label><span>תשואה צפויה לפי היזם (%)</span><input name="exp_yield" type="number" min="0" max="30" step="0.1" inputmode="decimal" placeholder="לא חובה" value="${p && p.exp_yield != null ? escH(p.exp_yield) : ''}"></label></div>
<div class="adv-2"><label><span>כתובת / מתחם</span><input name="address" maxlength="100" value="${v('address')}"></label><label><span>אכלוס משוער</span><input name="delivery" maxlength="40" placeholder="למשל: סוף 2027" value="${v('delivery')}"></label></div>
<label><span>תיאור</span><textarea name="description" rows="4" maxlength="3000">${v('description')}</textarea></label>
<fieldset><legend>הדמיות ותמונות (עד 8)</legend><div class="lst-photos" id="lstPhotos"></div>
<label class="ed-drop"><input type="file" id="lstFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-photo-plus"></i><b>הוספת תמונות</b><span>הדמיות של הפרויקט מסומנות באתר כ"הדמיה" על ידיכם בתיאור.</span></label></fieldset>
<fieldset><legend>סרטון קצר ל-Reels (לא חובה)</legend><div id="lstVideo"></div>
<label class="ed-drop"><input type="file" id="lstVid" accept="video/mp4,video/webm,video/quicktime"><i class="ti ti-video-plus"></i><b>הוספת סרטון</b><span>סרטון אנכי מהטלפון, עד 60 שניות ועד 50MB. מופיע ב-Reels, בדף הבית ובעמוד הפרויקט.</span></label></fieldset>
<label class="chk"><input type="checkbox" name="consent" required><span>אני מורשה לשווק את הפרויקט, הפרטים נכונים, ויש לי זכות להשתמש בתמונות *</span></label>
<div class="form-err" role="alert" hidden></div>
<div class="tv-actions"><button class="btn btn-primary btn-lg" type="submit"><i class="ti ti-send"></i>${p ? 'שמירה ושליחה לאישור' : 'שליחה לאישור'}</button><button class="btn btn-line" type="button" data-prj-cancel>ביטול</button></div></form>`;
const f = $('#prjForm'), valid = bindValidation(f); f._was = JSON.stringify([ACC.keptPhotos, ACC.video]); renderEditorPhotos(); renderEditorVideo();
$('#lstVid').addEventListener('change', async e => { const file = e.target.files[0]; e.target.value = ''; if (file) await pickEditorVideo(file); });
f.country.addEventListener('change', () => { f.currency.value = { IL: 'ILS', AE: 'AED', US: 'USD', GE: 'USD' }[f.country.value] || 'EUR'; });
$('#lstFiles').addEventListener('change', async e => {
const files = [...e.target.files], room = 8 - ACC.keptPhotos.length - ACC.newPhotos.length;
for (const file of files.slice(0, Math.max(0, room))) { try { const bm = await toBitmap(file), b = await encode(bm, 1800); if (bm.close) bm.close(); ACC.newPhotos.push(b); } catch (ex) { toast('תמונה אחת לא נקראה'); } }
e.target.value = ''; renderEditorPhotos();
});
f.addEventListener('submit', async e => {
e.preventDefault(); const err = $('.form-err', f); err.hidden = true;
if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
const fd = new FormData(f), b = $('button[type=submit]', f), label = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
const row = { name: fd.get('name').trim(), city: fd.get('city').trim(), hood: fd.get('hood').trim() || null, address: fd.get('address').trim() || null, delivery: fd.get('delivery').trim() || null, description: fd.get('description').trim() || null, country: fd.get('country') || 'IL', currency: fd.get('currency') || 'ILS' };
const pt = fd.get('prop_type') || null, ey = fd.get('exp_yield') === '' ? null : Math.min(30, Math.max(0, Math.round(+fd.get('exp_yield') * 10) / 10));
if (pt || (p && 'prop_type' in p)) row.prop_type = pt;   // נשלח רק כשיש ערך או כשהעמודה כבר קיימת (לפני מיגרציה 027 השרת לא מכיר אותה)
if (ey != null || (p && 'exp_yield' in p)) row.exp_yield = ey;
try {
if (ACC.newVideo || ACC.video || (p && p.video)) row.video = ACC.newVideo ? await Backend.uploadVideo(ACC.newVideo) : ACC.video;   // כמו למעלה: נשלח רק כשיש מה לשמור (עמודה מ-033)
const up = ACC.newPhotos.length ? await Backend.uploadPhotos(ACC.newPhotos) : []; row.photos = [...ACC.keptPhotos, ...up]; if (p) row.id = p.id;
let saved = null; const lost = [];
while (!saved) {
try { saved = await Backend.saveProject(row); }
catch (e1) {   // השרת עוד לא מכיר עמודה (לפני 027 / 033): מוותרים רק עליה
const k = ['video', 'prop_type', 'exp_yield'].find(x => x in row && String(e1 && e1.message).includes(`'${x}'`)); if (!k) throw e1;
if (k === 'video' && ACC.newVideo && Backend._rmFiles) { await Backend._rmFiles([row.video]); UP_DONE.delete(ACC.newVideo); }
delete row[k]; lost.push(k);
}
}
toast((p ? 'נשמר ונשלח לאישור' + (lost.length ? '.' : '') : 'הפרויקט נשלח לאישור. עכשיו מוסיפים את הדירות.') + (lost.includes('video') ? ' הסרטון עוד לא נשמר. אפשר להוסיף אותו מאוחר יותר.' : lost.length ? ' סוג הנכס והתשואה עוד לא נשמרים בשרת.' : ''));
await renderAccount(); if (!p) setTimeout(() => openUnitsEditor(saved.id), 150);
} catch (ex) { console.warn(ex); b.disabled = false; b.innerHTML = label; err.textContent = 'השמירה נכשלה. בדקו חיבור ונסו שוב.'; err.hidden = false; }
});
box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
const UE = { pid: null, rows: [], plans: new Map(), live: false };   // live: הפרויקט באוויר, ותוכנית חדשה תחזיר אותו לאישור
const unitRowHTML = (r, i) => `<tr data-ue="${i}">
<td><input name="building" maxlength="10" value="${escH(r.building || 'A')}" aria-label="בניין"></td><td><input name="number" maxlength="10" value="${escH(r.number || '')}" aria-label="מספר דירה" required></td>
<td><input name="floor" type="number" min="-3" max="120" value="${r.floor != null ? r.floor : ''}" aria-label="קומה"></td><td><input name="rooms" type="number" min="1" max="20" step="0.5" value="${r.rooms || ''}" aria-label="חדרים"></td>
<td><input name="sqm" type="number" min="1" max="9999" value="${r.sqm || ''}" aria-label="שטח"></td><td><input name="outdoor_sqm" type="number" min="0" max="9999" value="${r.outdoor_sqm || ''}" aria-label="שטח חוץ"></td>
<td><select name="outdoor_type" aria-label="סוג שטח חוץ"><option value="">—</option>${OUTDOOR.map(o => `<option${r.outdoor_type === o ? ' selected' : ''}>${o}</option>`).join('')}</select></td>
<td><select name="direction" aria-label="כיוון"><option value="">—</option>${DIRS.map(o => `<option${r.direction === o ? ' selected' : ''}>${o}</option>`).join('')}</select></td>
<td><input name="price" type="number" min="0" max="999999999" step="1000" value="${r.price || ''}" aria-label="מחיר"></td>
<td><select name="status" class="ue-st ${r.status || 'available'}" aria-label="מצב">${Object.entries(UNIT_ST).map(([k, [t]]) => `<option value="${k}"${(r.status || 'available') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
<td><label class="ue-plan" title="תוכנית הדירה"><input type="file" accept="image/jpeg,image/png,image/webp" hidden data-ue-plan="${i}"><i class="ti ${r.plan || UE.plans.has(i) ? 'ti-photo-check' : 'ti-photo-plus'}"></i></label></td>
<td><button type="button" class="tl" data-ue-del="${i}" aria-label="מחיקת שורה"><i class="ti ti-trash"></i></button></td></tr>`;
async function openUnitsEditor(pid) {
const box = $('#prjEditor'); if (!box) return;
const p = (await Backend.myProjects()).find(x => String(x.id) === String(pid)); if (!p) return;
UE.live = p.status === 'approved' && (Backend.user() || {}).role !== 'admin'; UE.pid = p.id; UE.rows = (await Backend.projectUnits(p.id)).map(u => ({ ...u })); UE.plans = new Map();
box.innerHTML = `<div class="ue"><h3 class="acc-h2"><i class="ti ti-table"></i> דירות ומצב · ${escH(p.name)}</h3>
<p class="tv-hint">שינוי <b>מצב</b> של דירה קיימת נשמר מיד ומופיע לגולשים. שאר השינויים — בכפתור "שמירה". מחיר ריק = "מחיר בפנייה". תוכנית דירה חדשה עוברת אישור לפני שהיא מופיעה באתר.</p>
<details class="ue-bulk"><summary><i class="ti ti-wand"></i>הוספה מהירה של קומות</summary><div class="ue-bulk-f">
<label>בניין<input id="ubB" value="A" maxlength="10"></label><label>מקומה<input id="ubF1" type="number" value="1"></label><label>עד קומה<input id="ubF2" type="number" value="5"></label>
<label>דירות בקומה<input id="ubN" type="number" value="4" min="1" max="20"></label><label>חדרים<input id="ubR" type="number" value="4" step="0.5"></label><label>מ״ר<input id="ubS" type="number" value="100"></label>
<button type="button" class="btn btn-line" data-ue-bulk>הוספה</button></div></details>
<div class="cp-wrap"><table class="ue-table"><thead><tr><th>בניין</th><th>מס׳</th><th>קומה</th><th>חדרים</th><th>מ״ר</th><th>חוץ מ״ר</th><th>סוג</th><th>כיוון</th><th>מחיר ₪</th><th>מצב</th><th>תוכנית</th><th></th></tr></thead><tbody id="ueBody"></tbody></table></div>
<div class="form-err" role="alert" hidden id="ueErr"></div>
<div class="tv-actions"><button type="button" class="btn btn-line" data-ue-add><i class="ti ti-plus"></i>הוספת דירה</button><button type="button" class="btn btn-primary btn-lg" data-ue-save><i class="ti ti-device-floppy"></i>שמירה</button><button type="button" class="btn btn-line" data-prj-cancel>סגירה</button></div></div>`;
ueRender(); box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
function ueRender() { const b = $('#ueBody'); if (b) b.innerHTML = UE.rows.length ? UE.rows.map(unitRowHTML).join('') : '<tr><td colspan="12" class="tv-hint">עוד אין דירות. "הוספה מהירה של קומות" חוסכת הקלדה.</td></tr>'; }
function ueCollect() {   // קורא את הטבלה חזרה ל-UE.rows
$$('#ueBody tr[data-ue]').forEach(tr => {
const r = UE.rows[+tr.dataset.ue], g = n => $(`[name=${n}]`, tr).value.trim(), num = n => g(n) === '' ? null : +g(n);
Object.assign(r, { building: g('building') || 'A', number: g('number'), floor: num('floor'), rooms: num('rooms'), sqm: num('sqm'), outdoor_sqm: num('outdoor_sqm'), outdoor_type: g('outdoor_type') || null, direction: g('direction') || null, price: num('price') || null, status: g('status') });
});
}
async function ueSave() {
ueCollect(); const err = $('#ueErr'); err.hidden = true;
const seen = new Set();
for (const r of UE.rows) { if (!r.number) { err.textContent = 'לכל דירה צריך מספר.'; err.hidden = false; return; } const k = r.building + '|' + r.number; if (seen.has(k)) { err.textContent = `דירה ${r.number} בבניין ${r.building} מופיעה פעמיים.`; err.hidden = false; return; } seen.add(k); }
const live = UE.live; if (live && UE.plans.size && !confirm('תוכנית דירה חדשה צריכה אישור, ולכן הפרויקט ירד מהאתר עד שהמנהל יאשר אותו. לשמור?')) return;
const btn = $('[data-ue-save]'); btn.disabled = true;
try {
for (const [i, blob] of UE.plans) { const [url] = await Backend.uploadPhotos([blob], true); if (UE.rows[i]) UE.rows[i].plan = url; }
await Backend.saveUnits(UE.pid, UE.rows.map(({ updated_at, project_id, ...r }) => r)); UE.plans = new Map();
await openUnitsEditor(UE.pid); loadProjects();
if (live && !UE.live) {   // הפרויקט חזר לאישור: מעדכנים גם את השורה שלו ברשימה
const r = $(`[data-prj-units="${UE.pid}"]`)?.closest('.acc-row'), st = r && $('.st', r), vw = r && $('[data-prj-view]', r);
if (st) { st.className = 'st st-pending'; st.textContent = STATUS_LABEL.pending; } if (vw) vw.remove();
toast('הדירות נשמרו. הפרויקט ממתין לאישור בגלל התוכנית החדשה.');
} else toast('הדירות נשמרו');
} catch (ex) { console.warn(ex); err.textContent = 'השמירה נכשלה. נסו שוב.'; err.hidden = false; btn.disabled = false; }
}
async function admProjectsBlock(status) {
const list = Backend.allProjects ? await Backend.allProjects(status).catch(() => []) : [];
if (!list.length) return '';
return `<h3 class="adm-sub"><i class="ti ti-building-skyscraper"></i>פרויקטים חדשים</h3>` + list.map(p => { const o = p.owner || {};
return `<article class="adm-item${admWait(p)}">${admMedia(p, 'סרטון של הפרויקט', [...new Set((p.plans || []).map(u => u.plan).filter(Boolean))])}
<div class="adm-main"><b>${escH(p.name)}</b><span>${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)} · ${p.unitCount || 0} דירות${p.delivery ? ' · אכלוס <span>' + escH(p.delivery) + '</span>' : ''}</span>${p.description ? `<p class="adm-desc">${escH(p.description)}</p>` : ''}
<small>יזם: ${escH(o.full_name || '—')}${o.company ? ' · ' + escH(o.company) : ''}${o.phone ? ` · <span dir="ltr">${escH(o.phone)}</span>` : ''} · עודכן ${fmtDate(p.updated_at)}</small>
<span class="st st-${p.status}">${STATUS_LABEL[p.status]}</span>${p.reject_reason ? `<small class="tv-err">סיבת דחייה: ${escH(p.reject_reason)}</small>` : ''}</div>
<div class="adm-btns">${p.status === 'approved' ? `<button class="btn btn-line" data-adm-prj-status="${p.id}:removed">הורדה</button>` : `<button class="btn btn-primary" data-adm-prj-approve="${p.id}"><i class="ti ti-check"></i>אישור</button>${p.status === 'pending' ? `<button class="btn btn-line" data-adm-prj-reject="${p.id}"><i class="ti ti-x"></i>דחייה</button>` : ''}`}</div></article>`; }).join('');
}
function initProjects() {
const root = $('#projectsRoot'); if (!root) return;
addEventListener('hashchange', () => { if (location.hash === '#projects') renderProjects(); });
if (location.hash === '#projects') renderProjects(); else renderProjects();
root.addEventListener('click', e => {
const t = e.target;
if (t.closest('[data-prj-publish]')) { startProjectPublish(); return; }
if (t.closest('[data-prj-back]')) { e.preventDefault(); PRJ.cur = null; PRJ.cmp = []; renderProjects(); scrollTo(0, 0); return; }
const pc = t.closest('[data-prj]'); if (pc) { PRJ.cur = pc.dataset.prj; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; renderProjects(); scrollTo(0, 0); return; }
const uf = t.closest('[data-uf]'); if (uf) { const [k, v] = uf.dataset.uf.split(':'); PRJ.f[k] = v; $$(`[data-uf^="${k}:"]`, root).forEach(b => b.setAttribute('aria-pressed', b === uf)); renderUnits(); return; }
if (t.closest('[data-ucmp-go]')) { openUnitCompare(); return; }
if (t.closest('[data-ucmp-clear]')) { PRJ.cmp = []; renderUnits(); return; }
const uc = t.closest('[data-ucmp]'); if (uc) { toggleUnitCmp(uc.dataset.ucmp); return; }
const ur = t.closest('[data-unit]'); if (ur) openUnit(ur.dataset.unit);
});
root.addEventListener('keydown', e => { const c = e.target.closest('[data-prj],[data-unit]'); if (c && (e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); c.click(); } });
root.addEventListener('input', e => {
if (e.target.id === 'ufMin') { PRJ.f.min = +e.target.value; $('#ufMinO').textContent = PRJ.f.min ? PRJ.f.min + '+ מ״ר' : 'הכול'; renderUnits(); }
if (e.target.id === 'ufQ') { PRJ.f.q = e.target.value; renderUnits(); }
});
document.addEventListener('click', async e => {
const t = e.target, p = prjById(PRJ.cur);
const uc = t.closest('#dlgBody [data-ucmp]'); if (uc) { toggleUnitCmp(uc.dataset.ucmp); return; }
const ul = t.closest('[data-unit-lead]'); if (ul && p) { openUnitLead(p.units.find(u => String(u.id) === ul.dataset.unitLead)); return; }
const um = t.closest('[data-unit-mort]'); if (um && p) { const u = p.units.find(x => String(x.id) === um.dataset.unitMort), m = $('#mAmt'); closeDlg(); if (m) { m.value = Math.round(u.price * .75 / 50000) * 50000; m.dispatchEvent(new Event('input', { bubbles: true })); } goTo('calc'); toast('סכום ההלוואה הוגדר ל-75% ממחיר הדירה'); return; }
if (t.closest('[data-prj-new]')) { openProjectEditor(); return; }
const pe = t.closest('[data-prj-edit]'); if (pe) { openProjectEditor(pe.dataset.prjEdit); return; }
const pr = t.closest('[data-prj-remove]'); if (pr) { if (confirm('להוריד את הפרויקט מהאתר? התמונות, הסרטון ותוכניות הדירות שלו יימחקו.')) { try { await Backend.removeProject(+pr.dataset.prjRemove || pr.dataset.prjRemove); toast('הפרויקט הורד'); await loadProjects(); renderAccount(); } catch (ex) { toast('ההורדה נכשלה'); } } return; }
const pu = t.closest('[data-prj-units]'); if (pu) { openUnitsEditor(pu.dataset.prjUnits); return; }
const pv = t.closest('[data-prj-view]'); if (pv) { await loadProjects(); PRJ.cur = pv.dataset.prjView; goTo('projects'); renderProjects(); return; }
if (t.closest('[data-prj-cancel]')) { $('#prjEditor').innerHTML = ''; return; }
if (t.closest('[data-ue-add]')) { ueCollect(); const l = UE.rows[UE.rows.length - 1] || {}; UE.rows.push({ building: l.building || 'A', number: '', floor: l.floor != null ? l.floor : 1, rooms: l.rooms || 4, sqm: l.sqm || null, status: 'available' }); ueRender(); return; }
const ud = t.closest('[data-ue-del]'); if (ud) { ueCollect(); const x = +ud.dataset.ueDel; UE.rows.splice(x, 1); UE.plans = new Map([...UE.plans].filter(([i]) => i !== x).map(([i, b]) => [i > x ? i - 1 : i, b])); ueRender(); return; }
if (t.closest('[data-ue-bulk]')) {
ueCollect(); const v = id => $('#' + id).value, b = v('ubB').trim() || 'A', f1 = +v('ubF1'), f2 = +v('ubF2'), n = Math.min(20, Math.max(1, +v('ubN')));
if (f2 < f1 || f2 - f1 > 60) { toast('טווח קומות לא תקין'); return; }
let num = UE.rows.filter(r => r.building === b).reduce((m, r) => Math.max(m, +r.number || 0), 0);
for (let fl = f1; fl <= f2; fl++) for (let k = 0; k < n; k++) UE.rows.push({ building: b, number: String(++num), floor: fl, rooms: +v('ubR') || null, sqm: +v('ubS') || null, status: 'available' });
ueRender(); toast(`נוספו ${(f2 - f1 + 1) * n} דירות. אל תשכחו לשמור.`); return;
}
if (t.closest('[data-ue-save]')) { ueSave(); return; }
if (!t.closest('#adminRoot')) return;
const id = x => +x || x;
const ap = t.closest('[data-adm-prj-approve]'); if (ap) { await Backend.setProjectStatus(id(ap.dataset.admPrjApprove), 'approved'); toast('הפרויקט אושר ועלה לאתר'); renderAdmin(); loadProjects(); return; }
const rj = t.closest('[data-adm-prj-reject]'); if (rj) { const why = prompt('סיבת הדחייה (היזם יראה אותה):', 'חסרים פרטים על הפרויקט'); if (why === null) return; await Backend.setProjectStatus(id(rj.dataset.admPrjReject), 'rejected', why.slice(0, 300)); renderAdmin(); return; }
const st = t.closest('[data-adm-prj-status]'); if (st) { const [i, s] = st.dataset.admPrjStatus.split(':'); await Backend.setProjectStatus(id(i), s); renderAdmin(); loadProjects(); }
});
document.addEventListener('change', async e => {
const pl = e.target.closest('[data-ue-plan]'); if (pl && pl.files[0]) { try { const bm = await toBitmap(pl.files[0]), b = await encode(bm, 1800); if (bm.close) bm.close(); ueCollect(); UE.plans.set(+pl.dataset.uePlan, b); ueRender(); toast('התוכנית תעלה בשמירה'); } catch (ex) { toast('הקובץ לא נקרא'); } return; }
const s = e.target.closest('#ueBody select[name=status]'); if (s) {
s.className = 'ue-st ' + s.value; const r = UE.rows[+s.closest('tr').dataset.ue];
if (r && r.id) { try { await Backend.setUnitStatus(r.id, s.value); r.status = s.value; toast(`דירה ${r.number}: ${UNIT_ST[s.value][0]}`); loadProjects(); } catch (ex) { toast('העדכון נכשל'); } }
}
});
}
const MSG = { cid: null, timer: null, unread: 0 };
const KIND_ICON = { home: 'ti-home', car: 'ti-car', project: 'ti-building-skyscraper' };
const msgTime = d => { const t = new Date(d), today = new Date().toDateString() === t.toDateString(); return today ? t.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }) : t.toLocaleDateString(LOCALE, { day: 'numeric', month: 'numeric' }); };
function msgBtnHTML(kind, id, title) {   // צ׳אט + טלפון המפרסם (הטלפון נשלף רק בלחיצה)
const who = { car: 'המוכר', project: 'היזם' }[kind] || 'המפרסם';
return `<div class="contact-acts"><button type="button" class="btn btn-primary msg-start" data-msg-start="${kind}:${escH(id)}" data-msg-title="${escH(title)}"><i class="ti ti-message-2"></i>צ׳אט עם ${who}</button><button type="button" class="btn btn-line" data-phone="${kind}:${escH(id)}" data-phone-title="${escH(title)}"><i class="ti ti-phone"></i>הצגת מספר טלפון</button></div>`;
}
const waNum = p => { const d = String(p).replace(/\D/g, ''); return d.startsWith('0') ? '972' + d.slice(1) : d; };
async function revealPhone(b) {
const [k, id] = b.dataset.phone.split(':'); b.disabled = true;
let p = null; try { p = await Backend.sellerPhone(k, id); } catch (e) { b.disabled = false; toast('לא הצלחנו להביא את המספר. נסו שוב.'); return; }
if (!p) { b.outerHTML = '<p class="sm phone-none"><i class="ti ti-phone-off"></i> המפרסם בחר לא להציג טלפון — אפשר לכתוב לו בצ׳אט.</p>'; return; }
const txt = encodeURIComponent('שלום, ראיתי את המודעה שלך ב-NexIL: ' + (b.dataset.phoneTitle || ''));
b.outerHTML = `<a class="btn btn-line phone-num" href="tel:${escH(p.replace(/[^\d+]/g, ''))}" dir="ltr"><i class="ti ti-phone"></i>${escH(p)}</a><a class="btn btn-line" href="https://wa.me/${waNum(p)}?text=${txt}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</a>`;
}
async function startChat(kind, id, title) {
const u = Backend.user();
if (!u) { closeDlg(); openAuth({ title: 'כדי לשלוח הודעה — נכנסים (חצי דקה)', next: 'msg:' + kind + ':' + id }); return; }
try { const cid = await Backend.startConversation(kind, id); openChat(cid); }
catch (e) { toast(/own/.test(e.message) ? 'זו המודעה שלך 🙂' : /blocked/.test(e.message) ? 'אי אפשר לשלוח הודעה למפרסם הזה.' : /not found/.test(e.message) ? 'המודעה כבר לא באוויר' : 'לא הצלחנו לפתוח שיחה. נסו שוב.'); }
}
async function openChat(cid) {
const convs = await Backend.conversations(), c = convs.find(x => String(x.id) === String(cid)); if (!c) return;
MSG.cid = c.id;
openDlg('html', { html: `<div class="chat">
<div class="chat-head"><span class="chat-ic"><i class="ti ${KIND_ICON[c.kind]}"></i></span><div><h3 id="dlgTitle">${escH(c.other_name)}</h3><small>${c.mine === 'seller' ? 'פונה על המודעה שלך: ' : ''}${escH(c.title)}</small></div><div class="chat-tools" id="chatTools"></div></div>
<div class="chat-body" id="chatBody" aria-live="polite"></div>
<form class="chat-form" id="chatForm"><textarea id="chatIn" rows="1" maxlength="1000" placeholder="כתבו הודעה…" aria-label="הודעה" required></textarea><button class="btn btn-primary" type="submit" aria-label="שליחה"><i class="ti ti-send"></i></button></form>
<p class="chat-note"><i class="ti ti-shield-lock"></i>רק אתם והצד השני רואים את השיחה. אל תשלחו מקדמה לפני שראיתם את ${c.kind === 'car' ? 'הרכב' : 'הנכס'} ובדקתם מסמכים.</p></div>`,
after() {
const f = $('#chatForm'), inp = $('#chatIn');
inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 120) + 'px'; });
f.addEventListener('submit', async e => {
e.preventDefault(); const v = inp.value.trim(); if (!v) return;
const b = $('button', f); b.disabled = true;
try { await Backend.sendMessage(MSG.cid, v); inp.value = ''; inp.style.height = ''; await renderChat(); } catch (ex) { toast(/blocked|row-level/.test(ex.message || '') ? 'אי אפשר לשלוח הודעות בשיחה הזו.' : 'ההודעה לא נשלחה. נסו שוב.'); if (typeof chatTools === 'function') chatTools(MSG.cid); }
b.disabled = false; inp.focus();
});
renderChat(); if (typeof chatTools === 'function') chatTools(c.id); setTimeout(() => inp.focus(), 50);
} });
}
async function renderChat() {
const box = $('#chatBody'); if (!box || !MSG.cid) return;
const me = Backend.user(), ms = await Backend.messages(MSG.cid);
const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
box.innerHTML = ms.length ? ms.map(m => `<div class="bub ${m.sender_id === me.id ? 'me' : 'them'}"><p translate="no" dir="auto">${escH(m.body)}</p><small>${msgTime(m.created_at)}${m.sender_id === me.id ? (m.read_at ? ' · נקרא' : '') : ''}</small></div>`).join('')
: '<p class="chat-empty">עוד אין הודעות. אפשר לשאול על המחיר, על מועד ביקור או על מצב ' + 'המודעה.</p>';
if (atEnd || box.dataset.n !== String(ms.length)) box.scrollTop = box.scrollHeight;
box.dataset.n = ms.length;
if (ms.some(m => m.sender_id !== me.id && !m.read_at)) { await Backend.markRead(MSG.cid).catch(() => {}); refreshUnread(); }
}
async function renderMyMessages(root) {
if (!Backend.user() || !Backend.conversations) return;
const list = await Backend.conversations().catch(() => []);
const sec = document.createElement('section'); sec.className = 'panel msg-acc'; sec.id = 'myMessages';
sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-messages"></i> ההודעות שלי <small>${list.length}</small></h2>
${list.length ? `<div class="msg-list">${list.map(c => `<button type="button" class="msg-row${c.unread ? ' new' : ''}" data-chat="${c.id}">
<span class="chat-ic"><i class="ti ${KIND_ICON[c.kind]}"></i></span>
<span class="mr-main"><b>${escH(c.other_name)}</b><small>${c.mine === 'seller' ? 'על המודעה שלך · ' : ''}${escH(c.title)}</small><span class="mr-last">${c.last ? escH(c.last.body.slice(0, 80)) : 'עוד אין הודעות'}</span></span>
<span class="mr-side"><small>${msgTime(c.last ? c.last.created_at : c.last_at)}</small>${c.unread ? `<b class="mr-badge">${c.unread}</b>` : ''}</span></button>`).join('')}</div>`
: '<p class="tv-hint">עוד אין הודעות. כשמישהו יפנה למודעה שלך, או כשתשלח/י הודעה למפרסם, השיחה תופיע כאן.</p>'}`;
const grid = $('.acc-grid', root); if (grid) grid.after(sec); else root.append(sec);
}
async function refreshUnread() {
const u = Backend.user(); let n = 0;
if (u && Backend.conversations) { try { n = (await Backend.conversations()).reduce((s, c) => s + c.unread, 0); } catch (e) { /* ignore */ } }
MSG.unread = n;
$$('[data-open="login"]').forEach(b => { let d = $('.msg-dot', b); if (!n) { if (d) d.remove(); return; } if (!d) { d = document.createElement('b'); d.className = 'msg-dot'; b.insertBefore(d, b.firstChild); } d.textContent = n > 9 ? '9+' : n; d.setAttribute('aria-label', `${n} הודעות חדשות`); });
}
function initMessages() {
document.addEventListener('click', e => {
const ph = e.target.closest('[data-phone]'); if (ph) { revealPhone(ph); return; }
const s = e.target.closest('[data-msg-start]'); if (s) { const [k, id] = s.dataset.msgStart.split(':'); startChat(k, id, s.dataset.msgTitle); return; }
const c = e.target.closest('[data-chat]'); if (c) { openChat(c.dataset.chat); }
});
if (Backend.onChange) Backend.onChange(() => refreshUnread());
setInterval(() => { if (document.hidden) return; refreshUnread(); if ($('#chatBody')) renderChat(); }, 30000);
setTimeout(refreshUnread, 1200);
}
const VMAP = {
style: 'https://tiles.openfreemap.org/styles/liberty',   // Liberty: צבעוני, בניינים ותלת־ממד (אריאל, 10.12.2026; קודם positron)
js: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.js',
css: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.css',
plugin: 'https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js',
rtl: 'https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js',
ready: null
};
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = rej; document.head.append(s); }); }
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
function loadVectorLibs() {
if (VMAP.ready) return VMAP.ready;
VMAP.ready = (async () => {
if (!hasWebGL()) throw new Error('no webgl');
const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = VMAP.css; document.head.append(l);
if (!window.maplibregl) await loadScript(VMAP.js);
if (!L.maplibreGL) await loadScript(VMAP.plugin);
try { if (maplibregl.getRTLTextPluginStatus && maplibregl.getRTLTextPluginStatus() === 'unavailable') maplibregl.setRTLTextPlugin(VMAP.rtl, true); } catch (e) { /* כבר נטען */ }
})();
return VMAP.ready;
}
function rasterBase(m) {
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">תורמי OpenStreetMap</a>' }).addTo(m);
}
function tuneStyle(gl) {   // שמות מקומיים (עברית) וצבעים שמתאימים לערכת הצבעים של האתר
const col = n => (typeof cssVar === 'function' ? cssVar(n) : '') || null;
const water = col('--blue-soft');
(gl.getStyle().layers || []).forEach(ly => {
try {
if (ly.layout && ly.layout['text-field']) gl.setLayoutProperty(ly.id, 'text-field', LANG === 'en' ? ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']] : LANG === 'ar' ? ['coalesce', ['get', 'name:ar'], ['get', 'name']] : ['coalesce', ['get', 'name'], ['get', 'name_en']]);   // שמות מקומות בשפת האתר
if (ly.type === 'fill' && ly.id === 'water' && water) gl.setPaintProperty(ly.id, 'fill-color', water);
if (ly.id === 'poi_r20' || ly.id === 'poi_r7') gl.setLayoutProperty(ly.id, 'visibility', 'none');   // פחות אייקונים קטנים שמתחרים בסימוני המחיר
} catch (e) { /* שכבה שלא תומכת — מדלגים */ }
});
}
function addBaseMap(m) {
const box = m.getContainer(); let gone = false; m.on('unload', () => { gone = true; });   // סגרו את החלון לפני שהמפה נטענה
loadVectorLibs().then(() => {
if (gone) return;
const layer = L.maplibreGL({ style: VMAP.style, interactive: false }).addTo(m);
box.classList.add('vec');   // הקרדיט (OpenFreeMap, OpenMapTiles, OpenStreetMap) מגיע מהסגנון עצמו ומוצג אוטומטית
const gl = layer.getMaplibreMap && layer.getMaplibreMap();
if (gl) {
gl.once('styledata', () => tuneStyle(gl));
gl.on('error', e => { if (!gone && !box.dataset.fb && e && e.error && /Failed to fetch|NetworkError|style/i.test(String(e.error.message))) { box.dataset.fb = 1; m.removeLayer(layer); box.classList.remove('vec'); rasterBase(m); } });
}
}).catch(() => { if (!gone) rasterBase(m); });
}
const PLANS = {   // המחירים מעמוד Pro באתר. לשינוי מחיר — כאן ובעמוד (#pro)
basic: { name: 'בסיס', price: 99, perks: ['פרופיל מאומת', 'עד 15 נכסים פעילים', 'קבלת פניות במייל'] },
pro: { name: 'מקצועי', price: 299, perks: ['נכסים ללא הגבלה', 'הקפצת מודעות (פרימיום · מסגרת זהב)', 'ניהול לידים ודוחות', 'דף משרד ממותג'] }
};
const TRIAL_DAYS = 14;
const pricingOn = () => !!CONFIG.pricing;   // כבוי: אין מחירים, אין "המנוי שלי", כונס נכסים פתוח לכולם
const FC_PLAN = { name: 'כונס נכסים', price: 49, trialDays: 0 };   // trialDays: 7 = ניסיון 7 ימים בלי התחייבות (אריאל: "בהמשך"). 0 = חיוב מהיום הראשון   // מנוי קונים לכונס נכסים (app27.js). בלי ניסיון
const planInfo = k => k === 'fc' ? FC_PLAN : PLANS[k];
const SUB_LABEL = { trialing: 'בתקופת ניסיון', active: 'פעיל', past_due: 'תשלום נכשל', canceled: 'בוטל', expired: 'הסתיים' };
const daysLeft = iso => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 864e5));
const heDate = iso => new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
function subState(s) {   // מצב בפועל (תאריכים שעברו = הסתיים)
if (!s) return 'none';
if (s.status === 'trialing' && new Date(s.trial_ends_at) <= new Date()) return 'trial_over';
if (['active', 'past_due'].includes(s.status) && s.current_period_end && new Date(s.current_period_end) <= new Date()) return 'expired';
return s.status;
}
const Billing = {
async checkout(plan) {
if (!backendLive()) {   // הדגמה: מדמים את דף התשלום של חברת הסליקה
const P = planInfo(plan);
openDlg('html', { html: `<h3 id="dlgTitle">תשלום לדוגמה — מסלול ${P.name}</h3>
<p class="tv-sub">באתר האמיתי תועבר/י כאן לדף תשלום מאובטח של חברת הסליקה (הכרטיס לא עובר דרך NexIL). בגרסת ההדגמה לא נגבה כסף.</p>
<div class="sub-sum"><span>מסלול ${P.name}</span><b class="num">${fmtPrice(P.price)}</b><small>לחודש · כולל מע״מ · ביטול בכל עת</small></div>
<button class="btn btn-primary btn-lg" data-demo-pay="${plan}"><i class="ti ti-lock"></i>אישור תשלום לדוגמה</button>` });
return;
}
if (CONFIG.billing.checkoutUrl) { location.href = CONFIG.billing.checkoutUrl + (CONFIG.billing.checkoutUrl.includes('?') ? '&' : '?') + 'plan=' + plan; return; }
toast('התשלום באתר יתחבר בקרוב. בינתיים תקופת ההשקה בחינם.');
}
};
function planCardHTML(k, trialOk, cur) {
const p = PLANS[k];
return `<article class="sub-plan${k === 'pro' ? ' best' : ''}"><h3>${p.name}${k === 'pro' ? ' <span class="prem-tag static"><i class="ti ti-crown"></i>פרימיום</span>' : ''}</h3>
<div class="amt num">${fmtPrice(p.price)}<small>/חודש</small></div><ul>${p.perks.map(x => `<li><i class="ti ti-check"></i>${x}</li>`).join('')}</ul>
${trialOk ? `<button class="btn btn-primary" data-sub-trial="${k}"><i class="ti ti-gift"></i>${TRIAL_DAYS} יום בחינם</button>` : `<button class="btn ${cur === k ? 'btn-line' : 'btn-primary'}" data-sub-pay="${k}"><i class="ti ti-credit-card"></i>${cur === k ? 'חידוש' : 'מעבר למסלול'} · ${fmtPrice(p.price)}</button>`}</article>`;
}
async function renderMySubscription(root) {
const u = Backend.user(); if (!pricingOn() || !u || u.role === 'admin' || !Backend.mySubscription) return;
if (u.role === 'owner') return;   // קונים / בעלי נכס: אין מנוי (מנוי כונס נכסים בוטל)
const s = await Backend.mySubscription().catch(() => null), st = subState(s), trialOk = !s || (!s.trial_used && !['active', 'past_due'].includes(s.status));
let head = '';
if (st === 'trialing') {
const n = daysLeft(s.trial_ends_at);
head = `<div class="sub-now${n <= 3 ? ' warn' : ''}"><b><i class="ti ti-hourglass"></i>ניסיון במסלול ${PLANS[s.plan].name}: ${n === 0 ? 'מסתיים היום' : `נשארו ${n} ימים`}</b>
<span>מסתיים ב-${heDate(s.trial_ends_at)}. אין חיוב אוטומטי: כדי להמשיך, בוחרים לשלם. בלי תשלום — המנוי פשוט מסתיים.</span>
<div class="tv-actions"><button class="btn btn-primary" data-sub-pay="${s.plan}"><i class="ti ti-credit-card"></i>להמשיך במנוי · ${fmtPrice(PLANS[s.plan].price)} לחודש</button><button class="btn btn-line" data-sub-cancel>ביטול הניסיון</button></div></div>`;
} else if (st === 'active' || st === 'past_due') {
head = `<div class="sub-now${st === 'past_due' ? ' warn' : ''}"><b><i class="ti ti-circle-check"></i>מנוי ${PLANS[s.plan].name} · ${SUB_LABEL[st]}</b>
<span>${s.cancel_at_period_end ? `בוטל — המנוי פעיל עד ${heDate(s.current_period_end)} ולא יחודש.` : `החיוב הבא: ${heDate(s.current_period_end)} · ${fmtPrice(PLANS[s.plan].price)}.`}${st === 'past_due' ? ' התשלום האחרון נכשל — עדכנו אמצעי תשלום.' : ''}</span>
<div class="tv-actions">${s.cancel_at_period_end ? '<button class="btn btn-primary" data-sub-resume>ביטול הביטול</button>' : '<button class="btn btn-line" data-sub-cancel>ביטול המנוי</button>'}</div></div>`;
} else if (st === 'trial_over' || st === 'expired' || st === 'canceled') {
head = `<div class="sub-now"><b><i class="ti ti-info-circle"></i>${st === 'canceled' ? 'הניסיון בוטל' : st === 'trial_over' ? 'תקופת הניסיון הסתיימה' : 'המנוי הסתיים'}</b><span>אפשר לחזור בכל רגע. לא נגבה כסף בלי שבחרת לשלם.</span></div>`;
}
const sec = document.createElement('section'); sec.className = 'panel sub-acc'; sec.id = 'mySub';
sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-crown"></i> המנוי שלי</h2>${head}
${['active', 'past_due'].includes(st) ? '' : `<div class="sub-plans">${Object.keys(PLANS).map(k => planCardHTML(k, trialOk, s && s.plan)).join('')}</div>`}
<p class="sm">${!backendLive() ? 'גרסת הדגמה: לא נגבה כסף. ' : ''}מחירים לחודש כולל מע״מ. ביטול בלחיצה, בכל עת, מכאן. פרטים ב<a href="?doc=terms" data-legal="terms">תקנון</a>.</p>`;
const grid = $('.acc-grid', root); if (grid) grid.before(sec); else root.append(sec);
if (typeof renderMyFc === 'function') await renderMyFc(root);
}
function openTrialConsent(plan) {
openDlg('html', { html: `<h3 id="dlgTitle">${TRIAL_DAYS} יום בחינם · מסלול ${PLANS[plan].name}</h3>
<ul class="sub-terms"><li><i class="ti ti-check"></i>בלי כרטיס אשראי ובלי חיוב אוטומטי.</li><li><i class="ti ti-check"></i>${TRIAL_DAYS - 3} ימים מההתחלה נזכיר שהניסיון מסתיים.</li><li><i class="ti ti-check"></i>בסוף הניסיון בוחרים אם להמשיך (${fmtPrice(PLANS[plan].price)} לחודש) או לא. בלי תשלום — המנוי מסתיים לבד.</li><li><i class="ti ti-check"></i>ניסיון אחד לכל חשבון.</li></ul>
<form id="trialForm" novalidate><label class="chk"><input type="checkbox" name="ok" required><span>קראתי והבנתי את תנאי הניסיון ואת <a href="?doc=terms" data-legal="terms">התקנון</a> *</span></label>
<div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit"><i class="ti ti-gift"></i>מתחילים</button></form>`,
after() {
const f = $('#trialForm');
f.addEventListener('submit', async e => {
e.preventDefault(); const err = $('.form-err', f);
if (!f.ok.checked) { err.textContent = 'צריך לאשר את התנאים'; err.hidden = false; return; }
try { await Backend.startTrial(plan); closeDlg(); toast(`הניסיון התחיל — ${TRIAL_DAYS} יום`); renderAccount(); loadUserListings(); if (typeof loadUserCars === 'function') loadUserCars(); }
catch (ex) { err.textContent = /trial used/.test(ex.message) ? 'כבר השתמשת בתקופת ניסיון בחשבון הזה.' : 'משהו השתבש. נסו שוב.'; err.hidden = false; }
});
} });
}
async function trialReminder() {   // תזכורת באתר כשנשארו 3 ימים או פחות (פעם ביום). מייל תזכורת — עם השרת
const u = Backend.user(); if (!pricingOn() || !u || !Backend.mySubscription) return;
const s = await Backend.mySubscription().catch(() => null); if (subState(s) !== 'trialing') return;
const n = daysLeft(s.trial_ends_at), k = 'np_trial_note_' + new Date().toISOString().slice(0, 10);
if (n <= 3 && !localStorage.getItem(k)) { localStorage.setItem(k, '1'); toast(n === 0 ? 'תקופת הניסיון מסתיימת היום — ב"החשבון שלי" אפשר להמשיך' : `נשארו ${n} ימים לתקופת הניסיון`); }
}
function initSubscriptions() {
document.documentElement.classList.toggle('no-pricing', !pricingOn());   // מסתיר מחירים בעמוד Pro (style.css)
if (!pricingOn()) $$('[data-sub-plan]').forEach(b => { b.textContent = 'הצטרפות בחינם'; });
document.addEventListener('click', async e => {
const t = e.target;
const pl = t.closest('[data-sub-plan]'); if (pl) { e.preventDefault(); whenServer(() => { if (!Backend.user()) { openAuth({ role: 'broker', title: pricingOn() ? 'מנוי NexIL Pro — קודם נכנסים' : 'הצטרפות ל-NexIL Pro — בחינם' }); return; } goTo('account'); if (pricingOn()) setTimeout(() => $('#mySub')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 250); }); return; }
const tr = t.closest('[data-sub-trial]'); if (tr) { openTrialConsent(tr.dataset.subTrial); return; }
const py = t.closest('[data-sub-pay]'); if (py) { Billing.checkout(py.dataset.subPay); return; }
const dp = t.closest('[data-demo-pay]'); if (dp) { if (dp.dataset.demoPay === 'fc') { await Backend.demoPayFc(); closeDlg(); toast('תשלום לדוגמה התקבל — הגישה לכונס נכסים פתוחה'); if (typeof refreshFc === 'function') refreshFc(); if (curView === 'account') renderAccount(); return; }
await Backend.demoPay(dp.dataset.demoPay); closeDlg(); toast('תשלום לדוגמה התקבל — המנוי פעיל'); renderAccount(); loadUserListings(); if (typeof loadUserCars === 'function') loadUserCars(); return; }
if (t.closest('[data-sub-cancel]')) {
const s = await Backend.mySubscription(); const trial = s && s.status === 'trialing';
if (!confirm(trial ? 'לבטל את תקופת הניסיון? הפרימיום יוסר עכשיו.' : `לבטל את המנוי? הוא יישאר פעיל עד ${heDate(s.current_period_end)} ולא יחודש.`)) return;
await Backend.cancelSubscription(); toast(trial ? 'הניסיון בוטל' : 'המנוי בוטל ולא יחודש'); renderAccount(); loadUserListings(); return;
}
if (t.closest('[data-sub-resume]')) { await Backend.resumeSubscription(); toast('המנוי ימשיך להתחדש'); renderAccount(); }
});
setTimeout(trialReminder, 1500);
}
const FCA = { sub: null, loaded: false };
const fcActive = s => !!(s && ['trialing', 'active', 'past_due'].includes(s.status) && new Date(s.current_period_end) > new Date());
const FC_PAID = false;   // מנוי כונס נכסים בוטל לצמיתות (אריאל, 9.12.2026: 'לא רלוונטי גם בהמשך') — כונס פתוח לכולם, גם כשיחזרו מנויי פרימיום
function fcLocked() { if (!FC_PAID) return false; const u = Backend.user(); if (u && u.role === 'admin') return false; return !fcActive(FCA.sub); }
async function refreshFc() {
FCA.sub = Backend.user() && Backend.myFc ? await Backend.myFc().catch(() => null) : null; FCA.loaded = true;
dispatchEvent(new Event('np:fc')); renderFcBanner();
}
function priceRange(n) { const step = n >= 2e6 ? 500000 : 250000, lo = Math.floor(n / step) * step; return `${short(lo)}–${short(lo + step)}`; }
function fcTeaserCard(f) {
const ph = LISTING_PHOTOS[[...f.id].reduce((a, c) => a + c.charCodeAt(0) * 5, 0) % LISTING_PHOTOS.length];
return `<article class="fc fc-lock st-${f.status}">
<div class="fc-ph"><img src="${imgURL(ph, 640, 66)}" alt="" loading="lazy" data-err="rm"><span class="fc-st">${FC_ST[f.status]}</span><span class="fc-lockic"><i class="ti ti-lock"></i>למנויים</span></div>
<div class="fc-b">
<div class="fc-pr"><span class="num">${priceRange(f.sold || f.min)}</span><small>טווח מחיר</small></div>
<h3 class="fc-blur" aria-label="הכתובת למנויים בלבד">כתובת למנויים</h3><div class="where">${f.city}</div>
<div class="facts"><span><i class="ti ti-bed"></i>${f.rooms} חד׳</span><span><i class="ti ti-ruler-2"></i>${f.sqm} מ״ר</span></div>
<div class="fc-when"><i class="ti ti-lock"></i>מועדים, הנחה מהשומה ותיק הנכס — במנוי</div>
<button type="button" class="btn btn-primary" data-fc-sub><i class="ti ti-lock-open"></i>פתיחה · ${fmtPrice(FC_PLAN.price)} לחודש</button>
</div></article>`;
}
function renderFcBanner() {
const host = $('#fcGate'); if (!host) return;
if (!FC_PAID) { host.innerHTML = ''; return; }
const u = Backend.user();
host.innerHTML = !fcLocked() ? (u && u.role === 'admin' ? '' : `<div class="fc-gate ok"><i class="ti ti-circle-check"></i><span>יש לך גישה מלאה לכונס נכסים${FCA.sub ? ` עד ${new Date(FCA.sub.current_period_end).toLocaleDateString(LOCALE)}${FCA.sub.cancel_at_period_end ? ' (לא יחודש)' : ''}` : ''}.</span></div>`)
: `<div class="fc-gate"><div><b><i class="ti ti-lock"></i>מנוי כונס נכסים · ${fmtPrice(FC_PLAN.price)} לחודש</b><span>כתובות מלאות, מחיר מינימלי מדויק, מועדי הצעות והתמחרות, תיק הנכס, והתראה על נכסים חדשים. ביטול בכל עת.</span></div><button type="button" class="btn btn-primary" data-fc-sub><i class="ti ti-lock-open"></i>להצטרפות</button></div>`;
}
function openFcSubscribe() {
if (!FC_PAID) return;
const u = Backend.user();
if (!u) { openAuth({ title: 'מנוי כונס נכסים — קודם נכנסים (חינם)', next: 'fc' }); return; }
openDlg('html', { html: `<h3 id="dlgTitle">מנוי כונס נכסים</h3>
<ul class="sub-terms"><li><i class="ti ti-check"></i>כתובת מלאה ומחיר מינימלי מדויק לכל נכס</li><li><i class="ti ti-check"></i>מועדי הגשת הצעות והתמחרות</li><li><i class="ti ti-check"></i>תיק הנכס: תנאי מכר, נסח, שומה, פרטי הכונס</li><li><i class="ti ti-check"></i>התראה כשעולה נכס חדש</li></ul>
<div class="sub-sum"><span>מנוי חודשי</span><b class="num">${fmtPrice(FC_PLAN.price)}</b><small>לחודש · כולל מע״מ · מתחדש כל חודש · ביטול בכל עת ב"החשבון שלי"</small></div>
${FC_PLAN.trialDays && !(FCA.sub && FCA.sub.trial_used) ? `<button class="btn btn-line btn-lg" data-fc-trial><i class="ti ti-gift"></i>${FC_PLAN.trialDays} ימים בחינם, בלי התחייבות ובלי כרטיס</button>` : ''}
<form id="fcForm" novalidate><label class="chk"><input type="checkbox" name="ok" required><span>אני מאשר/ת חיוב חודשי של ${fmtPrice(FC_PLAN.price)} עד שאבטל, ואת <a href="?doc=terms" data-legal="terms">התקנון</a> *</span></label>
<div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit"><i class="ti ti-credit-card"></i>לתשלום</button></form>`,
after() {
const f = $('#fcForm');
f.addEventListener('submit', e => { e.preventDefault(); const err = $('.form-err', f); if (!f.ok.checked) { err.textContent = 'צריך לאשר את החיוב והתקנון'; err.hidden = false; return; } Billing.checkout('fc'); });
} });
}
async function renderMyFc(root) {
if (!FC_PAID || !Backend.myFc) return;
const s = await Backend.myFc().catch(() => null), on = fcActive(s);
const sec = document.createElement('section'); sec.className = 'panel sub-acc'; sec.id = 'myFc';
sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-gavel"></i> מנוי כונס נכסים</h2>
${on ? `<div class="sub-now"><b><i class="ti ti-circle-check"></i>פעיל</b><span>${s.status === 'trialing' ? `ניסיון עד ${heDate(s.current_period_end)}. בלי חיוב אוטומטי — כדי להמשיך בוחרים לשלם.` : s.cancel_at_period_end ? `בוטל — הגישה פתוחה עד ${heDate(s.current_period_end)} ולא תחודש.` : `החיוב הבא: ${heDate(s.current_period_end)} · ${fmtPrice(FC_PLAN.price)}.`}</span>
<div class="tv-actions">${s.cancel_at_period_end ? '<button class="btn btn-primary" data-fc-resume>ביטול הביטול</button>' : '<button class="btn btn-line" data-fc-cancel>ביטול המנוי</button>'}<a class="btn btn-line" href="#foreclosure">לנכסים</a></div></div>`
: `<p class="tv-hint">כל האתר בחינם לקונים. רק פרטי הנכסים של כונס נכסים במנוי: ${fmtPrice(FC_PLAN.price)} לחודש, ביטול בכל עת.</p><button class="btn btn-primary" data-fc-sub><i class="ti ti-lock-open"></i>להצטרפות</button>`}`;
const after = $('#mySub', root) || $('.acc-grid', root);
if (after) after.before(sec); else root.append(sec);
}
function initFcAccess() {
document.addEventListener('click', async e => {
const t = e.target;
if (t.closest('[data-fc-sub]') && !t.closest('#fcGrid')) { openFcSubscribe(); return; }
if (t.closest('[data-fc-cancel]')) { const s = await Backend.myFc(); if (!confirm(`לבטל את מנוי כונס הנכסים? הגישה תישאר עד ${heDate(s.current_period_end)} ולא יחודש.`)) return; await Backend.cancelFc(); toast('המנוי בוטל ולא יחודש'); refreshFc(); renderAccount(); return; }
if (t.closest('[data-fc-trial]')) { try { await Backend.startFcTrial(FC_PLAN.trialDays); closeDlg(); toast(`${FC_PLAN.trialDays} ימי ניסיון התחילו`); refreshFc(); } catch (ex) { toast(/trial used/.test(ex.message) ? 'כבר השתמשת בניסיון בחשבון הזה' : 'משהו השתבש'); } return; }
if (t.closest('[data-fc-resume]')) { await Backend.resumeFc(); toast('המנוי ימשיך להתחדש'); refreshFc(); renderAccount(); }
});
if (Backend.onChange) Backend.onChange(() => refreshFc());
addEventListener('np:listings', refreshFc);   // אחרי שהשרת נטען
refreshFc();
}
const SAMPLE_ABROAD = [
{ id: 'ab1', sample: true, prop_type: 'apartment', exp_yield: 5.5, country: 'CY', currency: 'EUR', name: 'פרויקט לדוגמה בלרנקה', city: 'לרנקה', hood: 'ליד הטיילת', company: 'יזם לדוגמה', delivery: 'סוף 2027',
description: 'בניין בן 5 קומות, דירות 1–3 חדרים. פרויקט לדוגמה בלבד: השם, הנתונים והמחירים בדויים להמחשה.', photos: [imgURL(CONFIG.buildings[2].image, 900)] },
{ id: 'ab2', sample: true, prop_type: 'villa', exp_yield: 4.5, country: 'CY', currency: 'EUR', name: 'פרויקט לדוגמה בפאפוס', city: 'פאפוס', hood: 'גבעות', company: 'יזם לדוגמה', delivery: 'אמצע 2028',
description: 'וילות ודירות גן. פרויקט לדוגמה בלבד: השם, הנתונים והמחירים בדויים להמחשה.', photos: [imgURL(LISTING_PHOTOS[5], 900)] },
{ id: 'ab3', sample: true, prop_type: 'studio', exp_yield: 5, country: 'GR', currency: 'EUR', name: 'פרויקט לדוגמה באתונה', city: 'אתונה', hood: 'מרכז', company: 'יזם לדוגמה', delivery: '2027',
description: 'שיפוץ בניין לשימור לדירות קטנות להשכרה. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[2], 900)] },
{ id: 'ab4', sample: true, prop_type: 'apartment', exp_yield: 4, country: 'PT', currency: 'EUR', name: 'פרויקט לדוגמה בפורטו', city: 'פורטו', hood: 'ליד הנהר', company: 'יזם לדוגמה', delivery: 'סוף 2028',
description: 'בניין חדש, 2–4 חדרים. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[4], 900)] },
{ id: 'ab5', sample: true, prop_type: 'studio', exp_yield: 7.5, country: 'GE', currency: 'USD', name: 'פרויקט לדוגמה בבטומי', city: 'בטומי', hood: 'קו ראשון לים', company: 'יזם לדוגמה', delivery: '2027',
description: 'מגדל מגורים עם דירות סטודיו ו-2 חדרים. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[0], 900)] }
].map((p, i) => ({ ...p, units: sampleUnits(31 + i * 7, { CY: 3000, GR: 3200, PT: 4200, GE: 1500 }[p.country] || 3000).map(u => ({ ...u, building: u.building === 'B' ? 'B' : 'A', rooms: Math.max(1, u.rooms - 2), sqm: Math.round(u.sqm * .6), outdoor_sqm: Math.round(u.outdoor_sqm * .7), price: Math.round(u.price * .55 / 1000) * 1000 })) }));
PRJ.list.push(...SAMPLE_ABROAD);
const AB_EXTRA = {   // מה שלא היה ב-AB: שפה, מטבע, ומס רכישה בישראל (עובדה קבועה: לא חל על דירה בחו״ל)
GR: { lang: 'יוונית', curc: 'EUR' }, CY: { lang: 'יוונית, אנגלית', curc: 'EUR' }, PT: { lang: 'פורטוגזית', curc: 'EUR' }, RO: { lang: 'רומנית', curc: 'EUR' },
GE: { lang: 'גאורגית, רוסית', curc: 'USD' }, DE: { lang: 'גרמנית', curc: 'EUR' }, AE: { lang: 'ערבית, אנגלית', curc: 'AED' }, US: { lang: 'אנגלית', curc: 'USD' }
};
const WMC = 'https://upload.wikimedia.org/wikipedia/commons/thumb/';
const CC = { 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/' };
const AB_PHOTOS = {
US: { url: WMC + '7/7a/View_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu_%28cropped%29.jpg/500px-View_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu_%28cropped%29.jpg', alt: 'קו הרקיע של ניו יורק ובניין האמפייר סטייט', author: 'Dllu', page: 'https://commons.wikimedia.org/wiki/File:View_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu_(cropped).jpg', license: 'CC BY-SA 4.0' },
GR: { url: WMC + '2/2c/1029_Acropolis_of_Athens_in_Greece_at_night_Photo_by_Giles_Laurent.jpg/500px-1029_Acropolis_of_Athens_in_Greece_at_night_Photo_by_Giles_Laurent.jpg', alt: 'האקרופוליס באתונה בערב', author: 'Giles Laurent', page: 'https://commons.wikimedia.org/wiki/File:1029_Acropolis_of_Athens_in_Greece_at_night_Photo_by_Giles_Laurent.jpg', license: 'CC BY-SA 4.0' },
CY: { url: WMC + 'c/cc/Skyscrapers_in_Limassol.jpg/500px-Skyscrapers_in_Limassol.jpg', alt: 'מגדלי מגורים על קו החוף בלימסול', author: 'Στέφανος Νικολάου', page: 'https://commons.wikimedia.org/wiki/File:Skyscrapers_in_Limassol.jpg', license: 'CC BY-SA 4.0' },
PT: { url: WMC + 'e/e5/Puente_Don_Luis_I%2C_Oporto%2C_Portugal%2C_2012-05-09%2C_DD_13.JPG/500px-Puente_Don_Luis_I%2C_Oporto%2C_Portugal%2C_2012-05-09%2C_DD_13.JPG', alt: 'גשר דום לואיש מעל נהר הדורו בפורטו', author: 'Diego Delso', page: 'https://commons.wikimedia.org/wiki/File:Puente_Don_Luis_I,_Oporto,_Portugal,_2012-05-09,_DD_13.JPG', license: 'CC BY-SA 3.0' },
AE: { url: WMC + '9/90/Burj_Khalifa_%28worlds_tallest_building%29_and_the_Dubai_skyline_%2825781049892%29.jpg/500px-Burj_Khalifa_%28worlds_tallest_building%29_and_the_Dubai_skyline_%2825781049892%29.jpg', alt: 'קו הרקיע של דובאי ובורג׳ ח׳ליפה בשקיעה', author: 'imran shahabuddin', page: 'https://commons.wikimedia.org/wiki/File:Burj_Khalifa_(worlds_tallest_building)_and_the_Dubai_skyline_(25781049892).jpg', license: 'CC BY 2.0' },
GE: { url: WMC + '4/45/View_of_Tbilisi_from_Tabori_Church_2023-10-08-2.jpg/500px-View_of_Tbilisi_from_Tabori_Church_2023-10-08-2.jpg', alt: 'מבט על טביליסי ונהר המטקוורי', author: 'Alexey Komarov', page: 'https://commons.wikimedia.org/wiki/File:View_of_Tbilisi_from_Tabori_Church_2023-10-08-2.jpg', license: 'CC BY-SA 4.0' },
RO: { url: WMC + '0/0b/Ateneo_Rumano%2C_Bucarest%2C_Ruman%C3%ADa%2C_2016-05-29%2C_DD_73.jpg/500px-Ateneo_Rumano%2C_Bucarest%2C_Ruman%C3%ADa%2C_2016-05-29%2C_DD_73.jpg', alt: 'האתנאום הרומני בבוקרשט', author: 'Diego Delso', page: 'https://commons.wikimedia.org/wiki/File:Ateneo_Rumano,_Bucarest,_Ruman%C3%ADa,_2016-05-29,_DD_73.jpg', license: 'CC BY-SA 4.0' },
DE: { url: WMC + 'a/a6/Brandenburger_Tor_abends.jpg/500px-Brandenburger_Tor_abends.jpg', alt: 'שער ברנדנבורג בברלין בערב', author: 'Thomas Wolf', page: 'https://commons.wikimedia.org/wiki/File:Brandenburger_Tor_abends.jpg', license: 'CC BY-SA 3.0' }
};
const AB_SHORT = { US: 'ארה״ב', GR: 'יוון', CY: 'קפריסין', PT: 'פורטוגל', AE: 'דובאי', GE: 'גאורגיה', RO: 'רומניה', DE: 'גרמניה' };
const AB_ORDER = ['US', 'GR', 'CY', 'PT', 'AE', 'GE', 'RO', 'DE'];   // סדר השורה: קודם 6 המדינות שהבעלים ביקש
const ABX = { country: 'CY', cmp: [], rates: null, city: '', rooms: 0, min: 0, max: 0, pcur: 'local', type: '', yld: 0, adv: false };
async function loadRates() {
try { const c = JSON.parse(localStorage.getItem('np_fx') || 'null'); if (c && Date.now() - c.t < 12 * 36e5) return (ABX.rates = c); } catch (e) { /* ignore */ }
try {
const r = await fetch('https://api.frankfurter.dev/v2/rates?base=EUR&quotes=ILS,USD,GBP'); if (!r.ok) throw new Error(r.status);
const arr = await r.json(), q = k => (arr.find(x => x.quote === k) || {}).rate;   // [{date, base, quote, rate}]
const eur = q('ILS'), usd = eur / q('USD'), gbp = q('GBP') ? eur / q('GBP') : null; if (!(eur > 0 && usd > 0)) throw new Error('bad rates');
ABX.rates = { EUR: eur, USD: usd, AED: usd / 3.6725, GBP: gbp, date: arr[0].date, t: Date.now() };
localStorage.setItem('np_fx', JSON.stringify(ABX.rates));
} catch (e) { ABX.rates = null; }
return ABX.rates;
}
const toILS = (cur, n) => ABX.rates && ABX.rates[cur] ? n * ABX.rates[cur] : null;
const rateNote = () => ABX.rates ? `שער יציג ${new Date(ABX.rates.date).toLocaleDateString(LOCALE)} (הבנק המרכזי האירופי). להמחשה — העסקה עצמה בשער של יום ההעברה.` : 'שער המטבע לא נטען כרגע.';
const abProjects = code => (typeof PRJ !== 'undefined' ? PRJ.list : []).filter(p => p.country && p.country !== 'IL' && (!code || p.country === code));
const abSorted = () => AB.slice().sort((a, b) => (AB_ORDER.indexOf(a.code) + 1 || 99) - (AB_ORDER.indexOf(b.code) + 1 || 99));
function renderAbTabs() {   // חבילה 8: ריבוע לכל מדינה, שורה נגללת לרוחב (הצמדה), לשוניות עם חיצים במקלדת
const host = $('#abTabs'); if (!host) return;
host.classList.add('ab-tiles');
host.innerHTML = abSorted().map(c => {
const n = abProjects(c.code).length, on = ABX.country === c.code, ph = AB_PHOTOS[c.code];
return `<button type="button" role="tab" class="ab-tile" data-abc="${c.code}" aria-selected="${on}" tabindex="${on ? 0 : -1}" aria-label="${escH((AB_SHORT[c.code] || c.name) + ', ' + (n ? (n === 1 ? 'פרויקט 1' : n + ' פרויקטים') : 'בקרוב'))}">
<span class="abt-ph" aria-hidden="true"><span class="ab-code sm">${c.code}</span>${ph ? `<img src="${ph.url}" alt="" width="132" height="132" loading="lazy" decoding="async">` : ''}</span>
<span class="abt-name">${AB_SHORT[c.code] || c.name}</span>${n ? `<b class="abt-n">${n === 1 ? 'פרויקט 1' : n + ' פרויקטים'}</b>` : '<small class="abt-soon">בקרוב</small>'}</button>`;
}).join('');
$$('img', host).forEach(im => im.addEventListener('error', () => { im.hidden = true; }, { once: true }));   // מקור לא זמין: נשאר ריבוע עם קוד המדינה
let cr = $('#abCredits');
if (!cr) { host.insertAdjacentHTML('afterend', '<p class="ab-credits" id="abCredits"></p>'); cr = $('#abCredits'); }
cr.innerHTML = 'צילומים (Wikimedia Commons, מוקטנים וחתוכים לריבוע): ' + abSorted().filter(c => AB_PHOTOS[c.code]).map(c => { const ph = AB_PHOTOS[c.code];
return `<span class="abc-i">${AB_SHORT[c.code] || c.name}: <bdi dir="ltr"><a href="${ph.page}" target="_blank" rel="noopener">${escH(ph.author)}</a>, <a href="${CC[ph.license]}" target="_blank" rel="noopener">${ph.license}</a></bdi></span>`; }).join(' · ');
}
function renderAbHero() {
const host = $('#abHero'); if (!host) return;
const c = AB.find(x => x.code === ABX.country), x = AB_EXTRA[c.code] || {}, r = ABX.rates && ABX.rates[x.curc];
const n = abProjects(c.code).length;
host.innerHTML = `<div class="ab-hero">
<div class="abh-top"><div><p class="eyebrow">${c.name} · ${c.where}</p><h2>${c.name}: ${LANG === 'he' ? `${c.goals.includes('yield') ? 'השקעה ' : ''}${c.goals.includes('holiday') ? 'ונופש ' : ''}${c.goals.includes('move') ? 'ומעבר לגור' : ''}`.replace(/ $/, '') : new Intl.ListFormat(LOCALE, { type: 'conjunction' }).format([['yield', 'השקעה'], ['holiday', 'נופש'], ['move', 'מעבר לגור']].filter(([g]) => c.goals.includes(g)).map(([, t]) => LANG === 'en' ? I18N.tr(t).toLowerCase() : I18N.tr(t)))}` + `</h2></div>
${n ? `<a class="btn btn-primary" href="#abProjects"><i class="ti ti-building"></i>${n} פרויקטים</a>` : `<button type="button" class="btn btn-primary" data-ab-wait="${c.code}"><i class="ti ti-bell-plus"></i>עדכנו אותי על פרויקטים</button>`}</div>
<div class="abh-kpis">
${DEMO_MODE ? `<div><b class="num">${c.cur}${c.budget[0]}K+</b><span>תקציב כניסה</span><small>המחשה</small></div>
<div><b class="num">${c.yld}</b><span>תשואה ברוטו משכירות</span><small>המחשה</small></div>` : ''}
<div><b>${c.fly}</b><span>זמן טיסה מתל אביב</span><small>טיסה ישירה, בערך</small></div>
<div><b class="num">0%</b><span>מס רכישה בישראל</span><small>מס רכישה הישראלי לא חל על דירה בחו״ל. במדינה עצמה יש מסים ועלויות משלה.</small></div>
<div><b class="num">${r ? '₪' + r.toFixed(2) : '—'}</b><span>1 ${x.curc} בשקלים</span><small>${ABX.rates ? 'שער יציג היום' : 'לא נטען'}</small></div>
</div>
<p class="sm">שפה: ${x.lang || '—'} · רמת מורכבות: ${'●'.repeat(c.cx)}${'○'.repeat(3 - c.cx)}${DEMO_MODE ? ' · <span>הטווחים להמחשה בלבד ומשתנים לפי עיר, פרויקט ומועד.</span>' : ''} מסים במדינה ובישראל — רק מול עורך דין ורואה חשבון.</p></div>`;
}
const convAmt = (from, n, to) => {   // המרה בין מטבעות דרך השקל (שער יציג). null כשאין שער
from = from || 'ILS'; if (from === to) return n;
const ils = from === 'ILS' ? n : toILS(from, n); if (ils == null) return null;
return to === 'ILS' ? ils : (ABX.rates && ABX.rates[to] ? ils / ABX.rates[to] : null);
};
const abFCur = () => ABX.pcur === 'ILS' && ABX.rates ? 'ILS' : ((AB_EXTRA[ABX.country] || {}).curc || 'EUR');   // מטבע סינון המחיר
const abAdvCount = () => (ABX.min || ABX.max ? 1 : 0) + (ABX.type ? 1 : 0) + (ABX.yld ? 1 : 0) + (ABX.rooms ? 1 : 0);
const abTypeOk = p => !ABX.type || p.prop_type === ABX.type || p.prop_type === 'mixed';
function abPriceOk(p) {
if (!ABX.min && !ABX.max) return true;
const fc = abFCur();
if (convAmt(p.currency, 1, fc) == null) return true;   // אין שער למטבע של הפרויקט: לא מסתירים אותו בגלל המחיר
return p.units.some(u => { if (u.status === 'sold' || !u.price) return false; const v = convAmt(p.currency, u.price, fc); return v != null && (!ABX.min || v >= ABX.min) && (!ABX.max || v <= ABX.max); });
}
function abCardHTML(p) {
const av = p.units.filter(u => u.status !== 'sold' && u.price), min = av.length ? Math.min(...av.map(u => u.price)) : 0;
const rooms = p.units.map(u => +u.rooms).filter(Boolean), sqm = p.units.map(u => u.sqm).filter(Boolean), floors = Math.max(0, ...p.units.map(u => u.floor || 0)) + 1;
const rng = a => a.length ? (Math.min(...a) === Math.max(...a) ? Math.min(...a) : `${Math.min(...a)}–${Math.max(...a)}`) : '—';
const ils = min && p.currency !== 'ILS' ? toILS(p.currency, min) : null, cn = (AB.find(c => c.code === p.country) || {}).name || '';
const tn = p.prop_type && typeof prjTypeName === 'function' ? prjTypeName(p.prop_type) : '', ey = p.exp_yield != null && p.exp_yield !== '' ? +p.exp_yield : null;
return `<article class="card ab-prj${p.premium ? ' prem' : ''}" data-abp="${escH(p.id)}" tabindex="0" role="button" aria-label="${escH(p.name)}, ${escH(p.city)}">
<div class="prj-ph">${p.photos && p.photos[0] ? phImg(p.photos[0], "card") : '<i class="ti ti-building-skyscraper"></i>'}${p.sample ? '<span class="rl-chip dark">דוגמה</span>' : ''}${p.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}</div>
<div class="prj-body">${min ? `<div class="abp-from"><small>החל מ-</small><b class="num">${moneyIn(p.currency, min)}</b>${ils ? `<small class="num">≈ ${short(Math.round(ils / 1000) * 1000)}</small>` : ''}</div>` : ''}
<small class="abp-dev">${escH(p.company || '')}</small><h3>${escH(p.name)}</h3><p class="where"><i class="ti ti-map-pin"></i>${escH(p.city)}, ${cn}</p>
<div class="abp-facts">${tn ? `<span><i class="ti ti-home"></i>${escH(tn)}</span>` : ''}<span><i class="ti ti-bed"></i>${rng(rooms)} חד׳</span><span><i class="ti ti-stairs"></i>${floors} קומות</span><span><i class="ti ti-ruler-2"></i>${rng(sqm)} מ״ר</span>${p.delivery ? `<span><i class="ti ti-calendar"></i>${escH(p.delivery)}</span>` : ''}</div>
${ey != null ? `<p class="abp-yld"><i class="ti ti-chart-line"></i>תשואה צפויה לפי היזם: <b>${pctTxt(ey)}</b>${p.sample ? ' <small>(דוגמה)</small>' : ''}</p>` : ''}</div></article>`;
}
function abAdvHTML() {
const cur = (AB_EXTRA[ABX.country] || {}).curc || 'EUR', fc = abFCur(), mult = { AED: 4 }[cur] || 1;
const steps = fc === 'ILS' ? [200000, 400000, 600000, 800000, 1000000, 1500000, 2000000, 3000000] : [50000, 100000, 150000, 200000, 300000, 500000, 750000, 1000000].map(v => v * mult);
const opts = (cv, any) => `<option value="0">${any}</option>` + steps.map(v => `<option value="${v}"${cv === v ? ' selected' : ''}>${moneyIn(fc, v)}</option>`).join('');
const types = typeof PRJ_TYPES !== 'undefined' ? PRJ_TYPES.filter(t => t[0] !== 'mixed') : [];
return `<div class="adv-panel ab-adv" id="abAdv">
<div class="adv-grid">
<div class="adv-f"><span>מחיר דירה</span><div class="adv-pair"><select id="abxMin" aria-label="מחיר מ-">${opts(ABX.min, 'מ-')}</select><select id="abxMax" aria-label="מחיר עד">${opts(ABX.max, 'עד')}</select></div></div>
<div class="adv-f"><span>מטבע המחיר</span><div class="ab-cur" role="group" aria-label="מטבע לסינון המחיר">
<button type="button" data-abx-cur="local" aria-pressed="${fc !== 'ILS'}">${cur} ${curSym(cur).trim()}</button><button type="button" data-abx-cur="ILS" aria-pressed="${fc === 'ILS'}"${ABX.rates ? '' : ' disabled title="שער המטבע לא נטען"'}>₪ שקלים</button></div></div>
<label class="adv-f"><span>סוג נכס</span><select id="abxType"><option value="">הכול</option>${types.map(([k, t]) => `<option value="${k}"${ABX.type === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
<label class="adv-f"><span>תשואה צפויה לפי היזם</span><select id="abxYld"><option value="0">הכול</option>${[3, 4, 5, 6, 7, 8].map(v => `<option value="${v}"${ABX.yld === v ? ' selected' : ''}>מ-${v}% ומעלה</option>`).join('')}</select></label>
<label class="adv-f"><span>חדרים</span><select id="abxRooms"><option value="0">הכול</option>${[1, 2, 3, 4].map(v => `<option value="${v}"${ABX.rooms === v ? ' selected' : ''}>${v}+</option>`).join('')}</select></label>
</div>
<p class="sm">${fc === 'ILS' ? 'הסינון בשקלים לפי השער היציג (להמחשה).' : 'הסינון במטבע המקומי.'} התשואה היא מה שהיזם מצהיר, לא בדיקה שלנו.</p>
<div class="adv-acts"><button type="button" class="btn btn-line" data-abx-clear><i class="ti ti-x"></i>ניקוי הסינון המתקדם</button><button type="button" class="btn btn-primary" data-abx-adv>הצגת התוצאות</button></div></div>`;
}
function renderAbProjects() {
const host = $('#abProjects'); if (!host) return;
const all = abProjects(ABX.country), cities = [...new Set(all.map(p => p.city))];
const list = all.filter(p => (!ABX.city || p.city === ABX.city) && abPriceOk(p) && (!ABX.rooms || p.units.some(u => +u.rooms >= ABX.rooms)) && abTypeOk(p) && (!ABX.yld || (p.exp_yield != null && +p.exp_yield >= ABX.yld)));
const c = AB.find(x => x.code === ABX.country), n = abAdvCount();
host.innerHTML = `<div class="sec-head"><div><h2>פרויקטים ב${c.name}</h2><p class="lead">יזמים מפרסמים, אנחנו בודקים לפני שעולה. מחירים במטבע המקומי, ובשקלים לפי השער היציג.</p></div></div>
${all.length ? `<div class="car-bar">
<label class="y-sel"><span>מדינה</span><select id="abxCountry">${abSorted().map(x => `<option value="${x.code}"${x.code === ABX.country ? ' selected' : ''}>${x.name}</option>`).join('')}</select></label>
<label class="y-sel"><span>עיר</span><select id="abxCity"><option value="">הכול</option>${cities.map(x => `<option${ABX.city === x ? ' selected' : ''}>${escH(x)}</option>`).join('')}</select></label>
<button type="button" class="tool-chip adv-btn${n ? ' on' : ''}" data-abx-adv aria-expanded="${ABX.adv}" aria-controls="abAdv"><i class="ti ti-adjustments-alt"></i>סינון מתקדם<b class="adv-n"${n ? '' : ' hidden'}>${n || ''}</b></button>
<span class="car-count" aria-live="polite">${list.length === 1 ? 'פרויקט 1' : list.length + ' פרויקטים'}</span></div>
${ABX.adv ? abAdvHTML() : ''}
<div class="prj-grid">${list.map(abCardHTML).join('') || '<p class="empty">אין פרויקטים שמתאימים לסינון.</p>'}</div>
<p class="sm">${rateNote()}</p>`
: `<div class="acc-empty panel"><i class="ti ti-building-community"></i><p>עוד אין פרויקטים ב${c.name}. רוצים לשמוע כשיעלה פרויקט ראשון?</p><button type="button" class="btn btn-primary" data-ab-wait="${c.code}"><i class="ti ti-bell-plus"></i>עדכנו אותי</button></div>`}
<div class="ab-dev-cta"><div><b><i class="ti ti-building-plus"></i>יזם או משווק בחו״ל?</b><span>מפרסמים פרויקט עם טבלת דירות, מצב בזמן אמת ושליחה בוואטסאפ — כמו פרויקטים בישראל.</span></div><div class="ab-dev-btns"><button type="button" class="btn btn-line" data-prj-publish-ab>פרסום פרויקט</button><button type="button" class="btn btn-line" data-prj-quote>הצעת מחיר לפרסום</button></div></div>`;
}
function renderAbCmpBar() {
const bar = $('#abCmpBar'); if (!bar) return;
bar.hidden = !ABX.cmp.length;
bar.innerHTML = `<span>${ABX.cmp.map(k => AB.find(c => c.code === k).name).join(' · ')}</span><button type="button" class="btn btn-primary" data-abcmp-go ${ABX.cmp.length < 2 ? 'disabled' : ''}><i class="ti ti-columns"></i>השוואה</button><button type="button" class="btn btn-ghost" data-abcmp-clear>ניקוי</button>`;
$$('[data-abcmp]').forEach(b => { const on = ABX.cmp.includes(b.dataset.abcmp); b.setAttribute('aria-pressed', on); b.innerHTML = `<i class="ti ${on ? 'ti-check' : 'ti-plus'}"></i>${on ? 'בהשוואה' : 'להשוואה'}`; });
}
function openAbCompare() {
const cs = ABX.cmp.map(k => AB.find(c => c.code === k));
const rows = [['אזורים', c => c.where], ...(DEMO_MODE ? [['תקציב כניסה (המחשה)', c => `${c.cur}${c.budget[0]}K–${c.budget[1]}K`], ['תשואה ברוטו (המחשה)', c => c.yld]] : []), ['טיסה', c => c.fly], ['שפה', c => (AB_EXTRA[c.code] || {}).lang || '—'],
['מטבע', c => (AB_EXTRA[c.code] || {}).curc || '—'], ['מורכבות', c => '●'.repeat(c.cx) + '○'.repeat(3 - c.cx)], ['מתאים ל', c => c.goals.map(g => ({ yield: 'תשואה', holiday: 'נופש', move: 'מעבר' })[g]).join(', ')],
['יתרונות', c => c.pros.join(' · ')], ['חסרונות', c => c.cons.join(' · ')], ['פרויקטים באתר', c => abProjects(c.code).length || 'בקרוב']];
openDlg('html', { wide: true, html: `<h3 id="dlgTitle">השוואת מדינות</h3><div class="cp-wrap"><table class="ucmp-table ab-cmp"><thead><tr><th></th>${cs.map(c => `<th>${c.name}</th>`).join('')}</tr></thead>
<tbody>${rows.map(([t, f]) => `<tr><th>${t}</th>${cs.map(c => `<td>${escH(String(f(c)))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="sm">הטווחים להמחשה בלבד, לא נתוני שוק מאומתים.</p>` });
}
function abSetCountry(code) {   // מחליפים מדינה: עיר ומחיר מתאפסים (מטבע אחר), סוג/תשואה/חדרים נשארים
if (!AB.some(c => c.code === code)) return;
ABX.country = code; ABX.city = ''; ABX.min = 0; ABX.max = 0; renderAbroadV2(); syncAbCalc();
}
function renderAbroadV2() { renderAbTabs(); renderAbHero(); renderAbProjects(); }
function initAbroadV2() {
if (!$('#abTabs')) return;
const addCmp = () => { $$('#abGrid .ab').forEach(card => { if ($('[data-abcmp]', card)) return; const code = $('[data-ab]', card)?.dataset.ab; if (code) card.insertAdjacentHTML('beforeend', `<button type="button" class="tl ab-cmp-btn" data-abcmp="${code}"></button>`); }); renderAbCmpBar(); };
new MutationObserver(addCmp).observe($('#abGrid'), { childList: true }); addCmp();
$('#abroad').addEventListener('click', e => {
const t = e.target;
const tab = t.closest('[data-abc]'); if (tab) { abSetCountry(tab.dataset.abc); $(`#abTabs [data-abc="${ABX.country}"]`)?.focus({ preventScroll: true }); return; }
const ab = t.closest('[data-abx-adv]'); if (ab) { ABX.adv = !ABX.adv; renderAbProjects(); $(ABX.adv ? '#abxMin' : '[data-abx-adv]')?.focus({ preventScroll: true }); return; }
const ac = t.closest('[data-abx-cur]'); if (ac) { const v = ac.dataset.abxCur; if ((v === 'ILS') !== (abFCur() === 'ILS')) { ABX.pcur = v; ABX.min = 0; ABX.max = 0; renderAbProjects(); $(`[data-abx-cur="${v}"]`)?.focus(); } return; }
if (t.closest('[data-abx-clear]')) { Object.assign(ABX, { min: 0, max: 0, type: '', yld: 0, rooms: 0 }); renderAbProjects(); $('#abxMin')?.focus(); return; }
const p = t.closest('[data-abp]'); if (p) { PRJ.cur = p.dataset.abp; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; goTo('projects'); renderProjects(); scrollTo(0, 0); return; }
const w = t.closest('[data-ab-wait]'); if (w) { openDlg('waitlist'); setTimeout(() => { const f = $('#leadForm'), c = AB.find(x => x.code === w.dataset.abWait); const inp = f && f.querySelector('[name=country]'); if (inp) inp.value = c.name; }, 60); return; }
if (t.closest('[data-prj-publish-ab]')) { if (typeof startProjectPublish === 'function') startProjectPublish(); return; }
const cb = t.closest('[data-abcmp]'); if (cb) { const k = cb.dataset.abcmp, i = ABX.cmp.indexOf(k); if (i >= 0) ABX.cmp.splice(i, 1); else if (ABX.cmp.length >= 3) toast('אפשר להשוות עד 3 מדינות'); else ABX.cmp.push(k); renderAbCmpBar(); return; }
if (t.closest('[data-abcmp-go]')) { openAbCompare(); return; }
if (t.closest('[data-abcmp-clear]')) { ABX.cmp = []; renderAbCmpBar(); }
});
$('#abroad').addEventListener('change', e => {
if (e.target.id === 'abxCity') { ABX.city = e.target.value; renderAbProjects(); $('#abxCity')?.focus(); }
const id = e.target.id, keep = () => $('#' + id)?.focus();
if (id === 'abxCountry') { abSetCountry(e.target.value); $('#abxCountry')?.focus(); return; }
if (id === 'abxMin') { ABX.min = +e.target.value; renderAbProjects(); keep(); }
if (id === 'abxMax') { ABX.max = +e.target.value; renderAbProjects(); keep(); }
if (id === 'abxRooms') { ABX.rooms = +e.target.value; renderAbProjects(); keep(); }
if (id === 'abxType') { ABX.type = e.target.value; renderAbProjects(); keep(); }
if (id === 'abxYld') { ABX.yld = +e.target.value; renderAbProjects(); keep(); }
});
$('#abroad').addEventListener('keydown', e => {   // לשוניות המדינות: חיצים / Home / End (ב-RTL ימינה = הקודם)
const tb = e.target.closest('#abTabs [data-abc]');
if (tb && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
e.preventDefault(); const bs = $$('#abTabs [data-abc]'), i = bs.indexOf(tb), rtl = getComputedStyle(tb).direction === 'rtl';
const k = e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + ((e.key === 'ArrowLeft') === rtl ? 1 : -1) + bs.length) % bs.length;
abSetCountry(bs[k].dataset.abc); const nb = $(`#abTabs [data-abc="${bs[k].dataset.abc}"]`); nb?.focus(); nb?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); return;
}
});
$('#abroad').addEventListener('keydown', e => { const p = e.target.closest('[data-abp]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); } });
addEventListener('np:projects', renderAbroadV2);
$('#axCur')?.addEventListener('change', () => { const r = ABX.rates && ABX.rates[$('#axCur').value]; if (r) { $('#axRate').value = r.toFixed(2); $('#axRate').dispatchEvent(new Event('input', { bubbles: true })); } });
renderAbroadV2();
const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); loadRates().then(() => { renderAbroadV2(); syncAbCalc(); }); } });
io.observe($('#abroad'));
}
function syncAbCalc() {   // מטבע ושער במחשבון לפי המדינה שנבחרה
const curc = (AB_EXTRA[ABX.country] || {}).curc, sel = $('#axCur'); if (!sel || !curc || ![...sel.options].some(o => o.value === curc)) return;
sel.value = curc; const r = ABX.rates && ABX.rates[curc]; if (r) $('#axRate').value = r.toFixed(2);
const lab = $('#axRate')?.closest('label')?.querySelector('span'); if (lab && ABX.rates) lab.textContent = 'שער המטבע בשקלים (נטען אוטומטית, אפשר לשנות)';
$('#axRate')?.dispatchEvent(new Event('input', { bubbles: true }));
}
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
$$(`dialog .legal[data-doc="${k}"]`).forEach(box => { box.innerHTML = html; });   // נפתח מקישור ישיר (?doc=terms) לפני שהמסמך הגיע
})().catch(() => { delete legalJobs[k]; }));   // נשאר התקציר שב-app3.js
}
function loadLegalDocs() { return Promise.all(Object.keys(LEGAL_FILES).map(loadLegal)); }
function initLegalDocs() { (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => loadLegalDocs(), { timeout: 4000 }); }
const MKT = { data: null, sel: '40010' };
const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const mLabel = p => `${HE_MONTHS[p.m - 1]} ${p.y}`;
function chgOver(pts, months) { const a = pts[pts.length - 1], b = pts.find(p => (a.y - p.y) * 12 + (a.m - p.m) === months); return b ? (a.v / b.v - 1) * 100 : null; }
const fmtPct = v => v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
function mktChart(s) {
const pts = s.points.slice(-61), W = 640, H = 220, P = 34, vs = pts.map(p => p.v), lo = Math.min(...vs), hi = Math.max(...vs), rng = hi - lo || 1;
const x = i => P + (i / (pts.length - 1)) * (W - P * 2), y = v => H - P - ((v - lo) / rng) * (H - P * 2);
const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
const yrs = pts.map((p, i) => [p, i]).filter(([p]) => p.m === 1);
return `<svg class="mkt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="מדד מחירי הדירות, ${escH(s.name)}, 5 שנים אחרונות: מ-${pts[0].v} ל-${pts[pts.length - 1].v}">
${[lo, (lo + hi) / 2, hi].map(v => `<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)"/><text x="${W - P + 4}" y="${y(v) + 4}" style="fill:var(--muted);font:11px var(--font-n)">${Math.round(v)}</text>`).join('')}
${yrs.map(([p, i]) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" style="fill:var(--muted);font:11px var(--font-n)">${p.y}</text>`).join('')}
<path d="${d} L${x(pts.length - 1)},${H - P} L${x(0)},${H - P} Z" style="fill:rgb(var(--brand-rgb) / .10)"/><path d="${d}" style="fill:none;stroke:var(--brand);stroke-width:2.5;stroke-linejoin:round"/>
<circle cx="${x(pts.length - 1)}" cy="${y(pts[pts.length - 1].v)}" r="4" style="fill:var(--brand)"/></svg>`;
}
function renderMarket() {
const host = $('#mktPanel'), D = MKT.data; if (!host || !D) return;
const s = D.series.find(x => x.code === MKT.sel) || D.series[0], last = s.points[s.points.length - 1];
host.innerHTML = `<article class="panel mkt">
<div class="mkt-head"><div><h3><i class="ti ti-chart-line"></i>מדד מחירי הדירות — נתונים רשמיים</h3><p class="sm">${escH(D.note || '')}</p></div><span class="mkt-badge"><i class="ti ti-circle-check"></i>הלמ״ס · ${mLabel(last)}</span></div>
<div class="uf-chips mkt-chips" role="group" aria-label="אזור">${D.series.map(x => `<button type="button" data-mkt="${x.code}" aria-pressed="${x.code === s.code}">${x.code === '40010' ? 'כל הארץ' : escH(x.name)}</button>`).join('')}</div>
<div class="mkt-kpis"><div><span>שינוי בחודש</span><b class="num">${fmtPct(last.pct)}</b></div><div><span>שינוי בשנה</span><b class="num">${fmtPct(last.yoy != null ? last.yoy : chgOver(s.points, 12))}</b></div><div><span>שינוי ב-5 שנים</span><b class="num">${fmtPct(chgOver(s.points, 60))}</b></div><div><span>ערך המדד</span><b class="num">${last.v}</b><small>בסיס ${escH(s.base)}</small></div></div>
${mktChart(s)}
<p class="sm">מקור: <a href="${escH(D.sourceUrl)}" target="_blank" rel="noopener">${escH(D.source)}</a> · עודכן אצלנו ${new Date(D.updated).toLocaleDateString(LOCALE)}. המדד משקף שינוי במחירים, לא מחיר של דירה מסוימת.</p></article>`;
}
async function initMarket() {
const yieldSec = $('#yield .page-head'); if (yieldSec && !$('#mktPanel')) yieldSec.insertAdjacentHTML('afterend', '<div id="mktPanel"></div>');
try { const r = await fetch('data/market.json', { cache: 'no-cache' }); if (!r.ok) return; MKT.data = await r.json(); } catch (e) { return; }
renderMarket();
document.addEventListener('click', e => { const b = e.target.closest('[data-mkt]'); if (b) { MKT.sel = b.dataset.mkt; renderMarket(); } });
}
function shareItem(kind, id) {
const base = location.origin + location.pathname, key = { l: 'listing', c: 'car', p: 'prj' }[kind];   // חבילה 3ג: ?listing=
if (kind === 'l') { const l = LISTINGS.find(x => String(x.id) === String(id)); if (!l) return null;
return { url: `${base}?${key}=${encodeURIComponent(l.id)}#listings`, title: `${l.street}, ${l.city}`, text: I18N.tr(`${nonRes(l.mode) ? l.kind || (l.mode === 'business' ? 'עסק למכירה' : 'נכס מסחרי') : (l.rooms ? l.rooms + ' חד׳ · ' : '') + (l.sqm ? l.sqm + ' מ״ר' : '')}${LANG === 'he' ? ' ב' : ' · '}${l.city} — ${money(l)}${l.unit === 'month' ? ' לחודש' : ''}`) + (l.user ? '' : I18N.tr(' (נכס לדוגמה)')) }; }
if (kind === 'c') { const c = (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(x => String(x.id) === String(id)); if (!c) return null;
return { url: `${base}?${key}=${encodeURIComponent(c.id)}#cars`, title: `${c.make} ${c.model} ${c.year}`, text: I18N.tr(`${c.make} ${c.model} ${c.year}, ${kmF(c.km || 0)} — ${fmtPrice(c.price)}`) + (c.user ? '' : I18N.tr(' (רכב לדוגמה)')) }; }
if (kind === 'p') { const p = (typeof PRJ !== 'undefined' ? PRJ.list : []).find(x => String(x.id) === String(id)); if (!p) return null;
return { url: `${base}?${key}=${encodeURIComponent(p.id)}#projects`, title: p.name, text: `${p.name} — ${I18N.tr(p.city)}` + (p.sample ? I18N.tr(' (פרויקט לדוגמה)') : '') }; }
return null;
}
const SHARE_NETS = [
['wa', 'וואטסאפ', 'ti-brand-whatsapp', s => `https://wa.me/?text=${encodeURIComponent(`${s.text}\n${s.url}`)}`],
['fb', 'פייסבוק', 'ti-brand-facebook', s => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(s.url)}`],
['x', 'X', 'ti-brand-x', s => `https://x.com/intent/post?text=${encodeURIComponent(s.text)}&url=${encodeURIComponent(s.url)}`],
['li', 'לינקדאין', 'ti-brand-linkedin', s => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(s.url)}`],
['tg', 'טלגרם', 'ti-brand-telegram', s => `https://t.me/share/url?url=${encodeURIComponent(s.url)}&text=${encodeURIComponent(s.text)}`],
['ig', 'אינסטגרם', 'ti-brand-instagram', null],
['tt', 'טיקטוק', 'ti-brand-tiktok', null],
['mail', 'מייל', 'ti-mail', s => `mailto:?subject=${encodeURIComponent(s.title + ' — NexIL')}&body=${encodeURIComponent(`${s.text}\n${s.url}`)}`]
];
const SHR = { cur: null };
function copyLink(url, msg) {
const done = () => toast(msg || 'הקישור הועתק'), fail = () => toast('לא הצלחנו להעתיק. אפשר להעתיק מהשורה.');
if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, fail); else fail();
}
function openShare(kind, id) {
const s = shareItem(kind, id); if (!s) return; SHR.cur = s;
const back = prevViewIsListing() ? '<button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה למודעה</button>' : '';
openDlg('html', { html: `<h3 id="dlgTitle">שיתוף המודעה</h3><p class="tv-sub">${escH(s.title)}</p>
<div class="shr-grid">${SHARE_NETS.map(([k, t, ic]) => `<button type="button" class="shr-b shr-${k}" data-shr-net="${k}"><i class="ti ${ic}"></i><span>${t}</span></button>`).join('')}
${navigator.share ? '<button type="button" class="shr-b" data-shr-net="more"><i class="ti ti-dots"></i><span>עוד אפשרויות</span></button>' : ''}</div>
<div class="shr-link"><input type="text" readonly dir="ltr" value="${escH(s.url)}" aria-label="קישור למודעה"><button type="button" class="btn btn-primary" data-shr-net="copy"><i class="ti ti-copy"></i>העתקה</button></div>
<p class="sm" id="shrNote" aria-live="polite"></p>${back}` });
}
function prevViewIsListing() { try { return typeof view !== 'undefined' && view && view.type === 'listing'; } catch (e) { return false; } }
function shareNet(k) {
const s = SHR.cur; if (!s) return;
if (k === 'copy') { copyLink(s.url); return; }
if (k === 'more' || ((k === 'ig' || k === 'tt') && navigator.share && matchMedia('(pointer:coarse)').matches)) { navigator.share({ title: s.title, text: s.text, url: s.url }).catch(() => {}); return; }
if (k === 'ig' || k === 'tt') {          // אין קישור שיתוף לאינסטגרם/טיקטוק מאתר — מעתיקים ומסבירים
const n = k === 'ig' ? 'באינסטגרם' : 'בטיקטוק'; copyLink(s.url, 'הקישור הועתק');
const note = $('#shrNote'); if (note) note.textContent = `הקישור הועתק. ${n} מדביקים אותו בסטורי (מדבקת קישור), בביו או בהודעה. מהטלפון אפשר לשתף ישירות דרך "עוד אפשרויות".`; return;
}
const net = SHARE_NETS.find(x => x[0] === k); if (!net) return;
const url = net[3](s); if (k === 'mail') location.href = url; else window.open(url, '_blank', 'noopener,width=640,height=600');
}
const shrBtn = (kind, id, cls = 'shr') => `<button type="button" class="${cls}" aria-label="שיתוף המודעה" title="שיתוף" data-shr="${kind}:${escH(id)}"><i class="ti ti-share-3"></i></button>`;
function openSharedFromUrl() {
const q = new URLSearchParams(location.search), l = q.get('listing') || q.get('l'), c = q.get('car'), p = q.get('prj'); if (!l && !c && !p) return;
const clean = () => { if (l || c) return; q.delete('l'); q.delete('listing'); q.delete('car'); q.delete('prj'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); };
const tryOpen = () => {
if (l) { const x = LISTINGS.find(y => String(y.id) === l); if (!x) return false; goTo('listings'); openListing(x.id); }
else if (c) { const x = (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(y => String(y.id) === c); if (!x) return false; goTo('cars'); openCar(x.id); }
else { const x = (typeof PRJ !== 'undefined' ? PRJ.list : []).find(y => String(y.id) === p); if (!x) return false; PRJ.cur = x.id; PRJ.cmp = []; goTo('projects'); renderProjects(); }
clean(); return true;
};
if (tryOpen()) return;
const ev = l ? 'np:listings' : c ? 'np:cars' : 'np:projects';
addEventListener(ev, function h() { if (tryOpen()) removeEventListener(ev, h); });
setTimeout(() => { const q2 = new URLSearchParams(location.search); if ((l ? (q2.has('listing') || q2.has('l')) : q2.has(c ? 'car' : 'prj')) && !dlg.open) { history.replaceState(null, '', urlWith(null)); toast('המודעה כבר לא באתר'); } }, 12000);
}
const SK = { els: [], undo: [], tool: 'wall', label: 'סלון', drag: null, W: 800, H: 560, M: 40 /* פיקסלים למטר */, done: null };
const SK_LABELS = ['סלון', 'מטבח', 'פינת אוכל', 'חדר שינה', 'חדר הורים', 'ממ״ד', 'חדר רחצה', 'שירותים', 'מרפסת', 'מחסן', 'כניסה', 'חדר עבודה'];
const skSnap = v => Math.round(v / (SK.M / 4)) * (SK.M / 4);       // רשת של 25 ס״מ
function skPt(e) { const cv = $('#skCv'), r = cv.getBoundingClientRect(); return [skSnap((e.clientX - r.left) * SK.W / r.width), skSnap((e.clientY - r.top) * SK.H / r.height)]; }
function skAngle(a, b) {         // קיר ישר או באלכסון של 45°
const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
return [skSnap(a[0] + Math.cos(ang) * L), skSnap(a[1] + Math.sin(ang) * L)];
}
function skDraw(cv, o = {}) {
const x = cv.getContext('2d'), k = cv.width / SK.W, ink = o.print ? '#2B2326' : cssVar('--ink') || '#2B2326', brand = cssVar('--brand') || '#9B5470';
x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, SK.W, SK.H);
x.lineWidth = 1; x.strokeStyle = o.print ? '#f1eeea' : '#ece7e2';
for (let i = 0; i <= SK.W; i += SK.M / 2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, SK.H); x.stroke(); }
for (let j = 0; j <= SK.H; j += SK.M / 2) { x.beginPath(); x.moveTo(0, j); x.lineTo(SK.W, j); x.stroke(); }
const els = SK.drag && SK.drag.el ? [...SK.els, SK.drag.el] : SK.els;
x.lineCap = 'square'; x.lineJoin = 'miter';
els.forEach(el => {
x.strokeStyle = ink; x.lineWidth = 6;
if (el.t === 'w') { x.beginPath(); x.moveTo(...el.a); x.lineTo(...el.b); x.stroke(); }
if (el.t === 'r') { x.strokeRect(Math.min(el.a[0], el.b[0]), Math.min(el.a[1], el.b[1]), Math.abs(el.b[0] - el.a[0]), Math.abs(el.b[1] - el.a[1])); }
if (el.t === 'd') { x.lineWidth = 2; x.strokeStyle = brand; x.beginPath(); x.moveTo(el.p[0], el.p[1]); x.arc(el.p[0], el.p[1], SK.M * .85, -Math.PI / 2, 0); x.closePath(); x.stroke(); }
if (el.t === 'l') { x.fillStyle = ink; x.font = '600 17px Heebo, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(el.s, el.p[0], el.p[1]); }
});
const d = SK.drag && SK.drag.el;            // מידה חיה בזמן שרטוט
if (d && (d.t === 'w' || d.t === 'r') && !o.print) {
const w = Math.abs(d.b[0] - d.a[0]) / SK.M, h = Math.abs(d.b[1] - d.a[1]) / SK.M, t = d.t === 'w' ? `${(Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) / SK.M).toFixed(2)} מ׳` : `${w.toFixed(2)} × ${h.toFixed(2)} מ׳`;
x.font = '600 14px Heebo, Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = brand; x.fillText(t, (d.a[0] + d.b[0]) / 2, Math.min(d.a[1], d.b[1]) - 12);
}
if (o.print) {                               // סרגל קנה מידה + הערה
x.strokeStyle = '#2B2326'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, SK.H - 22); x.lineTo(20 + SK.M, SK.H - 22); x.stroke();
x.fillStyle = '#6E6068'; x.font = '13px Heebo, Arial, sans-serif'; x.textAlign = 'left'; x.fillText('1 מ׳', 20 + SK.M + 6, SK.H - 22);
x.textAlign = 'right'; x.fillText('שרטוט של המפרסם — המידות משוערות', SK.W - 16, SK.H - 22);
}
}
function skNear(p) {
let best = null, bd = SK.M * .6;
SK.els.forEach((el, i) => {
let d = Infinity;
if (el.t === 'l' || el.t === 'd') d = Math.hypot(el.p[0] - p[0], el.p[1] - p[1]);
else { const segs = el.t === 'w' ? [[el.a, el.b]] : (([a, b]) => [[a, [b[0], a[1]]], [[b[0], a[1]], b], [b, [a[0], b[1]]], [[a[0], b[1]], a]])([el.a, el.b]);
segs.forEach(([a, b]) => { const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = L2 ? clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2, 0, 1) : 0; d = Math.min(d, Math.hypot(a[0] + t * (b[0] - a[0]) - p[0], a[1] + t * (b[1] - a[1]) - p[1])); }); }
if (d < bd) { bd = d; best = i; }
});
return best;
}
function skPush() { SK.undo.push(JSON.stringify(SK.els)); if (SK.undo.length > 80) SK.undo.shift(); }
function skFit() { const cv = $('#skCv'); if (!cv) return; const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || SK.W; cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr * SK.H / SK.W); skDraw(cv); }
function openPlanSketch(done) {
SK.els = []; SK.undo = []; SK.tool = 'wall'; SK.drag = null; SK.done = done;
const tools = [['wall', 'ti-line', 'קיר'], ['room', 'ti-square', 'חדר'], ['door', 'ti-door', 'דלת'], ['label', 'ti-typography', 'שם חדר'], ['erase', 'ti-eraser', 'מחיקה']];
openDlg('html', { wide: true, html: `<h3 id="dlgTitle">שרטוט תוכנית הדירה</h3>
<p class="tv-sub">כל משבצת = חצי מטר. גוררים כדי לצייר קיר או חדר, ולוחצים כדי להוסיף דלת או שם חדר. לא חייב להיות מדויק.</p>
<div class="sk-bar" role="toolbar" aria-label="כלי שרטוט">${tools.map(([k, ic, t]) => `<button type="button" class="pe-t" data-sk-tool="${k}" aria-pressed="${k === SK.tool}"><i class="ti ${ic}"></i><span>${t}</span></button>`).join('')}
<select id="skLabel" aria-label="שם החדר">${SK_LABELS.map(s => `<option>${s}</option>`).join('')}<option value="__c">אחר…</option></select>
<span class="sk-sp"></span><button type="button" class="pe-t" id="skUndo"><i class="ti ti-arrow-back-up"></i><span>ביטול</span></button><button type="button" class="pe-t" id="skClear"><i class="ti ti-trash"></i><span>ניקוי</span></button></div>
<div class="sk-stage"><canvas id="skCv" aria-label="אזור השרטוט. השרטוט דורש עכבר או מגע; אפשר במקום זה להעלות תמונה של התוכנית."></canvas></div>
<div class="tv-actions"><button type="button" class="btn btn-primary btn-lg" id="skSave"><i class="ti ti-check"></i>שמירת התוכנית למודעה</button><button type="button" class="btn btn-line" data-close>ביטול</button></div>`,
after() {
const cv = $('#skCv'); requestAnimationFrame(skFit);
cv.addEventListener('pointerdown', e => {
const p = skPt(e); cv.setPointerCapture(e.pointerId);
if (SK.tool === 'erase') { const i = skNear(p); if (i != null) { skPush(); SK.els.splice(i, 1); skDraw(cv); } return; }
if (SK.tool === 'label') { let s = $('#skLabel').value; if (s === '__c') { s = (prompt('שם החדר:') || '').trim().slice(0, 24); if (!s) return; } skPush(); SK.els.push({ t: 'l', p, s }); skDraw(cv); return; }
if (SK.tool === 'door') { skPush(); SK.els.push({ t: 'd', p }); skDraw(cv); return; }
SK.drag = { el: { t: SK.tool === 'room' ? 'r' : 'w', a: p, b: p } };
});
cv.addEventListener('pointermove', e => { if (!SK.drag) return; const p = skPt(e), el = SK.drag.el; el.b = el.t === 'w' ? skAngle(el.a, p) : p; skDraw(cv); });
const end = () => { if (!SK.drag) return; const el = SK.drag.el; SK.drag = null; if (Math.hypot(el.b[0] - el.a[0], el.b[1] - el.a[1]) >= SK.M / 4 && (el.t === 'w' || (el.a[0] !== el.b[0] && el.a[1] !== el.b[1]))) { skPush(); SK.els.push(el); } skDraw(cv); };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
$('#dlgBody').addEventListener('click', e => {
const tb = e.target.closest('[data-sk-tool]'); if (tb) { SK.tool = tb.dataset.skTool; $$('[data-sk-tool]').forEach(b => b.setAttribute('aria-pressed', String(b === tb))); return; }
if (e.target.closest('#skUndo')) { const s = SK.undo.pop(); if (s) { SK.els = JSON.parse(s); skDraw(cv); } return; }
if (e.target.closest('#skClear')) { if (SK.els.length && confirm('למחוק את כל השרטוט?')) { skPush(); SK.els = []; skDraw(cv); } return; }
if (e.target.closest('#skSave')) {
if (!SK.els.some(el => el.t === 'w' || el.t === 'r')) { toast('עוד אין קירות או חדרים בשרטוט'); return; }
const out = document.createElement('canvas'); out.width = 1600; out.height = 1120; skDraw(out, { print: true });
out.toBlob(b => { if (!b) { toast('השמירה נכשלה'); return; } const cb = SK.done; closeDlg(); if (cb) cb(b); }, 'image/webp', .92);
}
});
$('#skLabel').addEventListener('change', () => { SK.tool = 'label'; $$('[data-sk-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.skTool === 'label'))); });
} });
}
addEventListener('resize', () => { if ($('#skCv')) skFit(); });
const planFieldHTML = () => `<fieldset><legend>תוכנית הדירה (לא חובה)</legend><div id="lstPlan"></div>
<div class="plan-pick"><label class="ed-drop"><input type="file" id="lstPlanFile" accept="image/jpeg,image/png,image/webp"><i class="ti ti-file-upload"></i><b>העלאת תוכנית</b><span>תמונה של תוכנית הדירה (יש PDF? צלמו מסך).</span></label>
<button type="button" class="ed-drop" data-plan-sketch><i class="ti ti-ruler-measure"></i><b>שרטוט תוכנית</b><span>משרטטים כאן קירות וחדרים בכמה דקות.</span></button></div>
<p class="sm">התוכנית מופיעה במודעה רק אם הוספתם אחת.</p></fieldset>`;
async function renderEditorPlan() {
const box = $('#lstPlan'); if (!box) return;
const src = ACC.newPlan ? URL.createObjectURL(ACC.newPlan) : ACC.plan ? await demoPhotoUrl(ACC.plan) : '';
box.innerHTML = src ? `<figure class="lst-plan-ed"><img src="${escH(src)}" alt="תוכנית הדירה"><div><button type="button" class="btn btn-line" data-plan-sketch><i class="ti ti-pencil"></i>שרטוט חדש</button><button type="button" class="btn btn-line" data-rm-plan><i class="ti ti-trash"></i>הסרת התוכנית</button></div></figure>` : '';
$$('.plan-pick').forEach(el => { el.hidden = !!src; });
}
function initPlanField() {
document.addEventListener('click', e => {
if (e.target.closest('[data-plan-sketch]') && $('#lstForm')) { e.preventDefault(); openPlanSketch(b => { ACC.newPlan = b; renderEditorPlan(); toast('התוכנית נוספה. היא תעלה עם המודעה.'); }); return; }
if (e.target.closest('[data-rm-plan]')) { ACC.newPlan = null; ACC.plan = null; renderEditorPlan(); }
});
document.addEventListener('change', async e => {
if (e.target.id !== 'lstPlanFile' || !e.target.files[0]) return;
try { const bm = await toBitmap(e.target.files[0]), b = await encode(bm, 2000); if (bm.close) bm.close(); ACC.newPlan = b; renderEditorPlan(); } catch (ex) { toast('הקובץ לא נקרא'); }
e.target.value = '';
});
}
const listingPlanHTML = l => l.plan ? `<div class="ld-more"><section class="ld-plan"><h4>תוכנית הדירה</h4><a href="${escH(l.plan)}" target="_blank" rel="noopener"><img src="${escH(l.plan)}" alt="תוכנית הדירה, ${escH(l.street)}" loading="lazy"></a><small>תוכנית שהוסיף המפרסם. לחיצה פותחת בגודל מלא.</small></section></div>` : '';
function initShare() {
document.addEventListener('click', e => {
const b = e.target.closest('[data-shr]');
if (b) { e.preventDefault(); e.stopPropagation(); const i = b.dataset.shr.indexOf(':'); openShare(b.dataset.shr.slice(0, i), b.dataset.shr.slice(i + 1)); return; }
const n = e.target.closest('[data-shr-net]'); if (n) { e.preventDefault(); shareNet(n.dataset.shrNet); }
}, true);   // לפני הלחיצה על הכרטיס עצמו
initPlanField(); openSharedFromUrl();
}
const COMMUNITY = {
haredi: { label: 'קהילה חרדית',
cities: ['בני ברק', 'ביתר עילית', 'מודיעין עילית', 'אלעד', 'עמנואל', 'רכסים', 'קריית יערים'],
hoods: { 'בית שמש': ['רמת בית שמש ב', 'רמת בית שמש ג', 'רמת בית שמש ד', 'בית שמש העתיקה - קריה חרדית'],
'ירושלים': ['גאולה', 'מאה שערים', 'רוממה', 'הר נוף', 'רמות', 'רמת שלמה', 'קריית צאנז', 'סנהדריה', 'עזרת תורה'] } },
dati: { label: 'קהילה דתית-לאומית',
cities: ['שילה', 'עלי', 'בית אל', 'עופרה', 'קדומים', 'קריית ארבע', 'הר ברכה', 'אלון שבות', 'נווה צוף'],
hoods: {} },
arab: { label: 'חברה ערבית',
cities: ['נצרת', 'אום אל-פחם', 'רהט', 'סח׳נין', 'טייבה', 'טירה', 'כפר קאסם', 'באקה אל-גרבייה', 'שפרעם', 'טמרה'],
hoods: { 'תל אביב-יפו': ['יפו', 'עג׳מי', 'יפו ד'], 'חיפה': ['ואדי ניסנאס', 'חליסה', 'כבאביר', 'עבאס'],
'לוד': [], 'רמלה': [], 'עכו': [] } }   // רשימה ריקה = עיר מעורבת: כל העיר נכללת
};
const COMMUNITY_CENTERS = {
'בני ברק': [32.0807, 34.8338], 'ביתר עילית': [31.6996, 35.1178], 'מודיעין עילית': [31.9327, 35.042], 'אלעד': [32.0522, 34.951], 'בית שמש': [31.747, 34.9881],
'עמנואל': [32.161, 35.135], 'רכסים': [32.749, 35.099], 'קריית יערים': [31.803, 35.103], 'שילה': [32.053, 35.292], 'עלי': [32.064, 35.27], 'בית אל': [31.944, 35.224],
'עופרה': [31.956, 35.261], 'קדומים': [32.212, 35.159], 'קריית ארבע': [31.529, 35.121], 'הר ברכה': [32.188, 35.269], 'אלון שבות': [31.655, 35.125], 'נווה צוף': [32.009, 35.123],
'נצרת': [32.6996, 35.3035], 'אום אל-פחם': [32.519, 35.153], 'רהט': [31.393, 34.754], 'סח׳נין': [32.864, 35.297], 'טייבה': [32.266, 35.008], 'טירה': [32.234, 34.95],
'כפר קאסם': [32.115, 34.976], 'באקה אל-גרבייה': [32.418, 35.042], 'שפרעם': [32.805, 35.17], 'טמרה': [32.853, 35.198], 'לוד': [31.951, 34.888], 'רמלה': [31.929, 34.873], 'עכו': [32.928, 35.082]
};
Object.keys(COMMUNITY_CENTERS).forEach(c => { if (!CITY_CENTER[c]) CITY_CENTER[c] = COMMUNITY_CENTERS[c]; });
const commNorm = s => String(s || '').replace(/[׳'"״\-–]/g, ' ').replace(/\s+/g, ' ').trim();
function inCommunity(l, k) {
const C = COMMUNITY[k]; if (!C) return true;
const city = commNorm(l.city), hood = commNorm(l.hood);
if (C.cities.some(c => commNorm(c) === city)) return true;
const e = Object.entries(C.hoods).find(([c]) => commNorm(c) === city); if (!e) return false;
return !e[1].length || e[1].some(h => hood && (hood.includes(commNorm(h)) || commNorm(h).includes(hood)));
}
function initCommunity() {
const wrap = $('#roomsWrap'); if (!wrap || $('#commWrap')) return;
wrap.insertAdjacentHTML('afterend', `<div class="full comm-wrap" id="commWrap"><label class="lbl" for="commSel"><span>אזור קהילתי</span></label>
<select id="commSel"><option value="">ללא העדפה</option>${Object.entries(COMMUNITY).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('')}</select>
<small class="comm-note">לפי האופי הידוע של היישוב או השכונה. כל המודעות פתוחות לכל אחד.</small></div>`);
$('#commSel').addEventListener('change', e => { S.comm = e.target.value || null; S.limit = 6; renderAll(true); });
}
if (!HTMLFormElement.prototype.requestSubmit) HTMLFormElement.prototype.requestSubmit = function () {   // ספארי ישן (iOS 15)
const b = document.createElement('button'); b.type = 'submit'; b.hidden = true; this.appendChild(b); b.click(); b.remove();
};
let lastErrToast = 0, lastAct = 0;
addEventListener('click', () => { lastAct = Date.now(); }, true); addEventListener('submit', () => { lastAct = Date.now(); }, true);
addEventListener('unhandledrejection', e => {
console.warn('פעולה נכשלה', e.reason);
if (Date.now() - lastAct > 8000) return;                       // רק כשהגולש עשה משהו עכשיו (לא שגיאות רקע של ספריות)
if (Date.now() - lastErrToast < 4000) return; lastErrToast = Date.now();
toast(navigator.onLine === false ? 'אין חיבור לאינטרנט. נסו שוב כשהחיבור יחזור.' : 'הפעולה לא הצליחה. נסו שוב בעוד רגע.');
$$('button[disabled]').forEach(b => { if (b.querySelector('.tv-spin')) b.disabled = false; });   // כפתור שנתקע על "שולח…"
});
const SMART_FEATS = [   // [שם, איך כותבים בחיפוש, איך זה מופיע במודעה (תגיות + תיאור)]
['מרפסת', /מרפס/, /מרפס/], ['ממ״ד', /ממ"?ד|מרחב מוגן/, /ממ"?ד|ממ״ד|מרחב מוגן/], ['מעלית', /מעלית/, /מעלית/],
['חניה', /חני[יה]|חניות/, /חני[יה]|חניות/], ['חצר / גינה', /חצר|גינה/, /חצר|גינה/], ['משופצת', /משופצ|שיפוץ/, /משופצ|שיפוץ/],
['קרוב לים', /(ליד|קרוב ל|נוף ל|מול ה)ה?ים/, /לים|הים/], ['נוף', /נוף/, /נוף/], ['מרוהטת', /מרוהט|ריהוט/, /מרוהט|ריהוט/],
['מיזוג', /מזגן|מיזוג/, /מזגן|מיזוג/], ['בניין חדש', /בני?ין חדש|חדשה מקבלן|מקבלן/, /בני?ין חדש|מקבלן/], ['כניסה מיידית', /כניסה מי?ידית|מי?ידי/, /מי?ידית/]
];
const SMART_ALIAS = [[/ת"א|תא(?=\s)|ת״א/g, 'תל אביב'], [/ר"ג/g, 'רמת גן'], [/פ"ת/g, 'פתח תקווה'], [/פתח תקוה/g, 'פתח תקווה'], [/ב"ש/g, 'באר שבע'], [/ראשל"צ|ראשון(?! לציון)/g, 'ראשון לציון'], [/י-ם|ירושליים/g, 'ירושלים']];
const SMART_NUMW = { 'אחד': 1, 'אחת': 1, 'שניים': 2, 'שתיים': 2, 'שני': 2, 'שתי': 2, 'שלוש': 3, 'שלושה': 3, 'ארבע': 4, 'ארבעה': 4, 'חמש': 5, 'חמישה': 5, 'שש': 6, 'שישה': 6 };
const SMART_STOP = new Set(('נדלן נדל"ן דירה דירת דירות בית בתים נכס נכסים יחידה עם של על את אני מחפש מחפשת מחפשים רוצה רוצים צריך צריכה מעוניין מעוניינת ' +
'באזור אזור ליד קרוב בסביבת בסביבה או גם רק לפחות מעל עד בין מתחת פחות יותר ומעלה כולל בערך כ חדר חדרים חד ש"ח שח שקל שקלים מיליון מליון אלף ' +
'מטר מטרים מ"ר מר קומה לי לנו למשפחה זוג טובה טוב יפה יפה גדולה גדול קטנה קטן חדשה חדש שקטה שקט מרווחת מרווח למכירה להשכרה מכירה השכרה שכירות ' +
'לקנות לשכור קנייה בעיר עיר שכונה שכונת ברחוב רחוב והכי הכי מאוד ממש בבקשה תקציב מקסימום מינימום').split(' '));
const smartNorm = s => String(s || '').replace(/[״“”]/g, '"').replace(/[׳‘’]/g, "'").replace(/(\d),(\d{3})/g, '$1$2').replace(/(\d),(\d{3})/g, '$1$2').replace(/\s+/g, ' ').trim();
const smartFind = (hay, t) => { const w = x => x.length > 2 ? hay.includes(x) : (' ' + hay + ' ').includes(' ' + x + ' ');
if (w(t)) return t; if (t.length >= 3 && /^[ובלמהש]/.test(t) && w(t.slice(1))) return t.slice(1); if (t.length >= 4 && /^[ובלמהש]{2}/.test(t) && w(t.slice(2))) return t.slice(2); return ''; };
const smartTokIn = (hay, t) => !!smartFind(hay, t);
const smartHay = l => (l.street + ' ' + l.hood + ' ' + l.city + ' ' + (l.kind || '')).replace(/-/g, ' ');
const SMART_KINDS = [
['מגרש מסחרי', /מגרש\s+מסחרי/, 'c'], ['קרקע חקלאית', /קרקע\s+חקלאית/, 'c'], ['בניין משרדים', /בני?ין\s+משרדים/, 'c'], ['אולם תצוגה', /אולם\s+תצוגה/, 'c'],
['חלל עבודה משותף', /חלל\s+עבודה|קו-?וורקינג|co-?working/, 'c'], ['מבנה תעשייה', /מבנה\s+תעשי|מפעל|תעשייה/, 'c'], ['לוגיסטיקה', /לוגיסטי|מרלו"ג/, 'c'],
['מלון / אירוח', /מלון|צימר|אכסני/, 'c'], ['קליניקה', /קליניק/, 'c'], ['חניון', /חניון/, 'c'],
['זכיינות', /זכיינ|פרנצ'?ייז/, 'b'], ['יופי וטיפוח', /מספר[הת]|קוסמטיק|מכון יופי|ציפורניים/, 'b'], ['כושר וספורט', /מכון כושר|חדר כושר|סטודיו (?:ל)?(?:כושר|פילאטיס|יוגה)/, 'b'],
['מזון ומשקאות', /מאפי|פיצרי|גלידרי|קיוסק|מכולת/, 'b'], ['אונליין / אינטרנט', /אונליין|אתר אינטרנט|חנות אינטרנטית/, 'b'], ['חינוך וחוגים', /גן ילדים|חוגים|מעון/, 'b'],
['מסעדה / בית קפה', /מסעד|בית קפה|בר(?=\s)/, 'b'], ['חנות / קמעונאות', /חנות/, 'b'],
['מסעדה / בית קפה', /מסעד|בית קפה/, 'c'], ['משרד', /משרד/, 'c'], ['חנות', /חנות|חנויות/, 'c'], ['מחסן', /מחסן/, 'c'],
['דירת גן', /דיר(?:ת|ות)\s+גן/, 'h'], ['גג / פנטהאוז', /פנטהאוז|פנטהאוס|דירת\s+גג|דירות\s+גג/, 'h'], ['טריפלקס', /טריפלקס/, 'h'], ['דופלקס', /דופלקס/, 'h'],
['סטודיו / לופט', /סטודיו|לופט/, 'h'], ['יחידת דיור', /יחידת\s+דיור|יח"ד/, 'h'], ['דו משפחתי', /דו[ -]?משפחת/, 'h'],
['בית פרטי / קוטג׳', /קוטג'?|בית\s+פרטי|בתים\s+פרטיים|וילה|וילות/, 'h'], ['משק / נחלה', /נחלה|משק(?:\s+חקלאי)?(?=\s)/, 'h'], ['מגרש', /מגרש|קרקע/, 'h'],
['דיור מוגן', /דיור\s+מוגן/, 'h'], ['בניין מגורים', /בני?ין\s+(?:מגורים|שלם)/, 'h']
];
let SMART_CACHE = { k: null, v: null };
function smartParse(raw) {
raw = I18N.toHe(raw);   // חבילה 11: "Haifa 3 rooms" → "חיפה 3 חדרים"
const key = raw + '|' + LISTINGS.length + '|' + S.mode + '|' + S.sub;
if (SMART_CACHE.k === key) return SMART_CACHE.v;
let t = ' ' + smartNorm(raw) + ' ';
SMART_ALIAS.forEach(([re, to]) => { t = t.replace(re, to); });
Object.entries(SMART_NUMW).forEach(([w, n]) => { t = t.replace(new RegExp(`(^|\\s)${w}(?=\\s)`, 'g'), `$1${n}`); });
t = t.replace(/(\d+)\s*וחצי/g, (m, n) => (+n + 0.5) + '');
const p = { mode: null, sub: null, kind: null, rooms: null, price: null, size: null, feats: [], place: [], said: [] };
const cut = m => { t = t.replace(m, ' '); };
const isHome = /דיר|בית|פנטהאוז|דופלקס|גן(?=\s)/.test(t);
if (/להשכרה|שכירות|לשכור|השכרה/.test(t)) p.mode = 'rent';
if (/למכירה|לקנות|קנייה|מכירה/.test(t)) p.mode = 'buy';
if (!isHome && /מסחרי|משרד|חנות|מחסן(?=\s)|מבנה תעשי/.test(t)) { p.sub = p.mode === 'buy' ? 'sale' : p.mode === 'rent' ? 'rent' : S.sub; p.mode = 'commercial'; }   // לא נכתב מכירה/השכרה: מה שנבחר בחלונית
if (/עסק(?:ים)?\s+למכירה|זכיינות|מכירת עסק/.test(t)) { p.mode = 'business'; p.sub = null; }
{ const bizCtx = p.mode === 'business' || (!p.mode && S.mode === 'business');   // סוג נכס
const k = SMART_KINDS.find(([, re, g]) => (g !== 'b' || bizCtx) && (g !== 'c' || !bizCtx) && re.test(t));
if (k) { p.kind = k[0]; t = t.replace(k[1], ' ');
if (k[2] === 'h' && nonRes(p.mode || S.mode)) p.mode = 'buy';
if (k[2] === 'c' && p.mode !== 'commercial') { p.sub = p.mode === 'buy' ? 'sale' : p.mode === 'rent' ? 'rent' : S.sub; p.mode = 'commercial'; } } }
if (!p.mode && isHome && nonRes(S.mode)) p.mode = 'buy';   // "דירה" אחרי חיפוש מסחרי — חוזרים למגורים
let m = t.match(/(\d+(?:\.5)?)\s*(?:-|עד|או)\s*(\d+(?:\.5)?)\s*(?:חד'|חד(?=\s)|חדרים)/);
if (m) { p.rooms = [+m[1], +m[2]]; cut(m[0]); }
else if ((m = t.match(/(\d+(?:\.5)?)\s*(?:חד'|חד(?=\s)|חדרים|חדר(?=\s))/))) { p.rooms = [+m[1], +m[1]]; cut(m[0]); }
else if ((m = t.match(/דירת\s+(\d(?:\.5)?)(?!\d)/))) { p.rooms = [+m[1], +m[1]]; cut(m[0]); }
if (p.rooms && !p.mode && nonRes(S.mode)) p.mode = 'buy';   // מספר חדרים = מגורים
const sz = '(\\d{2,4})\\s*(?:מ"ר|מ\'ר|מטר(?:ים)?|מר(?=\\s))';
if ((m = t.match(new RegExp('בין\\s*(\\d{2,4})\\s*(?:ל-?|עד)\\s*' + sz)))) { p.size = [+m[1], +m[2]]; cut(m[0]); }
else if ((m = t.match(new RegExp('(?:עד|מתחת ל-?)\\s*' + sz)))) { p.size = [0, +m[1]]; cut(m[0]); }
else if ((m = t.match(new RegExp('(מעל|לפחות|מ-)?\\s*' + sz)))) { p.size = [m[1] ? +m[2] : Math.round(+m[2] * 0.9), 0]; cut(m[0]); }   // "100 מ״ר" = בערך (מ-90); "מעל 100" = מ-100
const mode = p.mode || S.mode, money = (n, u) => { n = +n; if (/מיליון|מליון|^מ'$|^m$/i.test(u || '')) return n * 1e6; if (/אלף|^k$/i.test(u || '')) return n * 1e3;
if (n < 30 && (mode === 'buy' || (mode === 'commercial' && p.sub === 'sale'))) return n * 1e6;   // "עד 2.5" בקנייה = מיליון
return n >= 1000 ? n : null; };
const num = '(\\d+(?:\\.\\d+)?)\\s*(מיליון|מליון|מ\'|m|אלף|k)?\\s*(?:ש"ח|שח|₪|שקל(?:ים)?)?';
if ((m = t.match(new RegExp('בין\\s*' + num + '\\s*(?:ל-?|עד)\\s*' + num, 'i')))) {
const lo = money(m[1], m[2] || m[4]), hi = money(m[3], m[4]); if (lo != null && hi != null) { p.price = [lo, hi]; cut(m[0]); } }
if (!p.price && (m = t.match(new RegExp('(?:עד|מתחת ל-?|לא יותר מ-?|תקציב(?: של)?|מקסימום)\\s*' + num, 'i')))) { const v = money(m[1], m[2]); if (v != null) { p.price = [0, v]; cut(m[0]); } }
if (!p.price && (m = t.match(new RegExp('(?:מעל|לפחות|החל מ-?)\\s*' + num, 'i')))) { const v = money(m[1], m[2]); if (v != null) { p.price = [v, 0]; cut(m[0]); } }
if (!p.price && (m = t.match(/(\d+(?:\.\d+)?)\s*(מיליון|מליון|אלף)/))) { const v = money(m[1], m[2]); if (v != null) { p.price = [0, v]; cut(m[0]); } }
SMART_FEATS.forEach(f => { const mm = t.match(f[1]); if (mm) { p.feats.push(f); cut(mm[0]); } });
const vocab = LISTINGS.map(smartHay).concat(Object.keys(typeof CITY_CENTER !== 'undefined' ? CITY_CENTER : {})).join(' | ').replace(/-/g, ' ');
t.replace(/[^֐-׿a-zA-Z0-9"' ]/g, ' ').split(' ').filter(Boolean).forEach(w => {
if (w.length < 2 || SMART_STOP.has(w) || SMART_STOP.has(w.replace(/^[ובלמהש]/, '')) || /^\d+$/.test(w)) return;
const f = smartFind(vocab, w); if (f) p.place.push(f); else p.said.push(w);
});
SMART_CACHE = { k: key, v: p };
return p;
}
const setRooms = l => { S.rooms = new Set(l); $$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', S.rooms.has(c.dataset.r))); };
function smartVals(p) {
const R = RANGES[rkey()], cl = (v, k) => Math.max(R[k][0], Math.min(R[k][1], v)), rng = k => p[k] && [cl(p[k][0], k), p[k][1] ? cl(p[k][1], k) : R[k][1]];
const rooms = new Set(), b = r => r <= 2 ? '1' : r >= 5 ? '5' : String(Math.floor(r));
if (p.rooms && !nonRes(S.mode)) for (let r = p.rooms[0]; r <= p.rooms[1]; r += 0.5) rooms.add(b(r));
return { kind: p.kind && kindsFor(S.mode).includes(p.kind) ? p.kind : '', rooms: rooms.size ? [...rooms] : null, price: rng('price'), size: rng('size') };
}
function smartApply(p, raw) {
const same = !!raw && raw === S.q;   // אותו טקסט שוב (שינו משהו בחלונית ולחצו "חיפוש"): מה שהגולש שינה אחרי הטקסט הוא המילה האחרונה
const change = !same && !!p.mode && (p.mode !== S.mode || (p.mode === 'commercial' && p.sub && p.sub !== S.sub)), homes = !nonRes(S.mode) && !nonRes(p.mode || S.mode);
const own = k => S.src[k] === 'own' && (!change || (homes && k !== 'price')), was = RANGES[rkey()], keep = { rooms: own('rooms') && [...S.rooms], price: own('price') && S.price, size: own('size') && S.size };
if (change) {
if (p.mode === 'commercial' && p.sub) { S.sub = p.sub; $$('#subWrap [data-s]').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === p.sub)); }
setMode(p.mode);
} else syncRanges();
S.src = {}; setRooms(keep.rooms || []); if (keep.rooms) S.src.rooms = 'own';
[['price', rPrice], ['size', rSize]].forEach(([k, r]) => { const v = keep[k], to = RANGES[rkey()][k]; if (!v) return; S.src[k] = 'own'; r.val(v[0] <= was[k][0] ? to[0] : v[0], v[1] >= was[k][1] ? to[1] : v[1]); });
const v = smartVals(p);
if (!same) { S.kind = v.kind; if (typeof fillKindSel === 'function') fillKindSel(); }   // סוג נכס מהחיפוש (או ניקוי)
if (v.rooms && !(same && keep.rooms)) { S.src.rooms = 'text'; setRooms(v.rooms); }
[['price', rPrice], ['size', rSize]].forEach(([k, r]) => { if (v[k] && !(same && keep[k])) { S.src[k] = 'text'; r.val(...v[k]); } });
$$('#q, #q2').forEach(i => { i.value = raw; });
}
const rngTxt = (k, a, b) => {   // טווח במילים. 0 = בלי גבול בצד הזה
if (k === 'size') return b ? (a ? `${a}–${b} מ״ר` : `עד ${b} מ״ר`) : `החל מ-${a} מ״ר`;
const u = S.mode === 'buy' || rkey() === 'c_sale' ? 'm' : 'mo', f = v => outFmt(v, 1e15, u); return b ? (a ? `${f(a)}–${f(b)}` : `עד ${f(b)}`) : `החל מ-${f(a)}`;
};
const openRng = (k, v) => { const r = RANGES[rkey()][k]; return [v[0] > r[0] ? v[0] : 0, v[1] < r[1] ? v[1] : 0]; };
function smartChipsHTML(p) {   // תמיד לפי הסינון שפעיל עכשיו, גם כשהגיעו לרשימה מקישור ולא מחיפוש
const out = [];
if (p.mode && p.mode === S.mode) out.push(p.mode === 'commercial' ? (S.sub === 'sale' ? 'מסחרי למכירה' : 'מסחרי להשכרה') : { buy: 'למכירה', rent: 'להשכרה', business: 'עסקים למכירה' }[p.mode]);
if (S.kind) out.push(S.kind);
if (p.place.length) out.push(p.place.join(' '));
const txt = k => S.src[k] === 'text' && p[k], rng = k => openRng(k, S[k]);
const price = txt('price') || (narrowed('price') ? rng('price') : null), size = txt('size') || (narrowed('size') ? rng('size') : null), rooms = S.rooms.size && !nonRes(S.mode), rt = rooms && txt('rooms');
if (rt) out.push(rt[0] === rt[1] ? `${rt[0]} חדרים` : `${rt[0]}–${rt[1]} חדרים`);
else if (rooms) out.push($$('#rooms .chip[aria-pressed=true]').map(c => c.textContent.trim()).join(', ') + ' חדרים');
if (price) out.push(rngTxt('price', ...price));
if (size) out.push(rngTxt('size', ...size));
p.feats.forEach(x => out.push(x[0]));
if (!out.length) return '';
const own = (rooms && !rt) || (price && !txt('price')) || (size && !txt('size')) || (S.kind && S.kind !== p.kind);   // יש סינון שלא נכתב בטקסט
return `<span class="sc-lbl"><i class="ti ti-filter"></i>${own ? 'סינון:' : 'הבנו מהחיפוש:'}</span>${out.map(x => `<span class="sc-chip">${escH(x)}</span>`).join('')}<button type="button" class="sc-clear" data-smart-clear><i class="ti ti-x"></i>ניקוי</button>`;
}
function renderSmartChips() {
const host = $('#smartChips'); if (!host) return;
const h = smartChipsHTML(smartParse(S.q)); if (host._h !== h) { host._h = h; host.innerHTML = h; }   // נקרא מכל renderAll (app2)
}
function initSmartSearch() {
const f = $('#listSearch'); if (!f) return;
f.addEventListener('submit', e => { e.preventDefault(); runSearch($('#q2').value); });
document.addEventListener('click', e => {
if (!e.target.closest('[data-smart-clear]')) return;
S.q = ''; S.kind = ''; S.src = {}; $$('#q, #q2').forEach(i => { i.value = ''; }); setRooms([]);
fillKindSel(); syncRanges(); renderAll();
});
$('#q').addEventListener('input', e => { $('#q2').value = e.target.value; });
}
const ADV_FEATS = ['מעלית', 'ממ״ד', 'חניה', 'מרפסת', 'חצר / גינה', 'משופצת', 'מיזוג', 'מרוהטת', 'בניין חדש', 'כניסה מיידית', 'נוף', 'קרוב לים'];
const HADV = { floorMin: '', floorMax: '', feats: new Set(), ppsqm: 0, days: 0, real: false };
const CADV = { yMin: 0, yMax: 0, kmMax: 0, handMax: 0, priceMin: 0, fuel: new Set(), gear: '', days: 0 };
const advFeatRe = name => (SMART_FEATS.find(f => f[0] === name) || [null, null, new RegExp(name)])[2];
function advHomeOk(l) {
const H = HADV;
if (H.floorMin !== '' && (l.floor == null || l.floor < +H.floorMin)) return false;
if (H.floorMax !== '' && (l.floor == null || l.floor > +H.floorMax)) return false;
if (H.feats.size) { const txt = (l.tags || []).join(' ') + ' ' + (l.description || ''); for (const f of H.feats) if (!advFeatRe(f).test(txt)) return false; }
if (H.ppsqm && (!l.sqm || l.price / l.sqm > H.ppsqm)) return false;
if (H.days && (l.days == null || l.days > H.days)) return false;
if (H.real && !(l.user && l.photos && l.photos.length)) return false;
return true;
}
function advCarOk(c) {
const A = CADV;
if (A.yMin && c.year < A.yMin) return false; if (A.yMax && c.year > A.yMax) return false;
if (A.kmMax && c.km > A.kmMax) return false; if (A.handMax && c.hand > A.handMax) return false;
if (A.priceMin && c.price < A.priceMin) return false;
if (A.fuel.size && !A.fuel.has(c.fuel)) return false; if (A.gear && c.gear !== A.gear) return false;
if (A.days && (c.days == null || c.days > A.days)) return false;
return true;
}
const advHomeCount = () => (HADV.floorMin !== '' || HADV.floorMax !== '' ? 1 : 0) + HADV.feats.size + (HADV.ppsqm ? 1 : 0) + (HADV.days ? 1 : 0) + (HADV.real ? 1 : 0);
const advCarCount = () => (CADV.yMin || CADV.yMax ? 1 : 0) + (CADV.kmMax ? 1 : 0) + (CADV.handMax ? 1 : 0) + (CADV.priceMin ? 1 : 0) + CADV.fuel.size + (CADV.gear ? 1 : 0) + (CADV.days ? 1 : 0);
const advOpt = (vals, cur, any = 'הכול') => `<option value="">${any}</option>` + vals.map(([v, t]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${t}</option>`).join('');
const advChip = (name, val, on) => `<label class="adv-chk"><input type="checkbox" name="${name}" value="${escH(val)}"${on ? ' checked' : ''}><span>${escH(val)}</span></label>`;
const ADV_DAYS = [[3, 'ב-3 ימים האחרונים'], [7, 'בשבוע האחרון'], [30, 'בחודש האחרון']];
function homeAdvHTML() {
const fl = [[0, 'קרקע'], ...[1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map(n => [n, String(n)])];
const buy = S.mode === 'buy' || rkey() === 'c_sale';
const pp = buy ? [[20000, '₪20,000'], [30000, '₪30,000'], [40000, '₪40,000'], [50000, '₪50,000'], [70000, '₪70,000']] : [[60, '₪60'], [80, '₪80'], [100, '₪100'], [130, '₪130']];
return `<div class="adv-grid">
<div class="adv-f"><span>קומה</span><div class="adv-pair"><select name="floorMin" aria-label="מקומה">${advOpt(fl, HADV.floorMin, 'מ-')}</select><select name="floorMax" aria-label="עד קומה">${advOpt(fl, HADV.floorMax, 'עד')}</select></div></div>
<label class="adv-f"><span>מחיר למ״ר עד</span><select name="ppsqm">${advOpt(pp, HADV.ppsqm || '', 'ללא הגבלה')}</select></label>
<label class="adv-f"><span>עלה לאתר</span><select name="days">${advOpt(ADV_DAYS, HADV.days || '', 'מתי שהוא')}</select></label>
<label class="adv-chk adv-solo"><input type="checkbox" name="real"${HADV.real ? ' checked' : ''}><span>רק מודעות עם תמונות של המפרסם</span></label>
</div>
<div class="adv-f"><span>מאפיינים <small>(כולם יחד)</small></span><div class="adv-chips">${ADV_FEATS.map(f => advChip('feat', f, HADV.feats.has(f))).join('')}</div></div>`;
}
function carAdvHTML() {
const y = new Date().getFullYear(), years = Array.from({ length: 16 }, (_, i) => [y - i, String(y - i)]);
const fuels = typeof CAR_FUELS !== 'undefined' ? CAR_FUELS : ['בנזין', 'היברידי', 'חשמלי', 'דיזל'], gears = typeof CAR_GEARS !== 'undefined' ? CAR_GEARS : ['אוטומט', 'ידני'];
return `<div class="adv-grid">
<div class="adv-f"><span>שנת ייצור</span><div class="adv-pair"><select name="yMin" aria-label="משנה">${advOpt(years, CADV.yMin || '', 'מ-')}</select><select name="yMax" aria-label="עד שנה">${advOpt(years, CADV.yMax || '', 'עד')}</select></div></div>
<label class="adv-f"><span>קילומטראז׳ עד</span><select name="kmMax">${advOpt([[20000, '20,000'], [50000, '50,000'], [80000, '80,000'], [100000, '100,000'], [150000, '150,000']], CADV.kmMax || '', 'ללא הגבלה')}</select></label>
<label class="adv-f"><span>יד</span><select name="handMax">${advOpt([[1, 'יד ראשונה'], [2, 'עד יד שנייה'], [3, 'עד יד שלישית']], CADV.handMax || '', 'הכול')}</select></label>
<label class="adv-f"><span>מחיר מ-</span><select name="priceMin">${advOpt([[30000, '₪30,000'], [60000, '₪60,000'], [100000, '₪100,000'], [150000, '₪150,000']], CADV.priceMin || '', 'ללא')}</select></label>
<label class="adv-f"><span>תיבת הילוכים</span><select name="gear">${advOpt(gears.map(g => [g, g]), CADV.gear)}</select></label>
<label class="adv-f"><span>עלה לאתר</span><select name="days">${advOpt(ADV_DAYS, CADV.days || '', 'מתי שהוא')}</select></label>
</div>
<div class="adv-f"><span>מנוע</span><div class="adv-chips">${fuels.map(f => advChip('fuel', f, CADV.fuel.has(f))).join('')}</div></div>`;
}
function advPanelHTML(kind) {
return `<form class="adv-panel" data-adv-form="${kind}" novalidate>${kind === 'home' ? homeAdvHTML() : carAdvHTML()}
<div class="adv-acts"><button type="button" class="btn btn-line" data-adv-clear="${kind}"><i class="ti ti-x"></i>ניקוי הסינון המתקדם</button><button type="button" class="btn btn-primary" data-adv-close="${kind}">הצגת התוצאות</button></div></form>`;
}
function syncAdvBtn(kind) {
const b = $(`[data-adv-btn="${kind}"]`); if (!b) return;
const n = kind === 'home' ? advHomeCount() : advCarCount();
$('.adv-n', b).textContent = n ? n : ''; $('.adv-n', b).hidden = !n; b.classList.toggle('on', !!n);
}
function readAdv(kind, f) {
if (kind === 'home') {
HADV.floorMin = f.floorMin.value; HADV.floorMax = f.floorMax.value; HADV.ppsqm = +f.ppsqm.value || 0; HADV.days = +f.days.value || 0; HADV.real = f.real.checked;
HADV.feats = new Set($$('input[name=feat]:checked', f).map(i => i.value)); S.limit = 6; renderAll();
} else {
CADV.yMin = +f.yMin.value || 0; CADV.yMax = +f.yMax.value || 0; CADV.kmMax = +f.kmMax.value || 0; CADV.handMax = +f.handMax.value || 0; CADV.priceMin = +f.priceMin.value || 0;
CADV.gear = f.gear.value; CADV.days = +f.days.value || 0; CADV.fuel = new Set($$('input[name=fuel]:checked', f).map(i => i.value)); renderCars();
}
syncAdvBtn(kind);
}
function toggleAdv(kind, open) {
const host = $(`#advHost-${kind}`), b = $(`[data-adv-btn="${kind}"]`); if (!host || !b) return;
open = open == null ? host.hidden : open;
if (open) host.innerHTML = advPanelHTML(kind);   // נבנה מחדש בכל פתיחה (טווחי מחיר למ״ר לפי סוג הנכס)
host.hidden = !open; b.setAttribute('aria-expanded', String(open));
}
function initAdvFilters() {
const btn = kind => `<button type="button" class="tool-chip adv-btn" data-adv-btn="${kind}" aria-expanded="false" aria-controls="advHost-${kind}"><i class="ti ti-adjustments-alt"></i>סינון מתקדם<b class="adv-n" hidden></b></button>`;
const tools = $('#listTools .tools-r'); if (tools) { tools.insertAdjacentHTML('afterbegin', btn('home')); $('#listTools').insertAdjacentHTML('afterend', '<div id="advHost-home" class="adv-host" hidden></div>'); }
const bar = $('#cars .car-bar'); if (bar) { $('#carSort', bar)?.closest('label').insertAdjacentHTML('afterend', btn('car')); bar.insertAdjacentHTML('afterend', '<div id="advHost-car" class="adv-host" hidden></div>'); }
document.addEventListener('click', e => {
const t = e.target, ob = t.closest('[data-adv-btn]'); if (ob) { toggleAdv(ob.dataset.advBtn); return; }
const cl = t.closest('[data-adv-clear]'); if (cl) {
const k = cl.dataset.advClear;
if (k === 'home') Object.assign(HADV, { floorMin: '', floorMax: '', feats: new Set(), ppsqm: 0, days: 0, real: false }); else Object.assign(CADV, { yMin: 0, yMax: 0, kmMax: 0, handMax: 0, priceMin: 0, fuel: new Set(), gear: '', days: 0 });
k === 'home' ? renderAll() : renderCars(); syncAdvBtn(k); toggleAdv(k, true); return;
}
const cz = t.closest('[data-adv-close]'); if (cz) { toggleAdv(cz.dataset.advClose, false); const g = cz.dataset.advClose === 'home' ? $('#grid') : $('#carGrid'); g?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
});
document.addEventListener('change', e => { const f = e.target.closest('[data-adv-form]'); if (f) readAdv(f.dataset.advForm, f); });
}
const LOC = { lat: null, lng: null, set: false, map: null, mk: null, tok: 0, deb: 0, lastQ: '' };
const LOC_ROUND = .003;   // ~300 מ׳
const locRound = v => Math.round(v / LOC_ROUND) * LOC_ROUND;
function locFieldHTML(l) {
const exact = l ? l.loc_exact !== false && l.lat != null : true;
return `<div class="loc-pick">
<div class="loc-bar"><button type="button" class="btn btn-line" data-loc-find><i class="ti ti-map-search"></i>מציאת הכתובת במפה</button><span class="sm loc-msg" aria-live="polite">${l && l.lat != null ? 'המיקום שמור. אפשר לגרור את הסיכה לתיקון.' : 'אחרי שממלאים עיר ורחוב — לוחצים כאן, או מקישים על המפה.'}</span></div>
<div id="locMap" class="loc-map" aria-label="מיקום הנכס: אפשר להקיש על המפה או לגרור את הסיכה"></div>
<div class="seg loc-seg"><label class="chk"><input type="radio" name="loc_exact" value="1"${exact ? ' checked' : ''}><span>להציג מיקום מדויק</span></label><label class="chk"><input type="radio" name="loc_exact" value="0"${exact ? '' : ' checked'}><span>רק אזור משוער (כ-300 מ׳)</span></label></div>
</div>`;
}
function locSetPin(lat, lng, msg) {
LOC.lat = lat; LOC.lng = lng; LOC.set = true;
if (LOC.mk) LOC.mk.setLatLng([lat, lng]);
if (msg) { const m = $('.loc-msg'); if (m) m.textContent = msg; }
}
const locCoords = (lat, lng) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
async function reverseGeocode(lat, lng) {   // נקודה → רחוב ומספר (OpenStreetMap; רק אחרי גרירה/הקשה של המשתמש)
try {
const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=he&lat=${lat}&lon=${lng}`, { signal: ctl.signal });
clearTimeout(t); if (!r.ok) return null;
const a = ((await r.json()) || {}).address || {}; const road = a.road || a.pedestrian || a.footway;
return road ? (road + (a.house_number ? ' ' + a.house_number : '')) : null;
} catch (e) { return null; }
}
function initLocPicker(f, l) {
const el = $('#locMap', f); if (!el) return;
if (LOC.map) { LOC.map.remove(); LOC.map = null; }
const has = l && l.lat != null, city = () => f.citySel.value === '__other' ? f.cityOther.value.trim() : f.citySel.value;
const c = has ? [l.lat, l.lng] : (CITY_CENTER[city()] || [32.0853, 34.7818]);
LOC.lat = has ? l.lat : null; LOC.lng = has ? l.lng : null; LOC.set = !!has;
if (!window.L) { el.innerHTML = '<div class="map-fallback">המפה לא נטענה. המיקום יחושב מהכתובת.</div>'; }
else {
const m = LOC.map = L.map(el, { center: c, zoom: has ? 16 : 13, scrollWheelZoom: false });
addBaseMap(m);
LOC.mk = L.marker(c, { draggable: true, keyboard: true, title: 'מיקום הנכס', icon: L.divIcon({ className: '', html: '<div class="loc-pin"><i class="ti ti-map-pin-filled"></i></div>', iconSize: [34, 34], iconAnchor: [17, 32] }) }).addTo(m);
LOC.mk.on('dragend', () => { const p = LOC.mk.getLatLng(); pinMoved(p.lat, p.lng); });
m.on('click', e => pinMoved(e.latlng.lat, e.latlng.lng));
setTimeout(() => m.invalidateSize(), 120);
}
const msg = $('.loc-msg', f);
async function pinMoved(lat, lng) {
const tok = ++LOC.tok; locSetPin(lat, lng, `המיקום עודכן (${locCoords(lat, lng)}). מחפשים את הכתובת…`);
const st = await reverseGeocode(lat, lng); if (tok !== LOC.tok) return;
if (st) { f.street.value = st; LOC.lastQ = [st, city()].join(', '); }
msg.textContent = st ? `המיקום עודכן: ${st} (${locCoords(lat, lng)}).` : `המיקום עודכן (${locCoords(lat, lng)}). הכתובת לא זוהתה — אפשר לכתוב אותה ידנית.`;
}
async function findAddress(manual) {
const st = f.street.value.trim(), c = city();
if (!st) { if (manual) { msg.textContent = 'קודם כותבים רחוב ומספר.'; f.street.focus(); } else if (c && CITY_CENTER[c] && !LOC.set && LOC.map) { LOC.map.setView(CITY_CENTER[c], 13); LOC.mk.setLatLng(CITY_CENTER[c]); } return; }
const q = [st, c].filter(Boolean).join(', '); if (!manual && q === LOC.lastQ) return;
LOC.lastQ = q; const tok = ++LOC.tok; msg.textContent = 'מחפשים את הכתובת במפה…';
const p = await geocodeAddress(q); if (tok !== LOC.tok) return;
if (!p) { msg.textContent = 'לא מצאנו את הכתובת. אפשר להקיש על המפה במקום הנכון או לגרור את הסיכה.'; if (!LOC.set && c && CITY_CENTER[c] && LOC.map) { LOC.map.setView(CITY_CENTER[c], 13); LOC.mk.setLatLng(CITY_CENTER[c]); } return; }
locSetPin(p[0], p[1], `נמצא (${locCoords(p[0], p[1])}). אם הסיכה לא בדיוק במקום — גררו אותה.`);
if (LOC.map) LOC.map.setView(p, 17, { animate: !reduce });
}
LOC.lastQ = has ? [f.street.value.trim(), city()].join(', ') : '';
f.citySel.addEventListener('change', () => findAddress(false));
if (f.cityOther) f.cityOther.addEventListener('change', () => findAddress(false));
f.street.addEventListener('input', () => { clearTimeout(LOC.deb); if (/\d/.test(f.street.value)) LOC.deb = setTimeout(() => findAddress(false), 1200); });
f.street.addEventListener('change', () => { clearTimeout(LOC.deb); findAddress(false); });
$('[data-loc-find]', f).addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; await findAddress(true); b.disabled = false; });
}
async function geocodeAddress(q) {   // כתובת → [lat, lng] (OpenStreetMap; רק בלחיצה של המשתמש, בקשה אחת)
try {
const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=il&accept-language=he&q=' + encodeURIComponent(q), { signal: ctl.signal });
clearTimeout(t); if (!r.ok) return null;
const d = await r.json(); return d && d[0] ? [+d[0].lat, +d[0].lon] : null;
} catch (e) { return null; }
}
async function locRow(f) {
if (!LOC.set) {   // לא סימנו — מנסים פעם אחת מהכתובת, ואם לא — בלי מיקום (יוצג משוער לפי העיר)
const city = f.citySel.value === '__other' ? f.cityOther.value.trim() : f.citySel.value;
const p = f.street.value.trim() ? await geocodeAddress(f.street.value.trim() + ', ' + city) : null;
if (p) { LOC.lat = p[0]; LOC.lng = p[1]; LOC.set = true; }
}
if (!LOC.set || !(LOC.lat > 29 && LOC.lat < 34 && LOC.lng > 34 && LOC.lng < 36.5)) return { lat: null, lng: null, loc_exact: false };
const exact = f.loc_exact && f.loc_exact.value === '1';
return exact ? { lat: +LOC.lat.toFixed(6), lng: +LOC.lng.toFixed(6), loc_exact: true } : { lat: +locRound(LOC.lat).toFixed(4), lng: +locRound(LOC.lng).toFixed(4), loc_exact: false };
}
const NEAR_CATS = [
{ k: 'school', t: 'בתי ספר', i: 'ti-school', test: g => g.amenity === 'school' },
{ k: 'kg', t: 'גני ילדים', i: 'ti-horse-toy', test: g => g.amenity === 'kindergarten' },
{ k: 'train', t: 'רכבת / רכבת קלה', i: 'ti-train', test: g => /^(station|halt|tram_stop)$/.test(g.railway || '') || g.public_transport === 'station' },
{ k: 'bus', t: 'תחנות אוטובוס', i: 'ti-bus', test: g => g.highway === 'bus_stop' },
{ k: 'park', t: 'פארקים וגינות', i: 'ti-trees', test: g => g.leisure === 'park' || g.leisure === 'playground' },
{ k: 'food', t: 'סופרמרקטים', i: 'ti-shopping-cart', test: g => g.shop === 'supermarket' },
{ k: 'health', t: 'קופות חולים ובתי מרקחת', i: 'ti-first-aid-kit', test: g => /^(clinic|doctors|hospital|pharmacy)$/.test(g.amenity || '') || g.healthcare === 'clinic' }
];
const NEAR_TTL = 7 * 864e5;
const OVERPASS = [['https://overpass-api.de/api/interpreter', 12000], ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 20000], ['https://overpass.private.coffee/api/interpreter', 15000]];   // שרתי Overpass ציבוריים וחינמיים
function walkMin(m) { return Math.max(1, Math.round(m * 1.25 / 80)); }   // מרחק אווירי × 1.25 ≈ מסלול, 80 מ׳ לדקה
function distM(a, b, c, d) { const R = 6371e3, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; }
async function fetchNearby(lat, lng) {
const key = 'nadlanplus_near_' + (LANG === 'he' ? '' : LANG + '_') + lat.toFixed(3) + ',' + lng.toFixed(3);
try { const c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < NEAR_TTL) return c.d; } catch (e) {}
const a = (r) => `(around:${r},${lat},${lng})`;
const q = `[out:json][timeout:20];(nwr${a(1200)}[amenity~"^(school|kindergarten|clinic|doctors|hospital|pharmacy)$"];nwr${a(1500)}[railway~"^(station|halt|tram_stop)$"];node${a(500)}[highway=bus_stop];nwr${a(1000)}[leisure~"^(park|playground)$"];nwr${a(1200)}[shop=supermarket];);out center tags;`;
let els = null;
for (const [url, ms] of OVERPASS) {   // השרת הראשי עמוס לפעמים — עוברים לשרת גיבוי
try {
const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
const j = r.ok ? await r.json() : null; clearTimeout(t);
if (j && j.elements) { els = j.elements; break; }
} catch (e) {}
}
if (!els) throw new Error('overpass unavailable');
const d = NEAR_CATS.map(c => {
const items = els.filter(e => c.test(e.tags || {})).map(e => { const p = e.center || e; const tg = e.tags || {}; return { n: tg['name:' + LANG] || (LANG === 'ar' ? tg.name || tg['name:he'] : tg['name:he'] || tg.name) || '', m: distM(lat, lng, p.lat, p.lon) }; }).sort((x, y) => x.m - y.m);
return { k: c.k, n: items.length, near: items[0] ? { n: items[0].n, m: Math.round(items[0].m) } : null };
});
try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
return d;
}
let NEAR_LAST = null;
document.addEventListener('click', e => { if (e.target.closest('[data-near-retry]') && NEAR_LAST) loadNearby(NEAR_LAST); });
async function loadNearby(l) {
const box = $('#nearby'); if (!box || l.lat == null) return;
box.innerHTML = '<h4><i class="ti ti-map-2"></i>מה יש בסביבה</h4><p class="sm near-wait"><span class="tv-spin sm"></span>בודקים מה יש בסביבה…</p>';
let d; try { d = await fetchNearby(l.lat, l.lng); } catch (e) { if ($('#nearby') === box) box.innerHTML = '<h4><i class="ti ti-map-2"></i>מה יש בסביבה</h4><p class="sm">השירות החינמי לא ענה כרגע. <button type="button" class="lnk" data-near-retry>לנסות שוב</button></p>'; NEAR_LAST = l; return; }
if ($('#nearby') !== box) return;   // החלון נסגר בינתיים
const rows = d.filter(x => x.n).map(x => { const c = NEAR_CATS.find(c => c.k === x.k); return `<li><i class="ti ${c.i}" aria-hidden="true"></i><span><b>${c.t}</b> <small>${x.n} בסביבה</small>${x.near ? `<small class="near-1">הקרוב: ${x.near.n ? escH(x.near.n) + ' · ' : ''}${walkMin(x.near.m)} דק׳ הליכה</small>` : ''}</span></li>`; }).join('');
box.innerHTML = `<h4><i class="ti ti-map-2"></i>מה יש בסביבה</h4>${rows ? `<ul class="near-list">${rows}</ul>` : '<p class="sm">לא נמצאו מקומות במאגר באזור הזה.</p>'}
<p class="sm near-src">${l.approx ? 'לפי מיקום משוער של הנכס. ' : ''}זמני הליכה משוערים. מקור: © תורמי OpenStreetMap — ייתכנו חוסרים.</p>`;
}
document.addEventListener('change', e => { if (e.target.id === 'mapFollow') { MAP.follow = e.target.checked; renderMapList(); } });
document.addEventListener('click', e => { if (e.target.closest('[data-map-all]')) { fitMap(); renderMapList(); } });
const M3 = { on: false, gl: null, el: null, mk: [] };
function m3Pins() {
if (!M3.gl) return;
M3.mk.forEach(m => m.remove()); M3.mk = [];
filtered().forEach(l => {
const w = document.createElement('div'); w.className = 'm3-pin'; w.innerHTML = pinHTML(l);
w.addEventListener('click', e => { e.stopPropagation(); openListing(l.id); });
w.addEventListener('mouseenter', () => highlight(l.id, true)); w.addEventListener('mouseleave', () => highlight(l.id, false));
M3.mk.push(new maplibregl.Marker({ element: w, anchor: 'top-left' }).setLngLat([l.lng, l.lat]).addTo(M3.gl));
});
}
function m3Bounds() { const b = M3.gl.getBounds(); return L.latLngBounds([b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]); }
async function toggle3D() {
const btn = $('#map3dBtn'), lm = MAP.map; if (!lm) return;
if (M3.on) {   // יציאה: המפה הרגילה חוזרת לאותו מקום
const c = M3.gl.getCenter(); M3.on = MAP.m3 = false;
M3.mk.forEach(m => m.remove()); M3.mk = []; M3.gl.remove(); M3.gl = null; M3.el.remove(); M3.el = null;
$('#map').style.visibility = ''; $('#drawBtn').hidden = false; $('.map-note') && ($('.map-note').hidden = false);
btn.setAttribute('aria-pressed', 'false'); $('span', btn).textContent = 'תלת־ממד';
lm.invalidateSize(); MAP.auto = 0; lm.setView([c.lat, c.lng], Math.min(18, Math.round(M3.z + 1)), { animate: false }); renderPins();
return;
}
try { await loadVectorLibs(); } catch (e) { toast('תצוגת תלת־ממד לא נתמכת בדפדפן הזה'); return; }
if (S.area || MAP.rect) { resetAreaUI(); S.area = null; }
const box = $('#map').parentElement, el = M3.el = document.createElement('div'); el.id = 'map3d'; el.setAttribute('aria-label', 'מפת נכסים בתלת־ממד');
box.append(el); M3.on = MAP.m3 = true;
let c = lm.getCenter(); const z = Math.max(15.2, lm.getZoom() - 1);
if (lm.getZoom() < 15) {   // מרחוק אין בניינים בתלת־ממד — מתקרבים לנכס הקרוב למרכז מה שרואים
const vis = filtered().filter(l => lm.getBounds().contains([l.lat, l.lng])), pool = vis.length ? vis : filtered();
const near = pool.sort((a, b) => c.distanceTo([a.lat, a.lng]) - c.distanceTo([b.lat, b.lng]))[0];
if (near) c = L.latLng(near.lat, near.lng);
}
const gl = M3.gl = new maplibregl.Map({ container: el, style: VMAP.style, center: [c.lng, c.lat], zoom: z, pitch: reduce ? 55 : 0, bearing: 0, maxPitch: 70, scrollZoom: false, attributionControl: { compact: true } });
gl.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
gl.once('styledata', () => tuneStyle(gl));
gl.on('load', () => { if (!reduce) gl.easeTo({ pitch: 58, bearing: -18, zoom: Math.max(z, 15.6), duration: 1400 }); });
gl.on('click', () => gl.scrollZoom.enable()); el.addEventListener('mouseleave', () => gl.scrollZoom.disable());
gl.on('moveend', () => { M3.z = gl.getZoom(); MAP.view = m3Bounds(); if (MAP.follow) renderMapList(); });
M3.z = z; $('#map').style.visibility = 'hidden'; $('#drawBtn').hidden = true; $('.map-note') && ($('.map-note').hidden = true);   // הקרדיט מגיע מהמפה עצמה
btn.setAttribute('aria-pressed', 'true'); $('span', btn).textContent = 'מפה רגילה';
m3Pins(); toast(matchMedia('(pointer:coarse)').matches ? 'שתי אצבעות: סיבוב והטיה' : 'גרירה עם הכפתור הימני (או Ctrl): סיבוב והטיה');
}
document.addEventListener('click', e => { if (e.target.closest('#map3dBtn')) toggle3D(); });
(function m3Init() { const b = $('#map3dBtn'); if (b && window.L && hasWebGL()) b.hidden = false; })();
const REPORT_REASONS = { spam: 'ספאם / פרסומת', scam: 'חשד להונאה או בקשת כסף', harass: 'הטרדה או שפה פוגענית', fake: 'מודעה מזויפת', other: 'אחר' };
Object.assign(Live, {
async blockState(cid) { const { data, error } = await this.sb.rpc('chat_block_state', { cid: +cid }); if (error) throw error; return data; },
async setBlock(cid, on) { const { error } = await this.sb.rpc('chat_set_block', { cid: +cid, on_off: !!on }); if (error) throw error; },
async reportChat(cid, reason, note) { const { error } = await this.sb.rpc('report_conversation', { cid: +cid, p_reason: reason, p_note: note || '' }); if (error) throw error; },
async chatReports() { const { data, error } = await this.sb.from('chat_reports').select('*').order('created_at', { ascending: false }).limit(200); if (error) throw error; return data; },
async setReportStatus(id, status) { const { error } = await this.sb.from('chat_reports').update({ status }).eq('id', id); if (error) throw error; }
});
Object.assign(Demo, {   // הדגמה: הכול בדפדפן
_other(d, cid) { const me = this.user(), c = (d.convs || []).find(x => x.id === +cid); if (!c || ![c.buyer_id, c.seller_id].includes(me.id)) throw new Error('no access'); return [me.id, c.buyer_id === me.id ? c.seller_id : c.buyer_id]; },
async blockState(cid) { const d = this.db(), [me, o] = this._other(d, cid), b = d.blocks || []; return b.some(x => x[0] === me && x[1] === o) ? 'me' : b.some(x => x[0] === o && x[1] === me) ? 'them' : null; },
async setBlock(cid, on) { const d = this.db(), [me, o] = this._other(d, cid); d.blocks = (d.blocks || []).filter(x => !(x[0] === me && x[1] === o)); if (on) d.blocks.push([me, o]); this.save(d); },
async reportChat(cid, reason, note) { const d = this.db(), [me, o] = this._other(d, cid); d.reports = d.reports || [];
const snapshot = (d.msgs || []).filter(m => m.conversation_id === +cid).slice(-30).map(m => ({ from: m.sender_id === me ? 'reporter' : 'reported', body: m.body, at: m.created_at }));
d.reports.unshift({ id: d.seq++, conversation_id: +cid, reporter_id: me, reported_id: o, reason, note: (note || '').slice(0, 500), snapshot, status: 'open', created_at: new Date().toISOString() }); this.save(d); },
async chatReports() { return this.db().reports || []; },
async setReportStatus(id, status) { const d = this.db(), r = (d.reports || []).find(x => x.id === +id); if (r) { r.status = status; this.save(d); } }
});
const _demoSend = Demo.sendMessage;
Demo.sendMessage = async function (cid, body) { if (await this.blockState(cid)) throw new Error('blocked'); return _demoSend.call(this, cid, body); };
async function chatTools(cid) {   // נקרא מ-openChat / renderChat
const host = $('#chatTools'), f = $('#chatForm'); if (!host || !Backend.blockState) return;
let st = null; try { st = await Backend.blockState(cid); } catch (e) { return; }
host.innerHTML = `<button type="button" class="tl" data-chat-block="${st === 'me' ? 0 : 1}"><i class="ti ${st === 'me' ? 'ti-lock-open' : 'ti-ban'}"></i>${st === 'me' ? 'ביטול חסימה' : 'חסימה'}</button><button type="button" class="tl" data-chat-report><i class="ti ti-flag"></i>דיווח</button>`;
let note = $('#chatBlockNote');
if (st) { if (!note) { note = document.createElement('p'); note.id = 'chatBlockNote'; note.className = 'chat-block-note'; f.before(note); }
note.innerHTML = `<i class="ti ti-ban"></i>${st === 'me' ? 'חסמת את המשתמש הזה. הוא לא יכול לשלוח לך הודעות.' : 'אי אפשר לשלוח הודעות בשיחה הזו.'}`; }
else if (note) note.remove();
f.hidden = !!st;
}
function reportFormHTML() {
return `<form class="chat-report" id="chatReport"><b>דיווח למנהל האתר</b>
<label><span>מה קרה?</span><select name="reason" required>${Object.entries(REPORT_REASONS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
<label><span>פרטים (לא חובה)</span><textarea name="note" rows="2" maxlength="500"></textarea></label>
<p class="sm">עם הדיווח יישלחו למנהל עד 30 ההודעות האחרונות בשיחה, כדי שיוכל לבדוק. אם יש סכנה מיידית — פנו למשטרה (100).</p>
<div class="tv-actions"><button class="btn btn-primary" type="submit"><i class="ti ti-flag"></i>שליחת הדיווח</button><button class="btn btn-line" type="button" data-report-cancel>ביטול</button></div></form>`;
}
document.addEventListener('click', async e => {
const t = e.target;
const bl = t.closest('[data-chat-block]');
if (bl && MSG.cid) { const on = bl.dataset.chatBlock === '1';
if (on && !confirm('לחסום את המשתמש? הוא לא יוכל לשלוח לך הודעות או לפתוח איתך שיחה חדשה. אפשר לבטל בכל רגע.')) return;
try { await Backend.setBlock(MSG.cid, on); toast(on ? 'המשתמש נחסם' : 'החסימה בוטלה'); chatTools(MSG.cid); } catch (ex) { toast('הפעולה נכשלה. נסו שוב.'); } return; }
if (t.closest('[data-chat-report]') && MSG.cid) { if ($('#chatReport')) return; $('#chatForm').insertAdjacentHTML('beforebegin', reportFormHTML()); $('#chatReport select').focus(); return; }
if (t.closest('[data-report-cancel]')) { $('#chatReport')?.remove(); return; }
const rd = t.closest('[data-rep-status]'); if (rd) { try { await Backend.setReportStatus(rd.dataset.repId, rd.dataset.repStatus); renderAdmin(); } catch (ex) { toast('העדכון נכשל'); } return; }
});
document.addEventListener('submit', async e => {
if (e.target.id !== 'chatReport') return; e.preventDefault();
const f = e.target, b = $('button[type=submit]', f); b.disabled = true;
try { await Backend.reportChat(MSG.cid, f.reason.value, f.note.value.trim()); f.outerHTML = '<p class="chat-block-note ok"><i class="ti ti-check"></i>הדיווח נשלח. תודה! נבדוק אותו בהקדם. אפשר גם לחסום את המשתמש.</p>'; }
catch (ex) { b.disabled = false; toast(/too many/.test(ex.message) ? 'שלחת הרבה דיווחים היום. נסו שוב מחר.' : 'הדיווח לא נשלח. נסו שוב.'); }
});
ADM_TABS.push(['reports', 'דיווחים', 'ti-flag']);
ADM_RENDER.reports = async () => {
const list = await Backend.chatReports(), open = list.filter(r => r.status === 'open');
const item = r => `<article class="adm-item rep-item${r.status === 'open' ? '' : ' done'}"><div class="adm-main">
<b><i class="ti ti-flag"></i> ${escH(REPORT_REASONS[r.reason] || r.reason)} <small>· ${fmtDate(r.created_at)}${r.status === 'open' ? '' : ' · טופל'}</small></b>
${r.note ? `<p translate="no" dir="auto">${escH(r.note)}</p>` : ''}
<details><summary>ההודעות שצורפו (${r.snapshot.length})</summary><div class="rep-snap">${r.snapshot.map(m => `<p class="${m.from}"><b>${m.from === 'reporter' ? 'המדווח' : 'המדוּוח'}:</b> <span translate="no" dir="auto">${escH(m.body)}</span></p>`).join('') || '<p class="tv-hint">אין הודעות</p>'}</div></details>
<small class="tv-hint">מזהה המשתמש המדוּוח: ${escH(String(r.reported_id || '—'))}</small></div>
<div class="adm-acts"><button class="btn ${r.status === 'open' ? 'btn-primary' : 'btn-line'}" data-rep-status="${r.status === 'open' ? 'handled' : 'open'}" data-rep-id="${r.id}">${r.status === 'open' ? '<i class="ti ti-check"></i>טופל' : 'פתיחה מחדש'}</button></div></article>`;
return `<h2 class="acc-h2"><i class="ti ti-flag"></i> דיווחים על שיחות <small>${open.length} פתוחים</small></h2>
<p class="tv-hint">משתמשים מדווחים מתוך הצ׳אט. עם כל דיווח מצורפות עד 30 ההודעות האחרונות. אם צריך — מורידים את המודעות של המשתמש בלשונית "כל המודעות".</p>
${list.length ? list.map(item).join('') : '<p class="tv-hint">אין דיווחים.</p>'}`;
};
const DEALS = { data: null };
const dNorm = s => String(s || '').replace(/["'״׳\-–()]/g, ' ').replace(/\s+/g, ' ').trim();
function dealsFor(l) {
const D = DEALS.data; if (!D || !l || l.mode !== 'buy' || !l.price || !l.rooms || l.rooms < 2.5) return null;
if (typeof kindOf === 'function' && !['דירה', 'דירת גן', 'גג / פנטהאוז', 'דופלקס', 'טריפלקס'].includes(kindOf(l))) return null;
const c = D.cities[l.city]; if (!c) return null;
const rk = l.rooms >= 5 ? '5' : l.rooms >= 3.75 ? '4' : '3', rl = rk === '5' ? '5 חדרים ומעלה' : rk + ' חדרים';
let where = l.city, avg = c.r[rk];
if (l.hood) { const h = dNorm(l.hood), k = Object.keys(c.hoods).find(n => { const m = dNorm(n); return m === h || m.includes(h) || h.includes(m); });
if (k && c.hoods[k][rk]) { avg = c.hoods[k][rk]; where = 'שכונת ' + k; } }
if (!avg) return null;
const diff = l.price / avg - 1, lvl = diff <= -0.07 ? 'low' : diff >= 0.07 ? 'high' : 'mid';
return { avg, diff, lvl, where, rl };
}
const PC_TXT = { low: ['מתחת לממוצע באזור', 'ti-trending-down'], mid: ['בטווח הממוצע באזור', 'ti-equal'], high: ['מעל הממוצע באזור', 'ti-trending-up'] };
function priceChipHTML(l) {
const r = dealsFor(l); if (!r) return '';
return `<span class="pc-chip ${r.lvl}" title="לעומת ממוצע העסקאות בשנה האחרונה (${r.rl}, ${escH(r.where)})"><i class="ti ${PC_TXT[r.lvl][1]}"></i>${PC_TXT[r.lvl][0]}</span>`;
}
function priceCheckHTML(l) {
const r = dealsFor(l); if (!r) return '';
const pc = Math.round(Math.abs(r.diff) * 100), v = DEALS.data.version ? ' (נכון ל-' + escH(DEALS.data.version.replace(/-/g, '.')) + ')' : '';
const say = r.lvl === 'mid' ? 'קרוב לממוצע' : `${pctTxt(pc)} ${r.diff < 0 ? 'מתחת' : 'מעל'} לממוצע`;
return `<div class="pc-box ${r.lvl}"><b><i class="ti ti-scale"></i> בדיקת מחיר: ${say}</b>
<p class="sm">ממוצע מחירי העסקאות בשנה האחרונה ב${escH(r.where)}, ${r.rl}: <b class="num">${short(r.avg)}</b>. מחיר המודעה: <b class="num">${short(l.price)}</b>.</p>
<p class="sm pc-src">מקור: <a href="https://www.nadlan.gov.il/" target="_blank" rel="noopener">מאגר מידע נדל״ן של רשות המסים</a>${v}. זו השוואה לממוצע ולא הערכת שמאי — גודל, קומה, מצב ונוף משנים את המחיר.</p></div>`;
}
(async () => {
try { const r = await fetch('data/deals.json', { cache: 'no-cache' }); if (!r.ok) return; DEALS.data = await r.json(); } catch (e) { return; }
if (typeof renderGrid === 'function') renderGrid();
})();
const VAT = 0.18;
const PTAX = {
single: [[1978745, 0], [2347040, 0.035], [6055070, 0.05], [20183565, 0.08], [Infinity, 0.10]],
investor: [[6055070, 0.08], [Infinity, 0.10]]
};
function purchaseTax(price, who) {
const br = PTAX[who === 'investor' ? 'investor' : 'single']; let tax = 0, prev = 0;
for (const [top, rate] of br) { if (price <= prev) break; tax += (Math.min(price, top) - prev) * rate; prev = top; }
return Math.round(tax);
}
const TC = { who: 'single', broker: false };
function trueCostHTML(l) {
if (!l || l.unit === 'month' || !l.price || !['buy', 'commercial'].includes(l.mode) || (l.mode === 'commercial' && l.sub === 'rent')) return '';
const com = l.mode === 'commercial';
return `<details class="tc-box" data-tc-price="${l.price}" data-tc-com="${com ? 1 : 0}"><summary><i class="ti ti-receipt-2"></i> עלות אמיתית עד המפתח <b class="num tc-total-s"></b></summary>
${com ? '' : `<div class="seg tc-who" role="group" aria-label="מי קונה">${[['single', 'דירה יחידה'], ['upgrade', 'משפר דיור'], ['investor', 'דירה להשקעה']].map(([k, t]) => `<button type="button" class="chip" data-tc-who="${k}" aria-pressed="${TC.who === k}">${t}</button>`).join('')}</div>`}
<div class="tc-rows">
<label><span>עורך דין (% + מע״מ)</span><input type="number" step="0.1" min="0" max="3" value="0.5" data-tc="law" inputmode="decimal"></label>
<label><span>תיווך (% + מע״מ)</span><input type="number" step="0.5" min="0" max="3" value="${TC.broker ? 2 : 0}" data-tc="broker" inputmode="decimal"></label>
<label><span>שמאות ופתיחת תיק משכנתא (₪)</span><input type="number" step="500" min="0" value="5000" data-tc="fees" inputmode="numeric"></label>
<label><span>הובלה, שיפוץ קטן וריהוט (₪)</span><input type="number" step="1000" min="0" value="0" data-tc="extra" inputmode="numeric"></label>
</div>
<dl class="tc-out"></dl>
<p class="sm tc-note">${com ? 'מס רכישה על נכס מסחרי: 6%.' : 'מס רכישה לפי מדרגות רשות המסים (בתוקף עד 15.1.2028). משפר דיור משלם כמו דירה יחידה אם מוכר את הדירה הקודמת בזמן (בדרך כלל עד 24 חודשים).'} הערכה בלבד — חישוב מדויק: <a href="https://www.gov.il/he/service/real_eatate_taxsimulator" target="_blank" rel="noopener">סימולטור רשות המסים</a>. לא ייעוץ מס.</p>
</details>`;
}
function tcCalc(box) {
const price = +box.dataset.tcPrice, com = box.dataset.tcCom === '1', v = k => Math.max(0, +($(`[data-tc="${k}"]`, box).value || 0));
const tax = com ? Math.round(price * 0.06) : purchaseTax(price, TC.who);
const law = Math.round(price * v('law') / 100 * (1 + VAT)), broker = Math.round(price * v('broker') / 100 * (1 + VAT));
const fees = Math.round(v('fees')), extra = Math.round(v('extra')), total = price + tax + law + broker + fees + extra;
const row = (t, n) => `<div><dt>${t}</dt><dd class="num">${fmtPrice(n)}</dd></div>`;
$('.tc-out', box).innerHTML = row('מחיר הנכס', price) + row('מס רכישה', tax) + row('עורך דין', law) + (broker ? row('תיווך', broker) : '') + row('שמאות ומשכנתא', fees) + (extra ? row('הוצאות נוספות', extra) : '')
+ `<div class="tc-total"><dt>סה״כ תקציב נדרש בפועל</dt><dd class="num">${fmtPrice(total)}</dd></div>`;
$('.tc-total-s', box).textContent = fmtPrice(total);
}
function carCostHTML(c) {
if (!c || !c.price) return '';
const ev = /חשמל/.test(c.fuel || '');
return `<details class="tc-box car-tc"><summary><i class="ti ti-gas-station"></i> עלות אחזקה שנתית משוערת <b class="num tc-total-s"></b></summary>
<div class="tc-rows">
<label><span>נסועה בשנה (ק״מ)</span><input type="number" step="1000" min="0" value="15000" data-cc="km" inputmode="numeric"></label>
<label><span>${ev ? 'צריכה (קוט״ש ל-100 ק״מ)' : 'צריכה (ק״מ לליטר)'}</span><input type="number" step="0.5" min="1" value="${ev ? 16 : 14}" data-cc="use" inputmode="decimal"></label>
<label><span>${ev ? 'מחיר לקוט״ש (₪)' : 'מחיר לליטר (₪)'}</span><input type="number" step="0.1" min="0" value="" placeholder="לפי המחיר בתחנה" data-cc="unit" inputmode="decimal"></label>
<label><span>אגרת רישוי שנתית (₪)</span><input type="number" step="50" min="0" value="" placeholder="לפי שובר הרישוי" data-cc="lic" inputmode="numeric"></label>
<label><span>ביטוח חובה + מקיף (₪)</span><input type="number" step="100" min="0" value="" placeholder="לפי הצעת ביטוח" data-cc="ins" inputmode="numeric"></label>
<label><span>טיפולים ותיקונים (₪)</span><input type="number" step="100" min="0" value="" placeholder="לפי היצרן" data-cc="svc" inputmode="numeric"></label>
</div><dl class="tc-out"></dl>
<p class="sm tc-note" data-ev="${ev ? 1 : 0}">ממלאים את מה שידוע; שדה ריק לא נכנס לחישוב. אגרת הרישוי לפי קבוצת המחיר של הרכב — <a href="https://www.gov.il/he/pages/drivers-car-license-fee-boards" target="_blank" rel="noopener">באתר משרד התחבורה</a>. מימון: כפתור "חישוב מימון לרכב הזה".</p></details>`;
}
function ccCalc(box) {
const v = k => +($(`[data-cc="${k}"]`, box).value || 0), ev = $('.tc-note', box).dataset.ev === '1';
const fuel = v('unit') ? Math.round(ev ? v('km') / 100 * v('use') * v('unit') : v('km') / Math.max(v('use'), 1) * v('unit')) : 0;
const parts = [['דלק / חשמל', fuel], ['אגרת רישוי', v('lic')], ['ביטוח', v('ins')], ['טיפולים', v('svc')]].filter(p => p[1] > 0);
const total = parts.reduce((s, p) => s + p[1], 0);
$('.tc-out', box).innerHTML = parts.map(([t, n]) => `<div><dt>${t}</dt><dd class="num">${fmtPrice(Math.round(n))}</dd></div>`).join('')
+ (total ? `<div class="tc-total"><dt>סה״כ בשנה (בערך ${fmtPrice(Math.round(total / 12))} לחודש)</dt><dd class="num">${fmtPrice(Math.round(total))}</dd></div>` : '<p class="sm">ממלאים מחיר לליטר (או לקוט״ש) ושאר הסכומים כדי לראות סה״כ.</p>');
$('.tc-total-s', box).textContent = total ? fmtPrice(Math.round(total)) : '';
}
document.addEventListener('input', e => { const b = e.target.closest('.tc-box'); if (!b || b.classList.contains('inv-box')) return; b.classList.contains('car-tc') ? ccCalc(b) : tcCalc(b); });
document.addEventListener('click', e => {
const w = e.target.closest('[data-tc-who]'); if (!w) return;
TC.who = w.dataset.tcWho; const b = w.closest('.tc-box');
$$('[data-tc-who]', b).forEach(x => x.setAttribute('aria-pressed', String(x === w))); tcCalc(b);
});
document.addEventListener('toggle', e => { const b = e.target; if (b.classList && b.classList.contains('tc-box') && !b.classList.contains('inv-box') && b.open) b.classList.contains('car-tc') ? ccCalc(b) : tcCalc(b); }, true);
const UR_RES = 'f65a0daf-f737-49c5-9424-d378d52104f5';
const INV = { base: null };
const INV_KINDS = ['דירה', 'דירת גן', 'גג / פנטהאוז', 'דופלקס', 'טריפלקס', 'סטודיו / לופט', 'יחידת דיור'];
function invRent(l) {
const D = typeof DEALS !== 'undefined' && DEALS.data; if (!D || !l || l.mode !== 'buy' || !l.price || !l.rooms) return null;
if (typeof kindOf === 'function' && !INV_KINDS.includes(kindOf(l))) return null;
const c = D.cities[l.city]; if (!c || !c.rent) return null;
const rk = l.rooms >= 5 ? '5' : l.rooms >= 3.75 ? '4' : l.rooms >= 2.5 ? '3' : 'all';
let rent = c.rent[rk] || c.rent.all, where = l.city;
if (!rent) return null;
if (l.hood && c.rentHoods && c.rent.all) {
const h = dNorm(l.hood), k = Object.keys(c.rentHoods).find(n => { const m = dNorm(n); return m === h || m.includes(h) || h.includes(m); });
if (k) { rent = Math.round(rent * c.rentHoods[k] / c.rent.all / 50) * 50; where = 'שכונת ' + k; }
}
const lo = rent * 0.9, hi = rent * 1.1;
return { rent, where, rk, yLo: lo * 12 / l.price * 100, yHi: hi * 12 / l.price * 100 };
}
function investCardHTML(l) {
const r = invRent(l); if (!r) return '';
const d = typeof dealsFor === 'function' ? dealsFor(l) : null, rl = r.rk === 'all' ? 'כל הדירות' : r.rk === '5' ? '5 חדרים ומעלה' : r.rk + ' חדרים';
const v = DEALS.data.version ? ' (נכון ל-' + escH(DEALS.data.version.replace(/-/g, '.')) + ')' : '';
return `<details class="tc-box inv-box" data-inv-price="${l.price}" data-inv-rent="${r.rent}" data-inv-city="${escH(l.city)}" data-inv-street="${escH(l.street || '')}">
<summary><i class="ti ti-chart-line"></i> כרטיס השקעה <b class="num">${pctTxt(r.yLo.toFixed(1))}–${pctTxt(r.yHi.toFixed(1))}</b></summary>
<dl class="tc-out">
<div><dt>שכר דירה ממוצע (${escH(r.where)}, ${rl})</dt><dd class="num">${fmtPrice(r.rent)} לחודש</dd></div>
<div><dt>תשואה ברוטו משוערת (±10% בשכירות)</dt><dd class="num">${pctTxt(r.yLo.toFixed(1))}–${pctTxt(r.yHi.toFixed(1))}</dd></div>
${d ? `<div><dt>פער מחיר מול עסקאות (${escH(d.where)})</dt><dd class="num">${pctTxt(Math.round(d.diff * 100), true)}</dd></div>` : ''}
</dl>
<div class="inv-ur"><button type="button" class="btn ghost sm" data-inv-ur><i class="ti ti-building-community"></i> בדיקת התחדשות עירונית באזור</button><div class="inv-ur-out" aria-live="polite"></div></div>
<h4 class="inv-h">מה אם? עליית ערך בעוד <input type="number" min="1" max="30" value="10" data-inv="yrs" class="inv-yrs" inputmode="numeric" aria-label="מספר שנים"> שנים</h4>
<div class="tc-rows">
<label><span>פסימי (% בשנה)</span><input type="number" step="0.5" data-inv="g0" inputmode="decimal"></label>
<label><span>בסיס (% בשנה)</span><input type="number" step="0.5" data-inv="g1" inputmode="decimal"></label>
<label><span>אופטימי (% בשנה)</span><input type="number" step="0.5" data-inv="g2" inputmode="decimal"></label>
</div>
<div class="inv-sc"></div>
<p class="sm tc-note">שכר דירה ממוצע: מאגר מידע נדל״ן של רשות המסים${v}. ברירת המחדל של תרחיש הבסיס — הקצב השנתי הממוצע ב-5 השנים האחרונות במדד מחירי הדירות של הלמ״ס; הפסימי והאופטימי — הנחות שלכם. ברוטו: בלי מס, ארנונה, תחזוקה ותקופות בלי שוכר. לא ייעוץ השקעות.</p>
</details>`;
}
async function invBase() {
if (INV.base !== null) return INV.base;
try {
const m = await (await fetch('data/market.json')).json(), s = (m.series || []).find(x => x.code === '40010') || m.series[0], p = s.points;
const last = p[p.length - 1], old = p[p.length - 61];
INV.base = old ? Math.round(((last.v / old.v) ** (1 / 5) - 1) * 1000) / 10 : 3;
} catch (e) { INV.base = 3; }
return INV.base;
}
function invCalc(b) {
const price = +b.dataset.invPrice, rent = +b.dataset.invRent, q = k => $(`[data-inv="${k}"]`, b), n = Math.min(30, Math.max(1, +q('yrs').value || 10));
const rows = [['פסימי', +q('g0').value || 0], ['בסיס', +q('g1').value || 0], ['אופטימי', +q('g2').value || 0]].map(([t, g]) => {
const val = price * (1 + g / 100) ** n, rents = rent * 12 * n, gain = val - price + rents;
return `<div class="inv-row"><b>${t}</b><span>שווי <span class="num">${fmtPrice(Math.round(val / 1000) * 1000)}</span></span><span>שכירות מצטברת <span class="num">${fmtPrice(Math.round(rents / 1000) * 1000)}</span></span><span>רווח ברוטו <span class="num">${Math.round(gain / price * 100)}%</span></span></div>`;
});
$('.inv-sc', b).innerHTML = rows.join('');
}
async function invOpen(b) {
if (!b.dataset.ready) {
const base = await invBase(); b.dataset.ready = 1;
$('[data-inv="g1"]', b).value = base; $('[data-inv="g0"]', b).value = Math.round((base - 3) * 2) / 2; $('[data-inv="g2"]', b).value = Math.round((base + 2) * 2) / 2;
}
invCalc(b);
}
async function invUrban(b) {
const out = $('.inv-ur-out', b), city = b.dataset.invCity, first = dNorm(city).split(' ')[0];
out.innerHTML = '<p class="sm">בודקים במאגר הממשלתי…</p>';
try {
const u = `https://data.gov.il/api/3/action/datastore_search?resource_id=${UR_RES}&limit=500&q=${encodeURIComponent(first)}`;
const recs = ((await (await fetch(u)).json()).result || {}).records || [];
const mine = recs.filter(x => dNorm(x.Yeshuv).replace(/ /g, '').includes(dNorm(city).replace(/ /g, '').slice(0, 6)) || dNorm(x.Yeshuv).split(' ')[0] === first);
const st = dNorm(b.dataset.invStreet).replace(/^רחוב |^רח /, '').replace(/\s*\d+.*$/, '');
const hit = st.length > 2 ? mine.filter(x => dNorm(x.ShemMitcham).includes(st)) : [];
out.innerHTML = !mine.length ? '<p class="sm">לא נמצאו מתחמי התחדשות עירונית מוכרזים בעיר הזו במאגר.</p>'
: `<p class="sm">${hit.length ? `<b>ייתכן שהנכס בתוך מתחם מוכרז</b> — שם המתחם כולל את שם הרחוב. כדאי לבדוק את הגבולות במפה:` : `בעיר יש <b>${mine.length}</b> מתחמי התחדשות עירונית מוכרזים. לא מצאנו מתחם על שם הרחוב הזה.`}</p>`
+ (hit.length ? '<ul class="inv-ur-list">' + hit.slice(0, 5).map(x => `<li>${escH(x.ShemMitcham)} — ${escH(x.Maslul || '')}${x.Status ? ', ' + escH(x.Status) : ''}${x.KishurLaMapa ? ` · <a href="${escH(x.KishurLaMapa)}" target="_blank" rel="noopener">במפה</a>` : ''}</li>`).join('') + '</ul>' : '')
+ '<p class="sm tc-note">מקור: הרשות הממשלתית להתחדשות עירונית (data.gov.il). הכרזה על מתחם אינה מבטיחה שיהיה פרויקט, ואינה אומרת מתי.</p>';
} catch (e) { out.innerHTML = '<p class="sm">המאגר הממשלתי לא ענה כרגע. אפשר לנסות שוב.</p>'; }
}
document.addEventListener('input', e => { const b = e.target.closest('.inv-box'); if (b && e.target.dataset.inv) invCalc(b); });
document.addEventListener('click', e => { const t = e.target.closest('[data-inv-ur]'); if (t) invUrban(t.closest('.inv-box')); });
document.addEventListener('toggle', e => { const b = e.target; if (b.classList && b.classList.contains('inv-box') && b.open) invOpen(b); }, true);
const DF_POS = [['חניה', /חני[יה]ה|חנייה/], ['מרפסת', /מרפס[ות]/], ['מעלית', /מעלית/], ['ממ״ד', /ממ["״']?ד/], ['משופצת', /משופ[צץ]|שופ[צץ]|חדש מקבלן|חדשה מקבלן/], ['מחסן', /מחסן/], ['נוף', /נוף/], ['גינה / חצר', /גינה|חצר/], ['מיזוג', /מיזוג|מזגנים/]];
const DF_NEG = [['דרוש שיפוץ', /דרוש[הה]? שיפוץ|דורש[תה]? שיפוץ|לשיפוץ|מצב מקורי|טעונ[הה]? שיפוץ/], ['ללא מעלית', /(ללא|בלי|אין) מעלית/], ['ללא חניה', /(ללא|בלי|אין) חני/], ['ללא ממ״ד', /(ללא|בלי|אין) ממ/], ['רעש / כביש ראשי', /רעש|כביש ראשי|רחוב סואן/], ['זכויות / רישום לא מוסדרים', /(לא|טרם) רשומ|לא מוסדר|חריגת בנייה/]];
function descFactors(l) {
const t = ' ' + [l.description || '', ...(l.tags || [])].join(' ') + ' ';
const neg = DF_NEG.filter(([, re]) => re.test(t)).map(x => x[0]);
const pos = DF_POS.filter(([n, re]) => re.test(t) && !neg.includes('ללא ' + n)).map(x => x[0]);
if (neg.includes('דרוש שיפוץ')) { const i = pos.indexOf('משופצת'); if (i >= 0) pos.splice(i, 1); }
if (neg.includes('ללא מעלית') && !(l.floor >= 3)) neg.splice(neg.indexOf('ללא מעלית'), 1);
return { pos, neg };
}
function descCheckHTML(l) {
if (!l || l.mode !== 'buy' || typeof dealsFor !== 'function') return '';
const d = dealsFor(l), f = descFactors(l); if (!d || (!f.pos.length && !f.neg.length && d.lvl === 'mid')) return '';
let s = '';
if (d.lvl === 'low') s = f.neg.length ? `המחיר מתחת לממוצע — ייתכן שזה מוסבר ב: ${f.neg.join(', ')}.` : 'המחיר מתחת לממוצע ובתיאור אין סיבה ברורה לכך — כדאי לשאול את המפרסם ולבדוק את הנכס.';
else if (d.lvl === 'high') s = f.pos.length ? `המחיר מעל הממוצע — חלק מזה עשוי להיות מוסבר ב: ${f.pos.join(', ')}.` : 'המחיר מעל הממוצע ובתיאור לא מוזכרים יתרונות מיוחדים — כדאי לבדוק מה מצדיק אותו.';
else s = 'המחיר בטווח הממוצע. מה מהתיאור משפיע:';
const chip = (n, up) => `<span class="df-chip ${up ? 'up' : 'down'}"><i class="ti ti-arrow-${up ? 'up' : 'down'}"></i>${escH(n)}</span>`;
return `<div class="df-box"><p><i class="ti ti-list-search"></i> ${escH(s)}</p>${f.pos.length || f.neg.length ? `<div class="df-chips">${f.pos.map(n => chip(n, true)).join('')}${f.neg.map(n => chip(n, false)).join('')}</div>` : ''}<p class="sm tc-note">לפי מילים בתיאור ובתגיות בלבד. לא שומה.</p></div>`;
}
const INVM = { on: localStorage.getItem('nadlanplus_invmode') === '1', under: false };
function oppScore(l) {
const d = typeof dealsFor === 'function' ? dealsFor(l) : null; if (!d) return null;
const r = typeof invRent === 'function' ? invRent(l) : null, cl = (v, a, b) => Math.max(a, Math.min(b, v));
let s = 50 + cl(-d.diff * 100, -30, 30) * 1.2;
if (r) s += cl(((r.yLo + r.yHi) / 2 - 3) * 6, -10, 10);
if (l.drop) s += cl(l.drop, 0, 10);
return { score: Math.round(cl(s, 1, 100)), d };
}
function invChipHTML(l) {
if (!INVM.on) return ''; const o = oppScore(l); if (!o) return '';
const lv = o.score >= 70 ? 'low' : o.score >= 45 ? 'mid' : 'high';
return `<span class="pc-chip ${lv} opp-chip" title="ציון מחושב: פער מול עסקאות, תשואה משוערת${l.drop ? ', ירידת מחיר' : ''}. לא המלצה."><i class="ti ti-target-arrow"></i>הזדמנות ${o.score} · ${pctTxt(Math.round(o.d.diff * 100), true)}${l.drop ? ` · ירד ${pctTxt(l.drop)}` : ''}</span>`;
}
SORTS.opp = (a, b) => ((oppScore(b) || {}).score || 0) - ((oppScore(a) || {}).score || 0);
function invModeUI() {
const sel = $('#sortSel'); if (!sel || $('#invModeBtn')) return;
if (!sel.querySelector('[value="opp"]')) sel.insertAdjacentHTML('beforeend', '<option value="opp">ציון הזדמנות (מצב משקיע)</option>');
sel.closest('label').insertAdjacentHTML('beforebegin', `<button type="button" class="chip" id="invModeBtn" aria-pressed="${INVM.on}"><i class="ti ti-target-arrow"></i> מצב משקיע</button><button type="button" class="chip" id="invUnderBtn" aria-pressed="false" ${INVM.on ? '' : 'hidden'}>רק מתחת לממוצע</button>`);
$('#invModeBtn').addEventListener('click', () => {
INVM.on = !INVM.on; localStorage.setItem('nadlanplus_invmode', INVM.on ? '1' : '0');
$('#invModeBtn').setAttribute('aria-pressed', INVM.on); $('#invUnderBtn').hidden = !INVM.on;
if (INVM.on && S.sort === 'new') { S.sort = 'opp'; sel.value = 'opp'; }
if (!INVM.on) { INVM.under = false; $('#invUnderBtn').setAttribute('aria-pressed', 'false'); if (S.sort === 'opp') { S.sort = 'new'; sel.value = 'new'; } }
S.limit = 6; renderGrid();
});
$('#invUnderBtn').addEventListener('click', e => { INVM.under = !INVM.under; e.currentTarget.setAttribute('aria-pressed', INVM.under); S.limit = 6; renderGrid(); });
}
function invModeOk(l) { if (!INVM.on || !INVM.under) return true; const d = typeof dealsFor === 'function' ? dealsFor(l) : null; return !!d && d.lvl === 'low'; }
invModeUI();
function car360HTML(c) {
if (!c || !c.video) return '';
return `<div class="c360"><button type="button" class="btn ghost sm" data-c360="${escH(c.video)}"><i class="ti ti-360-view"></i> תצוגת סיבוב — גוררים כדי לסובב</button><div class="c360-stage" hidden><canvas class="c360-cv" aria-label="תצוגת סיבוב של הרכב. גוררים ימינה ושמאלה; חצים במקלדת."></canvas><p class="sm c360-msg" aria-live="polite"></p></div></div>`;
}
async function c360Load(btn) {
const wrap = btn.closest('.c360'), st = $('.c360-stage', wrap), cv = $('.c360-cv', wrap), msg = $('.c360-msg', wrap);
btn.hidden = true; st.hidden = false; msg.textContent = 'מכינים את התצוגה…';
const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = btn.dataset.c360;
try {
await new Promise((ok, bad) => { v.onloadedmetadata = ok; v.onerror = bad; setTimeout(bad, 20000); });
if (!isFinite(v.duration)) { v.currentTime = 1e9; await new Promise(ok => { v.ondurationchange = () => isFinite(v.duration) && ok(); setTimeout(ok, 4000); }); v.currentTime = 0; }
if (!isFinite(v.duration) || !v.duration) throw new Error('duration');
const N = 24, W = Math.min(960, v.videoWidth || 960), H = Math.round(W * (v.videoHeight || 540) / (v.videoWidth || 960)), frames = [];
cv.width = W; cv.height = H; const g = cv.getContext('2d');
for (let i = 0; i < N; i++) {
await new Promise(ok => { v.onseeked = ok; setTimeout(ok, 3000); v.currentTime = Math.min(v.duration - 0.05, v.duration * i / N); });
const f = document.createElement('canvas'); f.width = W; f.height = H; f.getContext('2d').drawImage(v, 0, 0, W, H); frames.push(f);
if (!i) g.drawImage(f, 0, 0); msg.textContent = `מכינים… ${Math.round((i + 1) / N * 100)}%`;
}
msg.textContent = 'גוררים לסיבוב · גלגלת או צביטה לזום · חצים במקלדת';
let idx = 0, zoom = 1, sx = null, si = 0; cv.tabIndex = 0;
const draw = () => { g.clearRect(0, 0, W, H); const w = W * zoom, h = H * zoom; g.drawImage(frames[idx], (W - w) / 2, (H - h) / 2, w, h); };
const step = n => { idx = ((idx + n) % N + N) % N; draw(); };
cv.addEventListener('pointerdown', e => { sx = e.clientX; si = idx; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (sx === null) return; const n = Math.round((e.clientX - sx) / (cv.clientWidth / N / 1.2)); idx = ((si + n) % N + N) % N; draw(); });
cv.addEventListener('pointerup', () => { sx = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(1, Math.min(3, zoom - e.deltaY / 500)); draw(); }, { passive: false });
let pd = 0; cv.addEventListener('touchmove', e => { if (e.touches.length !== 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pd) { zoom = Math.max(1, Math.min(3, zoom * d / pd)); draw(); } pd = d; }, { passive: true });
cv.addEventListener('touchend', () => { pd = 0; });
cv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1); if (e.key === '+') { zoom = Math.min(3, zoom + 0.25); draw(); } if (e.key === '-') { zoom = Math.max(1, zoom - 0.25); draw(); } });
} catch (e) { msg.textContent = 'לא הצלחנו להכין תצוגת סיבוב מהסרטון. אפשר לצפות בסרטון עצמו.'; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-c360]'); if (b) c360Load(b); });
const OFFER_READY = { cash: 'מזומן / הון עצמי מלא', mortgage_ok: 'יש אישור עקרוני למשכנתא', mortgage_pending: 'משכנתא בתהליך', sell_first: 'תלוי במכירת נכס אחר', finance: 'מימון / הלוואה לרכב' };
const OFFER_ST = { pending: ['ממתינה לתשובה', 'mid'], countered: ['התקבלה הצעה נגדית', 'mid'], accepted: ['התקבלה', 'low'], declined: ['נדחתה', 'high'], withdrawn: ['בוטלה', 'high'] };
Object.assign(Live, {
async makeOffer(kind, item, o) { const { data, error } = await this.sb.rpc('make_offer', { p_kind: kind, p_item: +item, p_amount: o.amount, p_readiness: o.readiness, p_date: o.date || null, p_note: o.note || '' }); if (error) throw error; return data; },
async offers() {
const me = this.session && this.session.user.id; if (!me) return [];
const { data, error } = await this.sb.from('offers').select('*').order('updated_at', { ascending: false }).limit(200); if (error) throw error;
if (!data.length) return [];
const { data: nm } = await this.sb.rpc('offer_names', { ids: data.map(o => o.id) }); const names = Object.fromEntries((nm || []).map(x => [x.id, x.other_name]));
return data.map(o => ({ ...o, mine: o.seller_id === me ? 'seller' : 'buyer', other_name: names[o.id] || 'משתמש/ת' }));
},
async respondOffer(id, action, counter) { const { error } = await this.sb.rpc('respond_offer', { p_id: +id, p_action: action, p_counter: counter || null }); if (error) throw error; }
});
Object.assign(Demo, {
async makeOffer(kind, item, o) {
const d = this.db(), me = this.user(); if (!me) throw new Error('not signed in'); item = +item;
const it = ({ home: d.listings, car: d.cars }[kind] || []).find(x => x.id === item && x.status === 'approved'); if (!it) throw new Error('listing not found');
if (it.owner_id === me.id) throw new Error('own listing');
d.offers = d.offers || []; d.offers.forEach(x => { if (x.buyer_id === me.id && x.kind === kind && x.item_id === item && ['pending', 'countered'].includes(x.status)) x.status = 'withdrawn'; });
const now = new Date().toISOString(), title = kind === 'home' ? `${it.street}, ${it.city}` : `${it.make} ${it.model} ${it.year}`;
d.offers.unshift({ id: d.seq++, kind, item_id: item, title, list_price: it.price, buyer_id: me.id, seller_id: it.owner_id, amount: o.amount, readiness: o.readiness, move_date: o.date || null, note: (o.note || '').slice(0, 300) || null, status: 'pending', counter_amount: null, created_at: now, updated_at: now });
this.save(d);
},
async offers() {
const d = this.db(), me = this.user(); if (!me) return [];
const nm = id => ((d.users || []).find(u => u.id === id) || {}).full_name || 'משתמש/ת';
return (d.offers || []).filter(o => [o.buyer_id, o.seller_id].includes(me.id)).map(o => ({ ...o, mine: o.seller_id === me.id ? 'seller' : 'buyer', other_name: nm(o.seller_id === me.id ? o.buyer_id : o.seller_id) }));
},
async respondOffer(id, action, counter) {
const d = this.db(), me = this.user(), o = (d.offers || []).find(x => x.id === +id); if (!o) throw new Error('not found');
if (['accept', 'decline', 'counter'].includes(action)) { if (o.seller_id !== me.id || o.status !== 'pending') throw new Error('not allowed'); o.status = { accept: 'accepted', decline: 'declined', counter: 'countered' }[action]; if (action === 'counter') o.counter_amount = counter; }
else { if (o.buyer_id !== me.id || !['pending', 'countered'].includes(o.status) || (action === 'accept_counter' && o.status !== 'countered')) throw new Error('not allowed'); if (action === 'accept_counter') { o.amount = o.counter_amount; o.status = 'accepted'; } else o.status = 'withdrawn'; }
o.updated_at = new Date().toISOString(); this.save(d);
}
});
function offerBtnHTML(kind, id, title, price) {
return `<button type="button" class="btn btn-line offer-start" data-offer="${kind}:${escH(id)}" data-offer-title="${escH(title)}" data-offer-price="${+price || 0}"><i class="ti ti-gavel"></i>הגשת הצעת מחיר</button>`;
}
function offerDialog(btn) {
if (!Backend.user()) { toast('צריך להתחבר כדי להגיש הצעה.'); const o = $('[data-open="login"]'); if (o) o.click(); return; }
const [kind, id] = btn.dataset.offer.split(':'), price = +btn.dataset.offerPrice || 0;
let dlg = $('#offerDlg'); if (dlg) dlg.remove();
dlg = document.createElement('dialog'); dlg.id = 'offerDlg'; dlg.className = 'offer-dlg'; dlg.setAttribute('aria-labelledby', 'offerH');
dlg.innerHTML = `<form method="dialog" class="offer-form">
<h3 id="offerH"><i class="ti ti-gavel"></i> הצעת מחיר</h3><p class="sm">${escH(btn.dataset.offerTitle)}${price ? ` · מחיר מבוקש <span class="num">${fmtPrice(price)}</span>` : ''}</p>
<label><span>הסכום שאתם מציעים (₪)</span><input name="amount" type="number" min="1" step="any" required inputmode="numeric" value="${price ? Math.round(price * 0.97 / 1000) * 1000 : ''}"></label>
<p class="sm offer-pct" aria-live="polite"></p>
<label><span>מוכנות לתשלום</span><select name="readiness" required>${Object.entries(OFFER_READY).filter(([k]) => kind === 'car' ? k !== 'mortgage_ok' && k !== 'mortgage_pending' : k !== 'finance').map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
<label><span>${kind === 'car' ? 'מתי אפשר לקחת את הרכב' : 'מועד כניסה רצוי'} (לא חובה)</span><input name="date" type="date"></label>
<label><span>הערה למוכר (לא חובה)</span><textarea name="note" maxlength="300" rows="2"></textarea></label>
<p class="sm tc-note">ההצעה אינה מחייבת — היא פותחת משא ומתן. המוכר רואה את הסכום, המוכנות והמועד, ולא את הטלפון או המייל שלך.</p>
<div class="offer-acts"><button type="submit" value="send" class="btn btn-primary">שליחת ההצעה</button><button type="submit" value="cancel" class="btn btn-ghost" formnovalidate>ביטול</button></div></form>`;
document.body.append(dlg);
const f = $('form', dlg), pct = () => { const a = +f.amount.value; $('.offer-pct', dlg).textContent = price && a ? `${Math.round((a / price - 1) * 100)}% מהמחיר המבוקש` : ''; };
f.amount.addEventListener('input', pct); pct();
f.addEventListener('submit', async e => {
if (e.submitter && e.submitter.value === 'cancel') return;
e.preventDefault(); const a = Math.round(+f.amount.value); if (!(a > 0)) { f.amount.focus(); return; }
e.submitter.disabled = true;
try { await Backend.makeOffer(kind, id, { amount: a, readiness: f.readiness.value, date: f.date.value, note: f.note.value.trim() }); dlg.close(); toast('ההצעה נשלחה. התשובה תופיע ב"החשבון שלי" → "הצעות מחיר".'); }
catch (err) { e.submitter.disabled = false; const m = String(err.message || err); toast(/own listing/.test(m) ? 'אי אפשר להגיש הצעה על מודעה שלך.' : /too many/.test(m) ? 'הגעתם למספר ההצעות המרבי להיום.' : 'לא הצלחנו לשלוח. נסו שוב.'); }
});
dlg.addEventListener('close', () => dlg.remove());
dlg.showModal(); f.amount.focus();
}
async function renderMyOffers(root) {
if (!Backend.user() || !Backend.offers) return;
const list = await Backend.offers().catch(() => []); let sec = $('#myOffers'); if (sec) sec.remove();
sec = document.createElement('section'); sec.className = 'panel offer-acc'; sec.id = 'myOffers';
const row = o => {
const [st, lv] = OFFER_ST[o.status] || [o.status, 'mid'], pc = o.list_price ? ` (${Math.round((o.amount / o.list_price - 1) * 100)}%)` : '';
const acts = o.mine === 'seller' && o.status === 'pending' ? `<button class="btn btn-primary sm" data-of-act="accept" data-of="${o.id}">קבלה</button><button class="btn btn-line sm" data-of-act="counter" data-of="${o.id}">הצעה נגדית</button><button class="btn btn-ghost sm" data-of-act="decline" data-of="${o.id}">דחייה</button>`
: o.mine === 'buyer' && o.status === 'countered' ? `<button class="btn btn-primary sm" data-of-act="accept_counter" data-of="${o.id}">קבלת ההצעה הנגדית</button><button class="btn btn-ghost sm" data-of-act="withdraw" data-of="${o.id}">ביטול</button>`
: o.mine === 'buyer' && o.status === 'pending' ? `<button class="btn btn-ghost sm" data-of-act="withdraw" data-of="${o.id}">ביטול ההצעה</button>` : '';
return `<div class="of-row"><div class="of-main"><b>${escH(o.title)}</b><small>${o.mine === 'seller' ? 'על המודעה שלך · מאת ' : 'ההצעה שלך · למוכר/ת '}${escH(o.other_name)} · ${msgTime(o.updated_at)}</small>
<span><span class="num">${fmtPrice(o.amount)}</span>${pc} · ${escH(OFFER_READY[o.readiness] || '')}${o.move_date ? ' · ' + escH(o.move_date.split('-').reverse().join('.')) : ''}</span>
${o.counter_amount && o.status === 'countered' ? `<span>הצעה נגדית: <b class="num">${fmtPrice(o.counter_amount)}</b></span>` : ''}${o.note ? `<span class="of-note" translate="no" dir="auto">"${escH(o.note)}"</span>` : ''}</div>
<div class="of-side"><span class="pc-chip ${lv}">${st}</span><div class="of-acts">${acts}</div></div></div>`;
};
sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-gavel"></i> הצעות מחיר <small>${list.length}</small></h2>${list.length ? list.map(row).join('') : '<p class="tv-hint">עוד אין הצעות. הצעות שתגישו, או שיגישו על המודעות שלכם, יופיעו כאן.</p>'}
${list.some(o => o.status === 'accepted') ? '<p class="sm tc-note">הצעה שהתקבלה כאן היא הסכמה עקרונית בלבד. ההסכם עצמו נחתם אצל עורך דין (בנכס) או בהעברת בעלות (ברכב).</p>' : ''}`;
const after = $('#myMessages', root) || $('.acc-grid', root); if (after) after.after(sec); else root.append(sec);
}
document.addEventListener('click', async e => {
const s = e.target.closest('[data-offer]'); if (s) { offerDialog(s); return; }
const b = e.target.closest('[data-of-act]'); if (!b) return;
const act = b.dataset.ofAct; let counter = null;
if (act === 'counter') { const v = prompt('הסכום של ההצעה הנגדית (₪):'); counter = Math.round(+String(v || '').replace(/[^\d.]/g, '')); if (!(counter > 0)) return; }
if (act === 'decline' && !confirm('לדחות את ההצעה?')) return;
b.disabled = true;
try { await Backend.respondOffer(b.dataset.of, act, counter); toast('עודכן.'); renderMyOffers(b.closest('[data-view]') || document.body); }
catch (err) { b.disabled = false; toast('לא הצלחנו לעדכן. רעננו ונסו שוב.'); }
});
const BIZ_ROLES = ['broker', 'developer', 'dealer', 'admin'];
const CRM_STAGES = [['new', 'חדש'], ['work', 'בטיפול'], ['visit', 'תיאום צפייה'], ['deal', 'משא ומתן'], ['done', 'טופל']];
Object.assign(Live, { async agencyPage(slug) { const { data, error } = await this.sb.rpc('agency_page', { p_slug: slug }); if (error) throw error; return data; } });
Object.assign(Demo, {
async agencyPage(slug) {
const d = this.db(), u = d.users.find(x => x.store_slug === slug && BIZ_ROLES.includes(x.role)); if (!u) return null;
return { name: u.company || u.full_name, person: u.full_name, role: u.role, license: u.role === 'broker' ? u.license_no : null, about: u.store_about || null,
homes: d.listings.filter(l => l.owner_id === u.id && l.status === 'approved').map(l => l.id), cars: (d.cars || []).filter(c => c.owner_id === u.id && c.status === 'approved').map(c => c.id) };
}
});
const _demoSaveProfile = Demo.saveProfile;
Demo.saveProfile = async function (p) { const r = await _demoSaveProfile.call(this, p); const d = this.db(), u = d.users.find(x => x.id === d.session);
if ('store_slug' in p) { if (p.store_slug && d.users.some(x => x.id !== u.id && x.store_slug === p.store_slug)) throw new Error('duplicate'); u.store_slug = p.store_slug; } if ('store_about' in p) u.store_about = p.store_about; this.save(d); return u; };
async function openAgencyFromUrl() {
const slug = new URLSearchParams(location.search).get('agency'); if (!slug) return;
let a = null; try { a = await Backend.agencyPage(slug.toLowerCase()); } catch (e) { /* ignore */ }
if (!a) { toast('דף העסק לא נמצא'); return; }
const show = () => {
const homes = a.homes.map(id => LISTINGS.find(l => l.id === 'u' + id)).filter(Boolean), cars = a.cars.map(id => (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + id)).filter(Boolean);
const role = { broker: 'משרד תיווך', developer: 'יזם / קבלן', dealer: 'סוכנות רכב', admin: 'NexIL' }[a.role] || '';
openDlg('html', { wide: true, kind: 'agency', html: `<div class="ag-head"><span class="ag-ic"><i class="ti ti-building-store"></i></span><div><h3 id="dlgTitle">${escH(a.name)}</h3><p class="sm">${role}${a.license ? ` · רישיון תיווך <span dir="ltr">${escH(a.license)}</span>` : ''}${a.person && a.person !== a.name ? ' · ' + escH(a.person) : ''}</p></div></div>
${a.about ? `<p class="ag-about"${UC(true)}>${escH(a.about)}</p>` : ''}
<h4>${homes.length + cars.length} מודעות</h4>
<ul class="ag-list">${homes.map(l => `<li><button data-open-listing="${l.id}"><b class="num">${money(l)}</b><span>${escH(l.street)}, ${escH(l.city)}${l.rooms ? ` · ${l.rooms} חד׳` : ''}</span></button></li>`).join('')}
${cars.map(c => `<li><button data-open-car="${c.id}"><b class="num">${fmtPrice(c.price)}</b><span>${escH(c.make)} ${escH(c.model)} ${c.year} · ${escH(c.city || '')}</span></button></li>`).join('')}</ul>
${!homes.length && !cars.length ? '<p class="tv-hint">כרגע אין מודעות פעילות.</p>' : ''}` });
};
if (LISTINGS.some(l => l.user) || !a.homes.length) show(); else addEventListener('np:listings', function h() { removeEventListener('np:listings', h); show(); });
}
document.addEventListener('click', e => { const c = e.target.closest('[data-open-car]'); if (c) { closeDlg(); goTo('cars'); openCar(c.dataset.openCar); } });
setTimeout(() => openAgencyFromUrl(), 0);   // חבילה 9: app50 מחליף את הפונקציה (ממתין לשרת)
const siteUrl = () => location.origin + location.pathname;
const landingUrl = (kind, id) => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}p/?${kind === 'car' ? 'c' : ''}${id}${Backend.mode === 'demo' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '&demo' : ''}`;
const shareUtm = (url, source) => `${url}&utm_source=${source}&utm_medium=post&utm_campaign=listing`;
const isRentAd = x => x.mode === 'rent' || (x.mode === 'commercial' && x.sub === 'rent');
const handTxt42 = x => x.hand === 0 ? 'חדש' : `יד ${x.hand || '-'}`;
const floorTxt42 = f => +f === 0 ? 'קומת קרקע' : `קומה ${f}`;
const adFacts = (x, kind) => kind === 'car' ? `${handTxt42(x)} · ${nf.format(x.km || 0)} ק״מ · ${x.city}`
: [x.rooms && `${x.rooms} חדרים`, x.sqm && `${x.sqm} מ״ר`, x.floor != null && floorTxt42(x.floor)].filter(Boolean).join(' · ');
function shareText(x, kind) {
const url = shareUtm(landingUrl(kind, x.id), 'social');
const t = kind === 'car' ? `🚗 ${x.make} ${x.model} ${x.year} · ${handTxt42(x)} · ${nf.format(x.km || 0)} ק״מ\n💰 ${fmtPrice(x.price)}\n📍 ${x.city}`
: `🏠 ${isRentAd(x) ? 'להשכרה' : 'למכירה'}: ${x.street}, ${x.city}${x.rooms ? `\n🛏 ${x.rooms} חדרים` : ''}${x.sqm ? ` · ${x.sqm} מ״ר` : ''}${x.floor != null ? ` · ${floorTxt42(x.floor)}` : ''}\n💰 ${fmtPrice(x.price)}${isRentAd(x) ? ' לחודש' : ''}`;
return { url, text: `${t.split('\n').map(s => I18N.tr(s)).join('\n')}\n\n${I18N.tr('כל הפרטים והתמונות:')}\n${url}` };   // בשפת האתר (רחוב שמשתמש כתב נשאר כמו שהוא)
}
const kitFont = (size, weight) => `${weight} ${size}px Heebo, Arial, sans-serif`;
function kitFit(g, text, maxW, size, min, weight, maxLines = 1) {
const words = String(text || '').split(/\s+/).filter(Boolean), wide = s => g.measureText(s).width > maxW;
for (let s = size; ; s = Math.max(min, s - 4)) {
g.font = kitFont(s, weight);
const lines = []; let cur = '';
for (let w of words) {
if (cur && !wide(`${cur} ${w}`)) { cur += ' ' + w; continue; }
if (cur) lines.push(cur);
while (s === min && w.length > 1 && wide(w)) { let n = w.length - 1; while (n > 1 && wide(w.slice(0, n))) n--; lines.push(w.slice(0, n)); w = w.slice(n); }   // מילה ארוכה בלי רווחים
cur = w;
}
if (cur) lines.push(cur);
if (lines.length <= maxLines && !lines.some(wide)) return { size: s, lines };
if (s <= min) {
const out = lines.slice(0, maxLines); let last = out[maxLines - 1];
while (last && wide(last + '…')) last = last.slice(0, -1);
out[maxLines - 1] = last.trim() + '…'; return { size: s, lines: out };
}
}
}
function kitText(g, text, x, y, o) {
const f = kitFit(g, text, o.w, o.size, o.min || Math.round(o.size * .6), o.weight || 700, o.lines || 1), lh = Math.round(f.size * 1.22);
g.font = kitFont(f.size, o.weight || 700); f.lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
return y + (f.lines.length - 1) * lh;
}
function kitRound(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function kitCover(g, im, x, y, w, h, r = 0) {   // ממלא את המסגרת בלי לעוות (חיתוך מהמרכז)
const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
g.save(); kitRound(g, x, y, w, h, r); g.clip(); g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore();
}
async function kitLoad(src) {
if (!src) return null;
try { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = await demoPhotoUrl(src); await im.decode(); return im; } catch (e) { return null; }   // בלי תמונה
}
function kitLogo(g, x, y, k, colors) {   // שלושת העמודים של הלוגו
[[3, 23, 15], [15, 14, 24], [27, 5, 33]].forEach(([bx, by, bh], i) => { g.fillStyle = colors[i]; kitRound(g, x + bx * k, y + by * k, 9 * k, bh * k, 3 * k); g.fill(); });
}
const kitCarHead = x => x.hand != null && +x.hand === 0 ? 'רכב חדש למכירה' : 'חדש באתר: רכב למכירה';   // "רכב חדש" רק כשהרכב באמת חדש (יד 0)
const kitArea = x => x.hood && x.hood !== x.city ? x.hood : x.city;
async function shareImage(x, kind, type) {
const story = type !== 'post', W = 1080, H = story ? 1920 : 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
const css = getComputedStyle(document.documentElement), col = v => css.getPropertyValue(v).trim() || '#333';
const pub = (kind === 'car' ? (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + x.id) : LISTINGS.find(l => l.id === 'u' + x.id)) || {};
if (document.fonts && document.fonts.load) await Promise.all([400, 600, 800].map(w => document.fonts.load(kitFont(48, w), '\u05d0 a'))).catch(() => {});
const im = await kitLoad((pub.photos || [])[0] || (x.photos || [])[0] || pub.img);
const price = I18N.tr(fmtPrice(x.price) + (isRentAd(x) ? ' לחודש' : '')), name = I18N.tr(kind === 'car' ? `${x.make} ${x.model} ${x.year}` : `${x.street}, ${x.city}`), facts = I18N.tr(adFacts(x, kind));
g.direction = LANG === 'en' ? 'ltr' : 'rtl';
if (type === 'card') await kitCard(g, x, kind, col, im, { price, name, facts });
else {
g.fillStyle = col('--brand'); g.fillRect(0, 0, W, H);
const ph = story ? 1150 : 660, rtl = LANG !== 'en', tx = rtl ? W - 60 : 60, w = W - 120;
if (im) kitCover(g, im, 0, 0, W, ph); else kitLogo(g, W / 2 - 22 * 7, ph / 2 - 20 * 7, 7, [col('--sun'), col('--brand-3'), col('--white')]);
g.fillStyle = col('--white'); g.textAlign = rtl ? 'right' : 'left';
let y = kitText(g, price, tx, ph + (story ? 140 : 110), { w, size: story ? 110 : 90, weight: 800 });
y = kitText(g, name, tx, y + (story ? 110 : 85), { w, size: story ? 60 : 50, weight: 600, lines: 2 });
kitText(g, facts, tx, y + (story ? 90 : 70), { w, size: story ? 48 : 40, weight: 400 });
g.textAlign = rtl ? 'left' : 'right'; g.font = kitFont(story ? 52 : 42, 800); g.fillText('NexIL', rtl ? 60 : W - 60, H - (story ? 60 : 44));
}
return cv;
}
async function kitCard(g, x, kind, col, im, t) {
const W = 1080, H = 1920, u = Backend.user() || {}, biz = BIZ_ROLES.includes(u.role) ? u.company || u.full_name || '' : '';
g.fillStyle = col('--paper'); g.fillRect(0, 0, W, H);
g.fillStyle = col('--brand'); g.fillRect(0, 0, W, 660);
kitLogo(g, W / 2 - 22 * 2, 100, 2, [col('--sun'), col('--brand-3'), col('--white')]);
g.textAlign = 'center'; g.fillStyle = col('--white');
const head = I18N.tr(kind === 'car' ? kitCarHead(x) : `נכס חדש ב${kitArea(x)}`), f = kitFit(g, head, W - 140, 104, 60, 800, 2), lh = Math.round(f.size * 1.2);
g.font = kitFont(f.size, 800); f.lines.forEach((l, i) => g.fillText(l, W / 2, 340 + i * lh - (f.lines.length - 1) * lh / 2 + f.size * .35));
if (im) kitCover(g, im, 60, 540, W - 120, 720, 44);
else { g.fillStyle = col('--mint-2'); kitRound(g, 60, 540, W - 120, 720, 44); g.fill(); kitLogo(g, W / 2 - 22 * 8, 900 - 20 * 8, 8, [col('--sun'), col('--brand-2'), col('--brand')]); }
g.fillStyle = col('--brand-d'); kitText(g, t.price, W / 2, 1385, { w: W - 120, size: 112, weight: 800 });
g.fillStyle = col('--ink'); const y = kitText(g, t.name, W / 2, 1470, { w: W - 140, size: 52, weight: 600, lines: 2 });
g.fillStyle = col('--muted'); kitText(g, t.facts, W / 2, y + 66, { w: W - 140, size: 42, weight: 400 });
if (biz) {
const logo = await kitLoad(typeof bizImgUrl === 'function' ? bizImgUrl(u.store_image) : ''), d = logo ? 108 : 0, gap = logo ? 24 : 0;
const b = kitFit(g, biz, W - 160 - d - gap, 48, 32, 700); g.font = kitFont(b.size, 700);
const tw = g.measureText(b.lines[0]).width, left = (W - (d + gap + tw)) / 2, rtl = LANG !== 'en', cy = 1700;
if (logo) kitCover(g, logo, rtl ? left + tw + gap : left, cy - d / 2, d, d, d / 2);
g.fillStyle = col('--ink'); g.textAlign = 'center'; g.fillText(b.lines[0], rtl ? left + tw / 2 : left + d + gap + tw / 2, cy + b.size * .35);
}
g.fillStyle = col('--sand'); g.fillRect(0, 1790, W, H - 1790);
g.direction = 'ltr'; g.textAlign = 'center'; g.fillStyle = col('--brand-d');   // הכתובת הקצרה, בלי utm
kitText(g, landingUrl(kind, x.id).replace(/^https?:\/\//, '').replace(/&demo$/, ''), W / 2, 1868, { w: W - 80, size: 40, min: 22, weight: 600 });
}
async function saveOrShareFile(blob, name) {
if (navigator.share && navigator.canShare && typeof File === 'function' && matchMedia('(pointer:coarse)').matches) {
const files = [new File([blob], name, { type: blob.type })];
if (navigator.canShare({ files })) {
try { await navigator.share({ files }); return; } catch (e) { if (e && e.name === 'AbortError') return; }   // ביטול — בשקט; תקלה אחרת — הורדה
}
}
const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name;
document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function shareKit(kind, id) {
const list = kind === 'car' ? await Backend.myCars() : await Backend.myListings(), x = list.find(i => String(i.id) === String(id)); if (!x) return;
const st = shareText(x, kind), land = landingUrl(kind, x.id);
const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUtm(land, 'facebook'))}`;
const wa = text => `https://wa.me/?text=${encodeURIComponent(text.replace('utm_source=social', 'utm_source=whatsapp'))}`;
const kinds = [['post', 'פוסט'], ['story', 'סטורי'], ['card', kind === 'car' ? kitCarHead(x) : 'נכס חדש באזור']];
openDlg('html', { kind: 'sharekit', html: `<h3 id="dlgTitle"><i class="ti ti-photo-share"></i> ערכת שיתוף</h3>
<div class="sk-link"><label class="sk-lab"><span>הקישור לדף המודעה</span><input type="text" readonly dir="ltr" value="${escH(land)}"></label>
<button type="button" class="btn btn-line sm" data-sk="link"><i class="ti ti-copy"></i>העתקה</button><a class="btn btn-line sm" href="${escH(land)}" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>פתיחה</a></div>
<div class="offer-acts sk-nets"><a class="btn btn-primary sm" href="${escH(fb)}" target="_blank" rel="noopener"><i class="ti ti-brand-facebook"></i>שיתוף לפייסבוק</a><a class="btn btn-primary sm" data-sk-wa href="${escH(wa(st.text))}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>שיתוף לוואטסאפ</a></div>
<div class="sk-kinds" role="group" aria-label="סוג התמונה">${kinds.map(([k, t], i) => `<button type="button" data-sk-img="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
<div class="sk-prev" aria-busy="true"><canvas class="sk-cv" role="img" aria-label="תצוגה מקדימה של התמונה"></canvas></div>
<div class="offer-acts sk-save"><button type="button" class="btn btn-line sm" data-sk="save" disabled><i class="ti ti-download"></i>שמירת התמונה</button></div>
<label class="sk-lab"><span>טקסט לפוסט</span><textarea class="sk-text" rows="7">${escH(st.text)}</textarea></label>
<div class="offer-acts"><button type="button" class="btn btn-line sm" data-sk="copy">העתקת הטקסט</button></div>
<p class="sm tc-note">הקישור כולל סימון utm, כך שכלי סטטיסטיקה (אם תחברו) יראו שהגולשים הגיעו מהרשתות.</p>` });
const pc = $('.sk-cv'), box = pc.parentElement, save = $('[data-sk="save"]'), area = $('.sk-text'), waBtn = $('[data-sk-wa]');
let type = 'post', full = null, seq = 0;
const draw = async () => {
const n = ++seq; full = null; save.disabled = true; box.setAttribute('aria-busy', 'true');
let cv; try { cv = await shareImage(x, kind, type); } catch (e) {
console.warn(e);
if (n === seq) toast('לא הצלחנו ליצור את התמונה. נסו שוב.');
return;
}
if (n !== seq) return;   // בינתיים נבחר סוג אחר
full = cv; pc.width = cv.width / 2; pc.height = cv.height / 2; pc.getContext('2d').drawImage(cv, 0, 0, pc.width, pc.height);
save.disabled = false; box.removeAttribute('aria-busy');
};
const copy = async (text, ok, field) => { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { field.select(); } };
area.addEventListener('input', () => { waBtn.href = wa(area.value); });
$('[data-sk="link"]').addEventListener('click', () => copy(land, 'הקישור הועתק', $('.sk-link input')));
$('[data-sk="copy"]').addEventListener('click', () => copy(area.value, 'הטקסט הועתק', area));
$$('[data-sk-img]').forEach(b => b.addEventListener('click', () => { type = b.dataset.skImg; $$('[data-sk-img]').forEach(o => o.setAttribute('aria-pressed', String(o === b))); draw(); }));
save.addEventListener('click', () => {
const fail = () => toast('התמונה של המודעה לא מאפשרת הורדה. נסו שוב בלי תמונה.'); if (!full) return;
try { full.toBlob(b => { if (b) saveOrShareFile(b, `nexil-${kind}-${x.id}-${type}.jpg`); else fail(); }, 'image/jpeg', 0.9); } catch (e) { fail(); }
});
draw();
}
const crmKey = () => 'nadlanplus_crm_' + ((Backend.user() || {}).id || '');
const crmLoad = () => { try { return JSON.parse(localStorage.getItem(crmKey())) || {}; } catch (e) { return {}; } };
const crmSave = m => localStorage.setItem(crmKey(), JSON.stringify(m));
async function crmLeads() {   // זורק שגיאה כשהטעינה נכשלה — הרענון (app53) משאיר את מה שכבר מוצג
const [cs, os] = await Promise.all([Backend.conversations ? Backend.conversations() : [], Backend.offers ? Backend.offers() : []]);
return [...cs.filter(c => c.mine === 'seller').map(c => ({ key: 'c' + c.id, name: c.other_name, title: c.title, src: 'צ׳אט', at: c.created_at || c.last_at, chat: c.id })),
...os.filter(o => o.mine === 'seller').map(o => ({ key: 'o' + o.id, name: o.other_name, title: o.title, src: `הצעה ${fmtPrice(o.amount)}`, at: o.created_at || o.updated_at }))]
.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));   // מתי פנו לראשונה, החדשות קודם
}
async function renderBizArea(root) {
const u = Backend.user(); if (!u || !BIZ_ROLES.includes(u.role)) return;
const seq = bzStart(u);
const [homes, cars] = await Promise.all([Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : [], bzFetch()]);
if (seq !== BZ.seq) return;   // רינדור חדש התחיל — הישן עוצר
BZ.ads = [...homes.map(l => ({ kind: 'home', id: l.id, status: l.status, title: `${l.street}, ${l.city}` })), ...cars.map(c => ({ kind: 'car', id: c.id, status: c.status, title: `${c.make} ${c.model} ${c.year}` }))];
const appr = BZ.ads.filter(a => a.status === 'approved');
const link = u.store_slug ? bizLink(u.store_slug, u.role) : '';   // חבילה 13: ?agent= / ?dealer= / ?agency=
const sec = document.createElement('section'); sec.className = 'panel biz-area'; sec.id = 'bizArea';
sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-briefcase"></i> אזור עסקים</h2>
${bzStatsBlock()}
<details class="biz-blk" data-blk="store"${bzOpen('store', !u.store_slug)}><summary><b>דף העסק שלך</b>${link ? ` <a href="${escH(link)}" target="_blank" rel="noopener" dir="ltr" class="sm">${escH(link.replace(/^https?:\/\//, ''))}</a>` : ''}</summary>
<form class="biz-store"><label><span>כתובת הדף (אותיות באנגלית, ספרות ומקף)</span><input name="store_slug" dir="ltr" pattern="[a-z0-9][a-z0-9\\-]{2,39}" maxlength="40" value="${escH(u.store_slug || '')}" placeholder="my-office"></label>
<label><span>כמה מילים על העסק (עד 500 תווים)</span><textarea name="store_about" maxlength="500" rows="3">${escH(u.store_about || '')}</textarea></label>
${bizExtraHTML(u)}
<div class="offer-acts"><button class="btn btn-primary sm">שמירה</button>${link ? '<button type="button" class="btn btn-line sm" data-biz-copy>העתקת הקישור</button>' : ''}</div><p class="form-err" hidden></p></form></details>
<details class="biz-blk" data-blk="share"${bzOpen('share', false)}><summary><b>ערכת שיתוף לרשתות</b> <small>${appr.length} מודעות מאושרות</small></summary>
${appr.length ? `<ul class="ag-list">${appr.map(a => `<li><button data-sharekit="${a.kind}:${a.id}"><i class="ti ti-photo-share"></i><span>${escH(a.title)}</span></button></li>`).join('')}</ul>` : '<p class="tv-hint">כשתהיה מודעה מאושרת, אפשר ליצור לה כאן תמונה וטקסט לפוסט.</p>'}</details>
${bzLeadsBlock()}`;
$$('#bizArea').forEach(x => x.remove());
const after = $('#myOffers', root) || $('#myMessages', root) || $('.acc-grid', root); if (after) after.after(sec); else root.append(sec);
bzMount(sec);
$('.biz-store', sec).addEventListener('submit', async e => {
e.preventDefault(); const f = e.target, er = $('.form-err', f), slug = f.store_slug.value.trim().toLowerCase();
try { await Backend.saveProfile({ store_slug: slug || null, store_about: f.store_about.value.trim() || null, ...bizExtraVals(f) }); toast('נשמר'); delete BZ.open.store; renderBizArea(root); }
catch (ex) { er.textContent = /duplicate|unique|23505/.test(String(ex.message || ex.code)) ? 'הכתובת הזו כבר תפוסה. בחרו אחרת.' : 'השמירה נכשלה. בדקו את הכתובת (אנגלית קטנה, ספרות ומקף, 3–40 תווים).'; er.hidden = false; }
});
const cp = $('[data-biz-copy]', sec); if (cp) cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); toast('הקישור הועתק'); } catch (e) { prompt('הקישור:', link); } });
sec.addEventListener('click', e => { const k = e.target.closest('[data-sharekit]'); if (k) { const [kind, id] = k.dataset.sharekit.split(':'); shareKit(kind, id); } });
}
const BUMP_H = 4, BUMP_MS = BUMP_H * 3600e3;
const tsOf = v => (v ? Date.parse(v) || 0 : 0);
function bumpTime(r) {
const base = Math.max(tsOf(r.updated_at || r.approved_at), tsOf(r.bumped_at)), now = Date.now();
const auto = tsOf(r.auto_bump_until) > now ? Math.floor(now / BUMP_MS) * BUMP_MS : 0;
return Math.max(base, auto) || null;
}
const sortKey = l => l.bumpAt || (Date.now() - (l.days || 0) * 864e5);
Object.assign(Live, {
async bumpStatus() { const { data, error } = await this.sb.rpc('bump_status'); if (error) throw error; return data; },
async bump(kind, id) { const { data, error } = await this.sb.rpc('bump_listing', { p_kind: kind, p_id: +id }); if (error) throw error; return data; },
async setAutoBump(kind, id, on) { const { data, error } = await this.sb.rpc('set_auto_bump', { p_kind: kind, p_id: +id, p_on: on }); if (error) throw error; return data; },
async listingStats(kind, id) { const { data, error } = await this.sb.rpc('my_listing_stats', { p_kind: kind, p_id: +id }); if (error) throw error; return data; },
logEvent(kind, id, ev) { this.sb.rpc('log_listing_event', { p_kind: kind, p_id: +id, p_ev: ev }).then(() => {}, () => {}); }
});
Object.assign(Demo, {
_me() { const d = this.db(); return [d, d.users.find(u => u.id === d.session)]; },
_item(d, kind, id) { return (kind === 'car' ? d.cars || [] : d.listings).find(x => String(x.id) === String(id)); },
async bumpStatus() { const [, u] = this._me(); if (!u) return null; const prem = !!(u.premium_until && u.premium_until >= isoDay(Date.now()).slice(0, 10));
return { free_until: new Date(tsOf(u.created_at) + 30 * 864e5 || Date.now() + 30 * 864e5).toISOString(), premium: prem, premium_until: u.premium_until || null, credits: u.bump_credits || 0 }; },
async bump(kind, id) {
const [d, u] = this._me(), it = this._item(d, kind, id); if (!u || !it || it.owner_id !== u.id || it.status !== 'approved') throw new Error('not allowed');
if (Date.now() - Math.max(tsOf(it.bumped_at), tsOf(it.approved_at || it.updated_at)) < BUMP_MS) throw new Error('too_soon');
const st = await this.bumpStatus(); let how;
if (st.premium) how = 'premium'; else if (tsOf(st.free_until) > Date.now()) how = 'free'; else if ((u.bump_credits || 0) > 0) { u.bump_credits--; how = 'credit'; } else throw new Error('no_bumps');
it.bumped_at = new Date().toISOString(); this.save(d); return { how, credits: u.bump_credits || 0 };
},
async setAutoBump(kind, id, on) {
const [d, u] = this._me(), it = this._item(d, kind, id); if (!it || it.owner_id !== u.id) throw new Error('not allowed');
const st = await this.bumpStatus(); if (on && !st.premium) throw new Error('premium_only');
it.auto_bump_until = on ? new Date(tsOf(st.premium_until) + 864e5).toISOString() : null; this.save(d); return it.auto_bump_until;
},
async listingStats(kind, id) {
const d = this.db(), rows = ((d.stats || {})[kind + id]) || [], tot = {}, days = {}, hours = {}, d14 = Date.now() - 30 * 864e5, d30 = Date.now() - 30 * 864e5;
rows.forEach(([t, ev]) => { tot[ev] = (tot[ev] || 0) + 1; if (ev !== 'view') return; const dt = new Date(t), day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(dt);
if (t > d14) days[day] = (days[day] || 0) + 1; if (t > d30) hours[dt.getHours()] = (hours[dt.getHours()] || 0) + 1; });
return { totals: tot, days, hours };
},
logEvent(kind, id, ev) { const d = this.db(), it = this._item(d, kind, id); if (!it || it.owner_id === d.session) return; d.stats = d.stats || {}; (d.stats[kind + id] = d.stats[kind + id] || []).push([Date.now(), ev]); this.save(d); }
});
function logEv(siteId, ev) {
const s = String(siteId || ''), m = s.match(/^(uc|u)(\d+)$/); if (!m || !Backend.logEvent) return;
const k = 'np_ev_' + ev + s; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* ignore */ }
Backend.logEvent(m[1] === 'uc' ? 'car' : 'home', m[2], ev);
}
const _openListing = openListing; openListing = function (id) { const r = _openListing.apply(this, arguments); logEv(id, 'view'); return r; };
const _openCar = openCar; openCar = function (id) { const r = _openCar.apply(this, arguments); logEv(id, 'view'); return r; };
document.addEventListener('click', e => {
const p = e.target.closest('[data-phone],[data-msg-start]'); if (!p) return;
const [k, id = ''] = (p.dataset.phone || p.dataset.msgStart || '').split(':'); if (k !== 'home' && k !== 'car') return;
logEv(/^u/.test(id) ? id : (k === 'car' ? 'uc' : 'u') + id, p.dataset.phone ? 'phone' : 'msg');
}, true);
const hhmm = ms => { const m = Math.ceil(ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
async function renderBumpUI(root) {
if (!Backend.user() || !Backend.bumpStatus) return;
const [st, homes, cars] = await Promise.all([Backend.bumpStatus().catch(() => null), Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : []]);
if (!st) return;
const free = tsOf(st.free_until) > Date.now(), fmt = v => new Date(v).toLocaleDateString(LOCALE);
const msg = st.premium ? `<b>מנוי פעיל</b> עד ${fmt(st.premium_until)} — הקפצה כל ${BUMP_H} שעות, או הקפצה אוטומטית.`
: free ? `<b>הקפצה בחינם</b> כל ${BUMP_H} שעות עד ${fmt(st.free_until)} (30 יום מההרשמה).`
: st.credits > 0 ? `<b>חבילת הקפצות:</b> נשארו ${st.credits} הקפצות.`
: `תקופת ההקפצות בחינם הסתיימה. להקפצות: <b>חבילת הקפצות</b> (בלי מנוי) או <b>מנוי</b> עם הקפצה אוטומטית — <a href="mailto:${escH((CONFIG.operator || {}).email || '')}">פנו אלינו</a>.`;
let box = $('#bumpBox', root); if (box) box.remove();
const host = $('.acc-grid .panel .acc-h2', root); if (!host) return;
host.insertAdjacentHTML('afterend', `<p class="bump-box" id="bumpBox"><i class="ti ti-arrow-big-up-lines"></i><span>${msg}${st.credits > 0 && (st.premium || free) ? ` · בחבילה: ${st.credits}` : ''}</span></p>`);
const rows = [...homes.map(l => ['home', l]), ...cars.map(c => ['car', c])].filter(([, x]) => x.status === 'approved');
rows.forEach(([kind, x]) => {
const btn = $(`[data-view-${kind === 'car' ? 'car' : 'listing'}="${kind === 'car' ? 'uc' : 'u'}${x.id}"]`, root); if (!btn) return;
const bar = btn.closest('.acc-btns'); if (!bar) return; const prev = $('.bump-acts', bar); if (prev) prev.outerHTML = '';
const auto = tsOf(x.auto_bump_until) > Date.now(), wait = BUMP_MS - (Date.now() - Math.max(tsOf(x.bumped_at), tsOf(x.approved_at || x.updated_at)));
const late = typeof itemDaysLeft === 'function' && itemDaysLeft(x) <= 1, can = (st.premium || free || st.credits > 0) && !late;   // מודעה שנמחקת הלילה — הקפצה תבוזבז
bar.insertAdjacentHTML('beforeend', `<span class="bump-acts">${auto ? `<span class="tl bump-on"><i class="ti ti-refresh"></i>הקפצה אוטומטית</span>`
: `<button class="tl" data-bump="${kind}:${x.id}" ${wait > 0 || !can ? 'disabled' : ''} title="${late ? 'המודעה נמחקת בקרוב, אין טעם להקפיץ' : wait > 0 ? 'אפשר להקפיץ שוב בעוד ' + hhmm(wait) + ' שעות' : ''}"><i class="ti ti-arrow-big-up-lines"></i>${wait > 0 ? 'הקפצה בעוד ' + hhmm(wait) : 'הקפצה'}</button>`}
${st.premium ? `<button class="tl" data-autobump="${kind}:${x.id}:${auto ? 0 : 1}" ${late && !auto ? 'disabled' : ''}><i class="ti ti-${auto ? 'player-pause' : 'refresh'}"></i>${auto ? 'עצירת אוטומטית' : 'אוטומטית כל 4 שעות'}</button>` : ''}
<button class="tl" data-stats="${kind}:${x.id}"><i class="ti ti-chart-bar"></i>נתוני המודעה</button></span>`);
});
}
async function statsDialog(kind, id) {
let s; try { s = await Backend.listingStats(kind, id); } catch (e) { toast('לא הצלחנו לטעון את הנתונים'); return; }
const t = s.totals || {}, days = s.days || {}, hours = s.hours || {};
const dl = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); const k = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d); return [d.toLocaleDateString(LOCALE, { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric' }), +days[k] || 0]; });
const hl = [...Array(24)].map((_, h) => [h, +hours[h] || 0]), maxD = Math.max(1, ...dl.map(x => x[1])), maxH = Math.max(1, ...hl.map(x => x[1]));
const top = hl.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => `${String(x[0]).padStart(2, '0')}:00–${String((x[0] + 1) % 24).padStart(2, '0')}:00`);
const bars = (list, max, cls) => `<div class="st-bars ${cls}">${list.map(([l, v]) => `<span title="${l}: ${v}"><i style="height:${Math.round(v / max * 100)}%"></i><small>${l}</small></span>`).join('')}</div>`;
openDlg('html', { kind: 'stats', html: `<h3 id="dlgTitle"><i class="ti ti-chart-bar"></i> נתוני המודעה</h3>
<div class="st-tot"><div><b class="num">${nf.format(+t.view || 0)}</b><span>צפיות</span></div><div><b class="num">${nf.format(+t.phone || 0)}</b><span>הצגות טלפון</span></div><div><b class="num">${nf.format(+t.msg || 0)}</b><span>פניות בצ׳אט</span></div></div>
<h4>צפיות ב-30 הימים האחרונים</h4>${viewsSvg(days)}
<h4>באיזו שעה צופים (30 יום)</h4>${bars(hl.map(([h, v]) => [h, v]), maxH, 'st-hours')}
<p class="sm">${top.length ? `השעות עם הכי הרבה צפיות: <b>${top.join(', ')}</b>. כדאי להקפיץ קצת לפני.` : 'עוד אין צפיות. הנתונים מתחילים להיספר מהיום.'}</p>
<p class="sm tc-note">צפייה נספרת פעם אחת לכל גולש בכל ביקור. הצפיות שלך לא נספרות. לא נשמר מי צפה — רק כמה.</p>` });
}
document.addEventListener('click', async e => {
const b = e.target.closest('[data-bump]'), a = e.target.closest('[data-autobump]'), s = e.target.closest('[data-stats]');
if (!b && !a && !s) return;
const root = $('#accountRoot');
if (s) { const [k, id] = s.dataset.stats.split(':'); statsDialog(k, id); return; }
try {
if (b) { b.disabled = true; const [k, id] = b.dataset.bump.split(':'); const r = await Backend.bump(k, id); toast(r.how === 'credit' ? `המודעה הוקפצה. נשארו ${r.credits} הקפצות בחבילה.` : 'המודעה הוקפצה לראש הרשימה'); }
if (a) { const [k, id, on] = a.dataset.autobump.split(':'); await Backend.setAutoBump(k, id, on === '1'); toast(on === '1' ? 'הקפצה אוטומטית הופעלה: כל 4 שעות, עד סוף המנוי' : 'ההקפצה האוטומטית נעצרה'); }
} catch (ex) {
const m = String(ex.message || ex); toast(/too_soon/.test(m) ? 'אפשר להקפיץ פעם ב-4 שעות' : /no_bumps/.test(m) ? 'נגמרו ההקפצות. אפשר לקנות חבילת הקפצות או מנוי.' : /premium_only/.test(m) ? 'הקפצה אוטומטית — רק במנוי' : 'הפעולה נכשלה, נסו שוב');
}
if (typeof loadUserListings === 'function') loadUserListings(); if (typeof loadUserCars === 'function') loadUserCars();
if (root) renderBumpUI(root);
});
document.addEventListener('click', async e => {
const b = e.target.closest('[data-adm-bumps]'); if (!b) return;
const [id, cur] = b.dataset.admBumps.split(':'), v = prompt('כמה הקפצות יהיו למשתמש בחבילה? (המספר הכולל)', cur || '10');
if (v == null || !/^\d+$/.test(v.trim())) return;
try { await Backend.setUser(id, { bump_credits: +v }); toast('עודכן'); b.textContent = `הקפצות: ${+v}`; b.dataset.admBumps = `${id}:${+v}`; } catch (ex) { toast('העדכון נכשל'); }
});
(() => {
const bar = $('.mbar'); if (!bar || !IS_APP) return;   // באתר בדפדפן אין סרגל תחתון — רק באפליקציה (אריאל 20.12.2026)
const root = document.documentElement, body = document.body, vv = window.visualViewport;
const pub = $('.mb-pub-ic', bar);
const setH = () => {
const h = bar.offsetHeight; if (!h) return;
const up = pub ? Math.max(0, bar.getBoundingClientRect().top - pub.getBoundingClientRect().top) : 0;
root.style.setProperty('--mbar-h', Math.ceil(h + up + (parseFloat(getComputedStyle(bar).bottom) || 0)) + 'px');
};
if (window.ResizeObserver) new ResizeObserver(setH).observe(bar, { box: 'border-box' });
window.addEventListener('resize', setH);   // סיבוב המסך משנה את אזור הבית (ריפוד) — לא תמיד מדווח ב-ResizeObserver
setH();
let hidden = false, last = Math.max(0, window.scrollY), ref = last, ticking = false, resync = null;
const hide = h => { hidden = h; body.classList.toggle('mb-hide', h); };
const show = () => { last = ref = Math.max(0, window.scrollY); hide(false); };
const onScroll = () => {
ticking = false;
const max = Math.max(0, root.scrollHeight - window.innerHeight);
const y = Math.min(Math.max(window.scrollY, 0), max), prev = last, jump = Math.abs(y - prev) > 300;   // בלי קפיצת הגומי של אייפון מעבר לקצוות
last = y;
if (resync && body.classList.contains('mb-typing')) resync();   // המקלדת נסגרה בלי שהשדה איבד פוקוס — בודקים שוב בגלילה
if (y < 60 || y > max - 4) { ref = y; if (hidden) hide(false); return; }   // בראש העמוד ובסופו — מוצג
if (jump) { ref = y; if (hidden && y < prev) hide(false); return; }
if (hidden) { if (y > ref) ref = y; else if (ref - y > 6) { ref = y; hide(false); } }
else if (y < ref) ref = y;
else if (y - ref > 30) { ref = y; hide(true); }
};
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
window.addEventListener('hashchange', show);
document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('.mbar')) show(); });   // ניווט במקלדת
if (!vv) return;
const TEXT = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=color]):not([type=image]),textarea,[contenteditable]:not([contenteditable=false])';
let base = 0, bw = 0;
const sync = () => {
const a = document.activeElement;
const typing = !!(a && a !== body && a.matches && a.matches(TEXT));
const h = vv.height * vv.scale;   // בזום בלבד הערך לא משתנה
if (window.innerWidth !== bw) { bw = window.innerWidth; base = h; }   // סיבוב מסך — מודדים מחדש
if (!typing) base = Math.max(base, h);
const kb = Math.max(base, window.innerHeight) - h > 150;
body.classList.toggle('mb-typing', typing && kb);
};
resync = sync;
vv.addEventListener('resize', sync);
document.addEventListener('focusin', sync);
document.addEventListener('focusout', () => setTimeout(sync, 0));
sync();
})();
(() => {
const box = $('#navMore'); if (!box) return; const btn = $('.nav-more-btn', box);
const set = o => { box.classList.toggle('open', o); btn.setAttribute('aria-expanded', String(o)); };
btn.addEventListener('click', e => { e.stopPropagation(); set(!box.classList.contains('open')); });
document.addEventListener('click', e => { if (!box.contains(e.target) || e.target.closest('.nav-more-list a, .nav-more-list button')) set(false); });
box.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) { set(false); btn.focus(); } });
box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) set(false); });
})();
(() => {
const hdr = $('.hdr'), nav = $('#nav'); if (!hdr || !nav || !window.ResizeObserver) return;
const root = document.documentElement, small = matchMedia('(max-width:1180px)');
const PH = ['hdr-s0', 'hdr-s1', 'hdr-s2'];
let pending = false, closing = 0;
const over = () => {
const r = hdr.getBoundingClientRect();
return [...hdr.children].some(e => { if (getComputedStyle(e).position === 'fixed') return false; const b = e.getBoundingClientRect(); return b.width > 0 && (b.left < r.left - 1 || b.right > r.right + 1); });
};
const step = (a, b) => { if (over()) { root.classList.add(a); if (over()) root.classList.replace(a, b); } };
const fit = () => {
if (nav.classList.contains('open') || closing) { pending = true; return; }
pending = false;
if (small.matches) {                                            // ☰ כבר מה-CSS; רק כפתורי הכותרת מצטמצמים
root.classList.remove('nav-tight', 'nav-fold', ...PH);
for (const c of PH) { if (!over()) break; root.classList.add(c); }
return;
}
root.classList.remove(...PH);
nav.style.transition = 'none';                                  // בלי אנימציית התפריט בזמן ההחלפה
root.classList.remove('nav-tight', 'nav-fold'); step('nav-tight', 'nav-fold');
void nav.offsetWidth; nav.style.transition = '';
};
const ro = new ResizeObserver(fit);
[hdr, nav, $('.hdr-actions', hdr), $('.logo', hdr)].forEach(e => e && ro.observe(e));
new MutationObserver(() => {
if (nav.classList.contains('open')) return;
clearTimeout(closing); closing = setTimeout(() => { closing = 0; if (pending) fit(); }, 450);
}).observe(nav, { attributes: true, attributeFilter: ['class'] });
})();
const PUB = { dirty: false, step: 0, max: 0, form: null, draftKey: null, kind: 'home' };
const pubDlg = (() => {
const d = document.createElement('dialog'); d.id = 'pubDlg'; d.className = 'pub-dlg'; d.setAttribute('aria-labelledby', 'pubTitle');
d.innerHTML = `<div class="pub-sheet"><header class="pub-head"><span class="pub-grab" aria-hidden="true"></span>
<div class="pub-hrow"><h2 id="pubTitle"></h2><button type="button" class="x" data-pub-close aria-label="סגירה"><i class="ti ti-x"></i></button></div>
<div class="pub-prog"><div class="pub-bar" aria-hidden="true"><i></i></div><span class="pub-stepname" aria-live="polite"></span></div></header>
<div class="pub-main"><ol class="pub-side" aria-label="שלבי הפרסום"></ol><div class="pub-body" id="pubBody"></div></div></div>`;
document.body.appendChild(d);
d.addEventListener('cancel', e => { e.preventDefault(); pubTryClose(); });   // Esc
d.addEventListener('click', e => {
if (e.target === d || e.target.closest('[data-pub-close]')) { pubTryClose(); return; }
if (e.target.closest('[data-pub-next]')) { pubGo(PUB.step + 1); return; }
if (e.target.closest('[data-pub-back]')) { pubGo(PUB.step - 1, true); return; }
const s = e.target.closest('[data-pub-goto]'); if (s) { pubGo(+s.dataset.pubGoto, true); return; }
if (e.target.closest('[data-pub-reset]')) { pubDraftClear(PUB.draftKey); PUB.dirty = false; (PUB.kind === 'car' ? openCarEditor : openEditor)(); return; }
if (e.target.closest('[data-pub-view]')) { pubClose(); goTo('account'); }
});
const sheet = d.firstElementChild, head = d.querySelector('.pub-head'); let y0 = null, dy = 0;
head.addEventListener('touchstart', e => { if (e.target.closest('button')) return; y0 = e.touches[0].clientY; dy = 0; sheet.style.transition = 'none'; }, { passive: true });
head.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
head.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 110) pubTryClose(); });
return d;
})();
function pubOpen(title, kind) {
PUB.kind = kind; PUB.dirty = false; PUB.step = 0; PUB.max = 0; PUB.form = null;
$('#pubTitle').textContent = title; $('.pub-side', pubDlg).innerHTML = ''; $('.pub-prog', pubDlg).hidden = false;
const body = $('#pubBody'); body.innerHTML = '';
if (!pubDlg.open) pubDlg.showModal();
return body;
}
function pubClose() { if (pubDlg.open) pubDlg.close(); $('#pubBody').innerHTML = ''; PUB.form = null; if (LOC.map) { LOC.map.remove(); LOC.map = null; } }
function pubTryClose() {
if (PUB.form && PUB.dirty) {
const q = PUB.draftKey ? 'לסגור את הטופס? מה שמילאתם נשמר כטיוטה, ואפשר להמשיך מאותה נקודה.' : 'לסגור בלי לשמור את השינויים?';
if (!confirm(q)) return;
}
pubClose();
}
function pubSteps(f, o = {}) {
PUB.form = f; PUB.draftKey = o.draftKey || null;
const steps = $$('.pub-step', f);
$('.pub-side', pubDlg).innerHTML = steps.map((s, i) => `<li><button type="button" data-pub-goto="${i}">${i + 1}. ${escH(s.dataset.title)}</button></li>`).join('');
f.addEventListener('input', () => { PUB.dirty = true; }); f.addEventListener('change', () => { PUB.dirty = true; });
pubGo(0, true);
}
function pubStepOk(sec) {   // בדיקת חובה רק לשדות שבשלב הנוכחי
for (const el of $$('input,select,textarea', sec)) {
if (!el.willValidate || el.closest('[hidden]')) continue;
if (!el.checkValidity()) { el.setAttribute('aria-invalid', 'true'); el.reportValidity(); el.focus(); return false; }
}
return true;
}
function pubGo(n, free) {
const f = PUB.form; if (!f) return; const steps = $$('.pub-step', f); n = Math.max(0, Math.min(steps.length - 1, n));
if (n > PUB.step && !free) { if (!pubStepOk(steps[PUB.step])) return; }
if (n > PUB.max + (free ? 0 : 1)) n = PUB.max;   // אי אפשר לדלג קדימה על שלב שלא עברו
PUB.step = n; PUB.max = Math.max(PUB.max, n);
steps.forEach((s, i) => { s.hidden = i !== n; });
const last = n === steps.length - 1;
$('[data-pub-back]', f).hidden = n === 0; $('[data-pub-next]', f).hidden = last; $('.pub-submit', f).hidden = !last;
$('.pub-bar i', pubDlg).style.width = `${Math.round((n + 1) / steps.length * 100)}%`;
$('.pub-stepname', pubDlg).textContent = `שלב ${n + 1} מתוך ${steps.length}: ${steps[n].dataset.title}`;
$$('.pub-side button', pubDlg).forEach((b, i) => { b.setAttribute('aria-current', i === n ? 'step' : 'false'); b.disabled = i > PUB.max; b.classList.toggle('done', i < PUB.max); });
$('#pubBody').scrollTop = 0;
if (LOC.map && $('#locMap', steps[n])) setTimeout(() => { LOC.map.invalidateSize(); if (LOC.mk) LOC.map.setView(LOC.mk.getLatLng(), LOC.map.getZoom(), { animate: false }); }, 30);
if (last) pubPreview(f);
const h = $('h3, legend, input, select', steps[n]); if (h && h.matches('h3, legend')) h.setAttribute('tabindex', '-1');
}
function pubShowField(el) { const s = el && el.closest('.pub-step'); if (!s || !PUB.form) return; const i = $$('.pub-step', PUB.form).indexOf(s); if (i >= 0 && i !== PUB.step) pubGo(i, true); }
function pubFootHTML(submitLabel) {
return `<p class="pub-del-note">מ-31.12.2026 כל מודעה מוצגת 30 יום מהשליחה הראשונה, ואז נמחקת לגמרי עם התמונות והנתונים. עריכה לא מאריכה את התקופה.</p><div class="form-err" role="alert" hidden></div>
<div class="pub-foot"><button type="button" class="btn btn-line" data-pub-back><i class="ti ti-arrow-right"></i>חזרה</button>
<button type="button" class="btn btn-primary" data-pub-next>המשך<i class="ti ti-arrow-left"></i></button>
<button type="submit" class="btn btn-primary pub-submit"><i class="ti ti-send"></i>${submitLabel}</button></div>`;
}
async function pubPreview(f) {
const box = $('.pub-preview', f); if (!box) return;
const ph = ACC.newPhotos[0] ? URL.createObjectURL(ACC.newPhotos[0]) : ACC.keptPhotos[0] ? await demoPhotoUrl(ACC.keptPhotos[0]) : '';
const price = +f.price.value || 0; let title, sub, meta, tags = [];
if (PUB.kind === 'car') {
title = `${f.make.value.trim()} ${f.model.value.trim()}`.trim() || 'הרכב שלך'; sub = f.city.value.trim();
const hand = (f.querySelector('[name=hand]:checked') || {}).value;
meta = [f.year.value, f.km.value ? nf.format(+f.km.value) + ' ק״מ' : '', hand != null ? (+hand === 0 ? 'חדש' : handTxt(+hand)) : ''].filter(Boolean);
} else {
const m = (f.querySelector('[name=mode]:checked') || {}).value, rent = m === 'rent' || (m === 'commercial' && f.sub.value === 'rent');
title = f.street.value.trim() || 'הנכס שלך'; sub = f.citySel.value === '__other' ? f.cityOther.value.trim() : f.citySel.value;
meta = [f.rooms.value && !$('.f-rooms', f).hidden ? f.rooms.value + ' חד׳' : '', f.sqm.value ? f.sqm.value + ' מ״ר' : '', f.floor.value !== '' ? 'קומה ' + f.floor.value : ''].filter(Boolean);
tags = $$('[name=tags]:checked', f).map(i => i.value);
box.dataset.rent = rent ? '1' : '';
}
const pTxt = !price ? '—' : box.dataset.rent ? `${fmtPrice(price)} לחודש` : short(price);
box.innerHTML = `<span class="pub-pv-lab">כך תיראה המודעה</span><div class="pub-pv">${ph ? `<img src="${escH(ph)}" alt="">` : `<div class="pub-pv-noph"><i class="ti ${PUB.kind === 'car' ? 'ti-car' : 'ti-photo'}"></i></div>`}
<div><b class="pub-pv-price">${pTxt}</b><b>${escH(title)}</b><span>${escH(sub || '')}</span><small>${meta.map(escH).join(' · ')}</small>
${tags.length ? `<div class="pub-pv-tags">${tags.slice(0, 5).map(tagHTML).join('')}</div>` : ''}</div></div>`;
}
function pubPpm(f) {
const out = $('.pub-ppm', f); if (!out) return;
const upd = () => { const p = +f.price.value, s = +f.sqm.value, m = (f.querySelector('[name=mode]:checked') || {}).value, rent = m === 'rent' || (m === 'commercial' && f.sub.value === 'rent');
out.textContent = p > 0 && s > 0 ? `${fmtPrice(Math.round(p / s))} ${rent ? 'למ״ר לחודש' : 'למ״ר'} (לפי ${nf.format(s)} מ״ר)` : s > 0 ? '' : 'אם תמלאו שטח בשלב "פרטים", נחשב כאן מחיר למ״ר.'; };
f.addEventListener('input', e => { if (['price', 'sqm'].includes(e.target.name)) upd(); }); f.addEventListener('change', upd); upd();
}
function pubRooms(f) {
const sel = f.rooms, box = $('.pub-rooms', f); if (!sel || !box) return;
const draw = () => { const v = +sel.value || 0, base = v >= 5 ? 5 : Math.floor(v), half = v % 1 !== 0;
$$('[data-rb]', box).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.rb === base)));
$('[data-rhalf]', box).setAttribute('aria-pressed', String(half && v < 5)); $('[data-rhalf]', box).disabled = !base || base >= 5;
sel.closest('label').hidden = base < 5; };
box.addEventListener('click', e => {
const b = e.target.closest('[data-rb]'), h = e.target.closest('[data-rhalf]'); if (!b && !h) return;
const v = +sel.value || 0;
if (b) { const n = +b.dataset.rb; sel.value = n === 5 ? (v >= 5 ? String(v) : '5') : String(n + (v % 1 && v < 5 ? 0.5 : 0)); }
else if (v && v < 5) sel.value = String(v % 1 ? Math.floor(v) : v + 0.5);
sel.dispatchEvent(new Event('change', { bubbles: true })); draw();
});
sel.addEventListener('change', draw); draw();
}
const pubDraftK = k => 'nadlanplus_draft_' + k;
function pubDraftLoad(k) { try { const d = JSON.parse(localStorage.getItem(pubDraftK(k)) || 'null'); return d && d.v ? d : null; } catch (e) { return null; } }
function pubDraftClear(k) { if (k) try { localStorage.removeItem(pubDraftK(k)); } catch (e) { /* אין אחסון */ } }
function pubDraftWatch(f, k, extra) {
let t = 0;
const save = () => { clearTimeout(t); t = setTimeout(() => {
if (PUB.form !== f) return;   // נשלח או נסגר — לא שומרים שוב
const v = {};
for (const el of f.elements) {
if (!el.name || el.type === 'file' || el.name === 'consent') continue;
if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; }
else if (el.type === 'checkbox') { if (el.name === 'tags') { v.tags = v.tags || []; if (el.checked) v.tags.push(el.value); } else v[el.name] = el.checked; }
else v[el.name] = el.value;
}
try { localStorage.setItem(pubDraftK(k), JSON.stringify({ v, x: extra ? extra() : null, t: Date.now() })); } catch (e) { /* אין אחסון */ }
}, 350); };
f.addEventListener('input', save); f.addEventListener('change', save); f.addEventListener('click', e => { if (e.target.closest('#locMap')) setTimeout(save, 400); });
if (LOC.mk) LOC.mk.on('dragend', () => setTimeout(save, 400));
}
function pubDraftApply(f, d, sync) {
const set = (name, val) => { const els = $$(`[name="${name}"]`, f); for (const el of els) {
if (el.type === 'radio') el.checked = el.value === String(val);
else if (el.type === 'checkbox') el.checked = name === 'tags' ? (val || []).includes(el.value) : !!val;
else el.value = val; } };
if (d.v.mode != null) { set('mode', d.v.mode); sync && sync(); }
for (const [n, val] of Object.entries(d.v)) if (n !== 'mode') set(n, val);
sync && sync();
const note = document.createElement('p'); note.className = 'demo-note pub-draft-note';
note.innerHTML = '<i class="ti ti-device-floppy"></i><span>המשכנו מהטיוטה ששמרתם במכשיר.</span><button type="button" class="link-btn" data-pub-reset>התחלה מחדש</button>';
f.prepend(note); PUB.dirty = true;
}
function pubDone(kind) {
pubDraftClear(kind); PUB.form = null; PUB.dirty = false; $('.pub-side', pubDlg).innerHTML = ''; $('.pub-prog', pubDlg).hidden = true;
$('#pubTitle').textContent = 'המודעה נשלחה';
$('#pubBody').innerHTML = `<div class="pub-done"><span class="pub-done-ic"><i class="ti ti-circle-check"></i></span>
<h3>${kind === 'car' ? 'מודעת הרכב' : 'המודעה'} נשלחה לאישור</h3><p>אנחנו עוברים על כל מודעה לפני שהיא עולה לאוויר. נעדכן כשהיא תופיע באתר.</p><p class="pub-del-note">מ-31.12.2026 כל מודעה מוצגת 30 יום מהשליחה הראשונה, ואז נמחקת לגמרי עם התמונות והנתונים. עריכה לא מאריכה את התקופה.</p>
<div class="pub-done-btns"><button type="button" class="btn btn-primary" data-pub-view><i class="ti ti-eye"></i>צפה במודעה</button><button type="button" class="btn btn-line" data-pub-close>סגור</button></div></div>`;
if (curView === 'account') renderAccount();
}
const KIND_IC = [['דירת גן', 'ti-plant-2'], ['גג', 'ti-building-skyscraper'], ['פנטהאוז', 'ti-building-skyscraper'], ['דופלקס', 'ti-stairs'], ['טריפלקס', 'ti-stairs-up'], ['סטודיו', 'ti-armchair'],
['יחידת דיור', 'ti-door'], ['יחידת נופש', 'ti-beach'], ['קוטג', 'ti-home'], ['דו משפחתי', 'ti-home-2'], ['משק', 'ti-tractor'], ['מגרש', 'ti-map-2'], ['דיור מוגן', 'ti-heart-handshake'],
['בניין', 'ti-building-community'], ['מרתף', 'ti-stairs-down'], ['קבוצת רכישה', 'ti-users-group'], ['מחסן', 'ti-building-warehouse'], ['חניה', 'ti-parking'], ['חניון', 'ti-parking'],
['משרד', 'ti-briefcase'], ['חנות', 'ti-building-store'], ['אולם', 'ti-building-store'], ['קליניקה', 'ti-stethoscope'], ['תעשייה', 'ti-building-factory'], ['לוגיסטיקה', 'ti-truck'],
['עבודה משותף', 'ti-users'], ['מסעדה', 'ti-tools-kitchen-2'], ['מזון', 'ti-tools-kitchen-2'], ['מלון', 'ti-bed'], ['חקלאית', 'ti-plant'], ['יופי', 'ti-sparkles'], ['כושר', 'ti-barbell'],
['שירותים', 'ti-briefcase'], ['הסעות', 'ti-bus'], ['חינוך', 'ti-school'], ['אונליין', 'ti-world'], ['זכיינות', 'ti-building-store'], ['דירה', 'ti-building']];
function kindIcon(k) { const m = KIND_IC.find(([x]) => String(k).includes(x)); return m ? m[1] : 'ti-category'; }
const DEMO_MODE = CONFIG.demoMode !== false && !(location.hostname === 'localhost' && /[?&]nodemo\b/.test(location.search));   // ?nodemo = בדיקה מקומית בלבד
function applyDemoMode() {
document.documentElement.classList.toggle('no-demo', !DEMO_MODE);
renderSocials(); setTimeout(openFromAddress, 0);
if (DEMO_MODE) return;
$('#demoBar')?.remove();
for (const a of [LISTINGS, CAR_LISTINGS, SAMPLE_PROJECTS, SAMPLE_ABROAD, FC, CAR_PRICES]) a.length = 0;
for (let i = SAMPLE_ARTICLES.length - 1; i >= 0; i--) SAMPLE_ARTICLES.splice(i, 1);
PRJ.list.length = 0;   // עותק של פרויקטי הדוגמה (app23, app28): בלי זה הם היו מופיעים כשהשרת איטי או לא עונה
}
const SOCIAL_ORDER = [['facebook', 'פייסבוק'], ['instagram', 'אינסטגרם'], ['tiktok', 'טיקטוק'], ['youtube', 'יוטיוב'], ['linkedin', 'לינקדאין'], ['x', 'X'], ['whatsapp', 'וואטסאפ']];
function renderSocials() {
const box = $('#socials'); if (!box) return;
const items = SOCIAL_ORDER.filter(([k]) => /^https:\/\//.test(SOCIAL_LINKS[k] || ''));
box.hidden = !items.length;
box.innerHTML = items.map(([k, t]) => `<a href="${escH(SOCIAL_LINKS[k])}" target="_blank" rel="noopener" aria-label="${t} (נפתח בחלון חדש)"><i class="ti ti-brand-${k}" aria-hidden="true"></i></a>`).join('');
}
const HOME_TITLE = 'NexIL | דירות למכירה ולהשכרה בכל הארץ';
const DOC_KEYS = ['terms', 'privacy', 'security', 'access'];
function openFromAddress() {   // ?doc=privacy פותח את המסמך, ?open=contact את טופס יצירת הקשר
const q = new URLSearchParams(location.search), doc = q.get('doc'), op = q.get('open');
if (DOC_KEYS.includes(doc)) openDlg('legal', { k: doc });
else if (op === 'projectquote') setTimeout(() => { if (typeof openProjectQuote === 'function') openProjectQuote(); }, 300);
else if (['contact', 'publish', 'alert'].includes(op)) setTimeout(() => (op === 'publish' ? startPublish() : openDlg(op)), 300);
}
const URLD = { pushed: false, fromPop: false };
const urlKeyOf = kind => kind === 'car' ? 'car' : 'listing';
function urlWith(key, id) {
const q = new URLSearchParams(location.search); ['l', 'listing', 'car', 'prj', 'doc', 'open'].forEach(k => q.delete(k));
if (key) q.set(key, id); const s = q.toString(); return location.pathname + (s ? '?' + s : '') + location.hash;
}
function urlOpened(kind, id) {
const key = urlKeyOf(kind), q = new URLSearchParams(location.search);
if (q.get(key) === String(id)) { history.replaceState({ np: key, id }, '', urlWith(key, id)); return; }   // נפתח מקישור ישיר
if (history.state && history.state.np) history.replaceState({ np: key, id }, '', urlWith(key, id));   // מודעה אחרת מתוך מודעה
else { history.pushState({ np: key, id }, '', urlWith(key, id)); URLD.pushed = true; }
}
{
const _ol = openListing; openListing = function (id) { _ol(id); if (dlg.open && view && view.type === 'listing') urlOpened('l', id); };
const _oc = openCar; openCar = function (id) { _oc(id); if (dlg.open) urlOpened('car', id); };
}
function urlClosed() {   // נקרא מכל סגירה (X, רקע, Esc, קוד) — פעם אחת
if (URLD.fromPop) { URLD.fromPop = false; return; }
if (URLD.closing || !(history.state && history.state.np)) return;
if (URLD.pushed) { URLD.pushed = false; URLD.closing = true; history.back(); } else history.replaceState(null, '', urlWith(null));
}
{ const _close = dlg.close.bind(dlg); dlg.close = function (v) { const was = dlg.open; _close(v); if (was) urlClosed(); }; }
dlg.addEventListener('close', urlClosed);   // Esc / סגירה של הדפדפן
addEventListener('popstate', e => {
if (URLD.closing) { URLD.closing = false; return; }   // ה"אחורה" שעשינו בסגירה
const st = e.state;
if (dlg.open && !(st && st.np)) { URLD.fromPop = true; URLD.pushed = false; closeDlg(); return; }
if (st && st.np && !dlg.open) {   // "קדימה" חזרה למודעה
URLD.pushed = true;
if (st.np === 'car') { if (CAR_LISTINGS.some(x => String(x.id) === String(st.id))) { goTo('cars'); openCar(st.id); } }
else { const l = LISTINGS.find(x => String(x.id) === String(st.id)); if (l) openListing(l.id); }
}
});
const PH_RE = /_h\.(webp|jpg)(?=$|[?#])/;
const phUrl = (u, w) => (w >= 1600 || !PH_RE.test(String(u))) ? u : String(u).replace(PH_RE, (_, x) => `_h-${w}.${x}`);
const phAll = u => PH_RE.test(String(u)) ? [u, phUrl(u, 800), phUrl(u, 400), String(u).replace(PH_RE, '_h-800.jpg'), String(u).replace(PH_RE, '_h-400.jpg')].filter((v, i, a) => a.indexOf(v) === i) : [u];
const PH_ERR = ' data-err="hide"';
function phImg(u, kind, cls) {
const c = cls ? ` class="${cls}"` : '';
if (kind === 'main') return `<img${c} src="${escH(u)}" alt="" decoding="async" fetchpriority="high"${PH_ERR}>`;
const set = PH_RE.test(String(u)) ? ` srcset="${escH(phUrl(u, 400))} 400w, ${escH(phUrl(u, 800))} 800w" sizes="(max-width: 720px) 92vw, 360px"` : '';
return `<img${c} src="${escH(phUrl(u, 800))}"${set} alt="" loading="lazy" decoding="async"${PH_ERR}>`;
}
function phThumbs(list) {
if (!list || list.length < 2) return '';
return `<div class="car-gal-th ld-th">${list.map((p, i) => `<button type="button" data-ld-ph="${i}" data-full="${escH(p)}" aria-label="תמונה ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}><img src="${escH(phUrl(p, 400))}" alt="" loading="lazy"></button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
const b = e.target.closest('[data-ld-ph]'); if (!b) return;
const box = b.closest('.listing-dlg'), im = box && $('.ld-photo img.lp', box); if (!im) return;
im.style.display = ''; im.src = b.dataset.full; $$('[data-ld-ph]', box).forEach(x => x.toggleAttribute('aria-current', x === b));
});
function vidHTML(l) {
if (!l || !l.video) return '';
const poster = l.photos && l.photos[0] ? ` poster="${escH(phUrl(l.photos[0], 800))}"` : '';
return `<figure class="ld-vid"><video src="${escH(l.video)}"${poster} controls playsinline preload="none" aria-label="סרטון של המודעה"></video></figure>`;
}
function normHe(s) {
return String(s || '').toLowerCase().replace(/[׳'"״`.\-–()]/g, ' ').replace(/יי/g, 'י').replace(/וו/g, 'ו').replace(/\s+/g, ' ').trim();
}
const LISTS = { cities: null, makers: null, p: {} };
function loadList(kind) {
if (LISTS[kind]) return Promise.resolve(LISTS[kind]);
if (LISTS.p[kind]) return LISTS.p[kind];
const url = kind === 'cities' ? 'data/cities.json' : 'data/car_makers.json';
return (LISTS.p[kind] = fetch(url).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
if (kind === 'cities') {
const big = new Set([...d.cities.filter(c => c.c).map(c => c.n), ...Object.keys(CITY_CENTER)]);   // עיר / מועצה מקומית קודם
const names = new Set([...d.cities.map(c => c.n), ...Object.keys(CITY_CENTER)]);
LISTS.cities = [...names].map(n => ({ v: n, k: normHe(n), a: '', big: big.has(n) }));
} else {
LISTS.makers = d.makers.map(m => ({ v: m.he, sub: m.en && m.en !== m.he ? m.en : '', k: normHe(m.he + ' ' + m.en) }));
}
return LISTS[kind];
}).catch(() => {   // בלי רשת — מה שיש באתר
LISTS.p[kind] = null;
return kind === 'cities' ? Object.keys(CITY_CENTER).map(n => ({ v: n, k: normHe(n) })) : CAR_MAKES.map(n => ({ v: n, k: normHe(n) }));
}));
}
function itemAlt(it) {   // באנגלית/ערבית מוצאים גם לפי השם המתורגם — מחושב כשצריך, כי המילון יכול להגיע אחרי הרשימה
if (it.a || LANG === 'he') return it.a || '';
const t = I18N.get(it.v); return t ? (it.a = normHe(t)) : '';
}
function cityKnownName(v) {
const k = normHe(v); if (!k) return null;
const hit = (LISTS.cities || Object.keys(CITY_CENTER).map(n => ({ v: n, k: normHe(n) }))).find(c => c.k === k || itemAlt(c) === k);
return hit ? hit.v : null;
}
function acMatch(list, q, max = 8) {
const k = normHe(q); if (!k) return [];
const out = [];
for (const it of list) {
const rk = s => !s ? -1 : s.startsWith(k) ? 0 : (' ' + s).includes(' ' + k) ? 1 : s.includes(k) ? 2 : -1;
const r0 = rk(it.k), r1 = rk(itemAlt(it)), r = r0 < 0 ? r1 : r1 < 0 ? r0 : Math.min(r0, r1);
if (r >= 0) out.push([r, it]);
}
return out.sort((a, b) => a[0] - b[0] || (b[1].big ? 1 : 0) - (a[1].big ? 1 : 0) || a[1].v.length - b[1].v.length || a[1].v.localeCompare(b[1].v, 'he')).slice(0, max).map(x => x[1]);
}
let acSeq = 0;
const AC_COMM = ['קהילה דתית-לאומית', 'קהילה חרדית', 'חברה ערבית', 'קהילה חילונית', 'קהילה מעורבת', 'קהילה מסורתית', 'יישוב קהילתי', 'קיבוץ', 'מושב'];
function acSource(inp) {
const t = inp.dataset.ac;
if (t === 'maker') return loadList('makers');
if (t === 'comm') {
const form = inp.form, city = form && form.citySel ? form.citySel.value : '';
const hoods = [];
if (typeof COMMUNITY !== 'undefined') Object.values(COMMUNITY).forEach(c => (c.hoods[city] || []).forEach(h => hoods.push(h)));
return Promise.resolve([...hoods, ...AC_COMM].map(v => ({ v, k: normHe(v) })));
}
return loadList('cities');
}
function acAttach(inp) {
if (inp._ac) return; inp._ac = true;
const id = 'ac' + (++acSeq), ul = document.createElement('ul');
ul.id = id; ul.className = 'ac-list'; ul.setAttribute('role', 'listbox'); ul.hidden = true;
const host = inp.parentElement; host.classList.add('ac-host'); host.appendChild(ul);
inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
inp.setAttribute('aria-controls', id); inp.setAttribute('autocomplete', 'off'); inp.removeAttribute('list');
const tail = inp.dataset.ac === 'city-tail';
let items = [], cur = -1, tailFrom = 0;
const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); cur = -1; };
const mark = n => { cur = n; [...ul.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === n))); if (n >= 0) { inp.setAttribute('aria-activedescendant', id + '-' + n); ul.children[n].scrollIntoView({ block: 'nearest' }); } };
const pick = n => {
const it = items[n]; if (!it) return;
inp.value = tail ? (inp.value.slice(0, tailFrom) + it.v).replace(/\s+/g, ' ') : it.v;
close(); inp.setCustomValidity(''); inp._acSkip = true;
inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
};
const show = async () => {
if (inp._acSkip) { inp._acSkip = false; return; }
const list = await acSource(inp), val = inp.value;
let q = val; tailFrom = 0;
if (tail) {   // מנסים את 1–3 המילים האחרונות (בלי אותיות שימוש ב/ל/מ)
const words = val.split(/\s+/); items = [];
for (let n = Math.min(3, words.length); n >= 1 && !items.length; n--) {
let part = words.slice(-n).join(' '); const pre = /^[בלמ](?=[^\s]{2})/.test(part) ? 1 : 0;
if (normHe(part).length < 2) continue;
let m = acMatch(list, part, 6);
if (!m.length && pre) { m = acMatch(list, part.slice(1), 6); part = part.slice(1); }
if (m.length) { items = m; tailFrom = val.length - part.length; }
}
} else items = normHe(q).length >= (inp.dataset.ac === 'comm' ? 0 : 1) ? acMatch(list, q) : [];
if (inp.dataset.ac === 'comm' && !normHe(q)) items = list.slice(0, 8);
if (!items.length || (items.length === 1 && items[0].v === val.slice(tailFrom))) { close(); return; }
ul.innerHTML = items.map((it, i) => `<li id="${id}-${i}" role="option" aria-selected="false" data-i="${i}">${escH(it.v)}${it.sub && it.sub !== (LANG === 'he' ? '' : I18N.get(it.v)) ? `<small dir="ltr">${escH(it.sub)}</small>` : ''}</li>`).join('');
ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); cur = -1;
};
inp.addEventListener('input', show);
inp.addEventListener('focus', () => { if (inp.dataset.ac === 'comm') show(); });
inp.addEventListener('keydown', e => {
if (ul.hidden) return;
if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(items.length - 1, cur + 1)); }
else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, cur - 1)); }
else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); e.stopPropagation(); pick(cur); }
else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
});
ul.addEventListener('mousedown', e => e.preventDefault());   // שלא יאבד פוקוס לפני הבחירה
ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) pick(+li.dataset.i); });
inp.addEventListener('blur', () => setTimeout(close, 120));
if (inp.dataset.ac === 'city' && inp.dataset.strict != null) {
const check = () => { const n = cityKnownName(inp.value); if (n && n !== inp.value) inp.value = n; inp.setCustomValidity(!inp.value.trim() || n ? '' : 'בחרו יישוב מהרשימה'); };
inp.addEventListener('change', check); loadList('cities').then(check);
}
}
document.addEventListener('focusin', e => { const t = e.target; if (t && t.matches && t.matches('input[data-ac]')) acAttach(t); });
{ const q2 = $('#q2'); if (q2) q2.dataset.ac = 'city-tail'; }   // #q כבר עם הצעות משלו (app1) — שם נוספו כל היישובים
const PG = { size: (location.hostname === 'localhost' && +new URLSearchParams(location.search).get('pgsize')) || 20, page: Math.max(1, parseInt(new URLSearchParams(location.search).get('p'), 10) || 1) };
Object.defineProperty(S, 'limit', {   // כל מקום שאיפס "ראה עוד" (S.limit = 6) מחזיר עכשיו לעמוד 1
configurable: true,
get() { return PG.page * PG.size; },
set() { const ev = window.event; if (!ev || !ev.isTrusted) return;   // רק פעולה של הגולש (בטעינה שומרים את העמוד מהכתובת)
if (PG.page !== 1) { PG.page = 1; pgUrl(false); } }
});
function pgUrl(push) {
const q = new URLSearchParams(location.search);
if (PG.page > 1) q.set('p', PG.page); else q.delete('p');
const s = q.toString(), url = location.pathname + (s ? '?' + s : '') + location.hash;
if (push) history.pushState({ pg: PG.page }, '', url); else history.replaceState(history.state, '', url);
}
function pagerHTML(total, p) {
const pages = Math.ceil(total / PG.size); if (pages <= 1) return '';
const nums = [];
for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - p) <= 2) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
const b = (n, label, cls = '', dis = false) => `<button type="button" class="pg-b${cls}" data-pg="${n}"${dis ? ' disabled' : ''}${n === p && !cls ? ' aria-current="page"' : ''} aria-label="${label}">${cls ? `<i class="ti ${cls === ' pg-prev' ? 'ti-chevron-right' : 'ti-chevron-left'}" aria-hidden="true"></i><span>${cls === ' pg-prev' ? 'הקודם' : 'הבא'}</span>` : n}</button>`;
return `<nav class="pager" aria-label="עמודי תוצאות">${b(p - 1, 'העמוד הקודם', ' pg-prev', p <= 1)}${nums.map(n => n === '…' ? '<span class="pg-gap" aria-hidden="true">…</span>' : b(n, 'עמוד ' + n)).join('')}${b(p + 1, 'העמוד הבא', ' pg-next', p >= pages)}</nav>`;
}
{
const _rg = renderGrid;
renderGrid = function () {
_rg();
const g = $('#grid'); if (!g) return;
let list = filtered(); if (S.favOnly) list = list.filter(l => S.fav.has(l.id)); if (typeof invModeOk === 'function') list = list.filter(invModeOk);
const pages = Math.max(1, Math.ceil(list.length / PG.size)), p = Math.min(PG.page, pages);   // לא משנים את הכתובת: הנתונים אולי עוד נטענים
const cards = $$(':scope > article', g), from = (p - 1) * PG.size;
cards.forEach((c, i) => { if (i < from || i >= from + PG.size) c.remove(); });
const rc = $('#resCount'); if (rc && list.length > PG.size) rc.innerHTML = rc.innerHTML.replace(/ ?<span>\(מוצגים[^<]*<\/span>/, '') + ` <span>(עמוד ${p} מתוך ${pages})</span>`;
const mb = $('#moreBtn'); if (mb) mb.hidden = true;
let pg = $('#pager'); if (!pg) { pg = document.createElement('div'); pg.id = 'pager'; (mb ? mb.parentElement : g).after(pg); }
pg.innerHTML = pagerHTML(list.length, p);
};
document.addEventListener('click', e => {
const b = e.target.closest('#pager [data-pg]'); if (!b || b.disabled) return;
PG.page = +b.dataset.pg; pgUrl(true); renderGrid();
const top = $('#resCount') || $('#grid'); if (top) top.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
addEventListener('popstate', () => {
const n = Math.max(1, parseInt(new URLSearchParams(location.search).get('p'), 10) || 1);
if (n !== PG.page) { PG.page = n; renderGrid(); }
});
}
RL.f.home.kind = ''; RL.f.car.fuel = '';
const REEL_KINDS = { home: ['דירה', 'דירת גן', 'גג / פנטהאוז', 'בית פרטי / קוטג׳', 'דו משפחתי', 'מגרש'], com: ['__com', 'משרד'] };
function reelKindOk(l, k) {
if (!k) return true;
if (k === '__com') return nonRes(l.mode);
return kindOf(l) === k;
}
const ITEM_DAYS = 30;
const EXPIRY_START = Date.parse('2026-12-31T00:00:00+02:00');   // המחיקה האוטומטית מתחילה רק ב-31.12.2026 (שעון ישראל)
const itemDaysLeft = x => { const t = Date.parse(x.created_at || x.updated_at || ''); if (isNaN(t)) return ITEM_DAYS; return Math.max(0, Math.ceil((Math.max(t + ITEM_DAYS * 864e5, EXPIRY_START) - Date.now()) / 864e5)); };
const ilDay = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d);   // YYYY-MM-DD לפי שעון ישראל
Object.assign(Live, {
async itemsSummary() { const { data, error } = await this.sb.rpc('my_items_summary'); if (error) throw error; return data || []; },
async deleteListing(id) { const old = await this._oldRow('listings', id); const { error } = await this.sb.from('listings').delete().eq('id', id); if (error) throw error; await this._rmFiles(this._files(old)); },
async deleteCar(id) { const old = await this._oldRow('car_listings', id); const { error } = await this.sb.from('car_listings').delete().eq('id', id); if (error) throw error; await this._rmFiles(this._files(old)); }
});
Object.assign(Demo, {
async itemsSummary() {
const d = this.db(), out = [];
Object.entries(d.stats || {}).forEach(([k, rows]) => { const m = /^(home|car)(\d+)$/.exec(k); if (!m) return;
out.push({ kind: m[1], item_id: +m[2], views: rows.filter(r => r[1] === 'view').length, leads: rows.filter(r => r[1] === 'phone' || r[1] === 'msg').length }); });
return out;
},
async _rmDemo(it) { for (const k of it ? [...(it.photos || []), it.video, it.plan] : []) if (typeof k === 'string' && k.startsWith('idb:')) await DemoDB.photos.del(k).catch(() => {}); },
async deleteListing(id) { const d = this.db(), it = d.listings.find(x => x.id === id); d.listings = d.listings.filter(x => x.id !== id); if (d.stats) delete d.stats['home' + id]; d.offers = (d.offers || []).filter(o => !(o.kind === 'home' && o.item_id === id)); this.save(d); await this._rmDemo(it); },
async deleteCar(id) { const d = this.db(), it = (d.cars || []).find(x => x.id === id); d.cars = (d.cars || []).filter(x => x.id !== id); if (d.stats) delete d.stats['car' + id]; d.offers = (d.offers || []).filter(o => !(o.kind === 'car' && o.item_id === id)); this.save(d); await this._rmDemo(it); }
});
async function renderItemMeta(root) {
if (!root || !Backend.user()) return;
const [homes, cars, sum] = await Promise.all([Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : [], Backend.itemsSummary().catch(() => null)]);
const by = {}; (sum || []).forEach(s => { by[s.kind + s.item_id] = s; });
[...homes.map(x => ['home', x]), ...cars.map(x => ['car', x])].forEach(([kind, x]) => {
const row = $(`.acc-row[data-${kind === 'car' ? 'cid' : 'lid'}="${x.id}"]`, root); if (!row) return;
const main = $('.acc-main', row), btns = $('.acc-btns', row);
$$('.it-meta', row).forEach(e => e.remove());
const left = itemDaysLeft(x), s = by[kind + x.id] || { views: 0, leads: 0 }, low = left <= 5;
main.insertAdjacentHTML('beforeend', `<div class="it-meta">
<span class="it-days${low ? ' low' : ''}" title="מ-31.12.2026 מודעה נמחקת אוטומטית ${ITEM_DAYS} יום אחרי שפורסמה"><i class="ti ti-hourglass"></i>${left === 1 ? 'נשאר יום אחד' : left ? `נשארו <b class="num">${left}</b> ימים מתוך ${ITEM_DAYS}` : 'נמחקת הלילה'}
<i class="it-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(left / ITEM_DAYS * 100))}%"></i></i></span>
${sum ? `<span><i class="ti ti-eye"></i><b class="num">${nf.format(+s.views || 0)}</b> צפיות</span><span><i class="ti ti-message-circle"></i><b class="num">${nf.format(+s.leads || 0)}</b> פניות</span>` : ''}</div>`);
if (btns && !$('[data-del-item]', btns)) btns.insertAdjacentHTML('beforeend', `<button class="tl it-del" data-del-item="${kind}:${x.id}"><i class="ti ti-trash"></i>מחיקה</button>`);
});
}
const _renderBumpUI6 = renderBumpUI;
renderBumpUI = async function (root) { try { await _renderBumpUI6(root); } finally { await renderItemMeta(root); } };
document.addEventListener('click', async e => {
const b = e.target.closest('[data-del-item]'); if (!b) return;
const [kind, id] = b.dataset.delItem.split(':');
if (!confirm('למחוק את המודעה לצמיתות?\nהמודעה, התמונות והנתונים שלה יימחקו, ואי אפשר לשחזר אותם.')) return;
b.disabled = true;
try { await (kind === 'car' ? Backend.deleteCar(+id) : Backend.deleteListing(+id)); toast('המודעה נמחקה'); renderAccount(); if (kind === 'car' ? typeof loadUserCars === 'function' : typeof loadUserListings === 'function') await (kind === 'car' ? loadUserCars : loadUserListings)(); }
catch (ex) { b.disabled = false; toast(/blocked/.test(String(ex && ex.message)) ? 'החשבון חסום. לפרטים צרו קשר.' : 'המחיקה לא הצליחה. נסו שוב בעוד רגע.'); }
});
function viewsSvg(days) {
const pts = [...Array(30)].map((_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5); return [d, +days[ilDay(d)] || 0]; });
const W = 300, H = 110, P = 6, max = Math.max(1, ...pts.map(p => p[1])), x = i => W - P - i * (W - 2 * P) / 29, y = v => H - 18 - v / max * (H - 30);
const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
const lbl = i => pts[i][0].toLocaleDateString(LOCALE, { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric' });
return `<svg class="st-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="צפיות ב-30 הימים האחרונים, הכי הרבה ביום: ${max}">
<line x1="${P}" x2="${W - P}" y1="${H - 18}" y2="${H - 18}" class="st-ax"/>
<path d="${line}L${x(29)},${H - 18}L${x(0)},${H - 18}Z" class="st-area"/><path d="${line}" class="st-line"/>
${pts.map((p, i) => p[1] ? `<circle cx="${x(i).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="2.4" class="st-dot"><title>${lbl(i)}: ${p[1]}</title></circle>` : '').join('')}
<text x="${x(29)}" y="${H - 4}" text-anchor="start">היום</text><text x="${x(14)}" y="${H - 4}" text-anchor="middle">${lbl(14)}</text><text x="${x(0)}" y="${H - 4}" text-anchor="end">${lbl(0)}</text>
<text x="${P}" y="10" text-anchor="start">${max}</text></svg>`;
}
(function siteNotice() {
const b = document.querySelector('.site-note-x'); if (!b) return;
b.onclick = () => { document.documentElement.classList.remove('note-on'); try { localStorage.setItem('nadlanplus_notice_t32', '1'); } catch (e) {} };
})();
const REVIEW_ROLES = ['broker', 'developer', 'dealer'];
const RV_MAX = 600;
const RV_STATUS = { pending: 'ממתינה לאישור', approved: 'מפורסמת', rejected: 'נדחתה' };
const ilMonth = t => ilDay(new Date(t)).slice(0, 7) + '-01';
const monthTxt = m => { if (!m) return ''; const d = new Date(String(m).slice(0, 10) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const starsWord = n => n === 1 ? 'כוכב אחד' : `${n} כוכבים`;
function starsHTML(v, cls = '') {
const h = Math.round((+v || 0) * 2) / 2;
return `<span class="rv-st ${cls}" role="img" aria-label="${String(+v || 0).replace(/\.0$/, '')} מתוך 5 כוכבים">${[1, 2, 3, 4, 5].map(i => `<i class="ti ${i <= h ? 'ti-star-filled on' : i - .5 === h ? 'ti-star-half-filled on' : 'ti-star'}" aria-hidden="true"></i>`).join('')}</span>`;
}
const saleKind = s => s.prop_kind || 'נכס';
const saleLine = s => [s.rooms ? `${+s.rooms} חד׳` : '', s.sqm ? `${nf.format(s.sqm)} מ״ר` : ''].filter(Boolean).join(' · ');
const saleWhere = s => [s.hood, s.city].filter(Boolean).join(', ');
const saleInner = s => `<b>${escH(saleKind(s))}</b>${saleLine(s) ? `<span>${saleLine(s)}</span>` : ''}${saleWhere(s) ? `<span>${escH(saleWhere(s))}</span>` : ''}<span class="tag ag-out">${s.outcome === 'rented' ? 'הושכר' : 'נמכר'} · ${monthTxt(s.month || s.deal_month)}</span>`;
Object.assign(Live, {
async agencyExtras(slug) { const { data, error } = await this.sb.rpc('agency_extras', { p_slug: slug }); if (error) throw error; return data; },
async saveReview(agentId, r) {
const row = { stars: +r.stars, body: String(r.body || '').trim().slice(0, RV_MAX) || null, show_name: !!r.show_name };
const { data: old, error: e1 } = await this.sb.from('agency_reviews').select('id').eq('agent_id', agentId).eq('author_id', this.session.user.id).maybeSingle(); if (e1) throw e1;
const { error } = old ? await this.sb.from('agency_reviews').update(row).eq('id', old.id) : await this.sb.from('agency_reviews').insert({ ...row, agent_id: agentId });
if (error) throw error;
},
async deleteReview(id) { const { error } = await this.sb.from('agency_reviews').delete().eq('id', id); if (error) throw error; },
async flagReview(id, reason) { const { error } = await this.sb.rpc('flag_review', { p_id: +id, p_reason: String(reason || '').slice(0, 300) }); if (error) throw error; },
async markSold(id, outcome) {
const old = await this._oldRow('listings', id);
const { data, error } = await this.sb.rpc('mark_listing_sold', { p_id: +id, p_outcome: outcome }); if (error) throw error;
try { await this._takeDown('listings', id, old); await this._rmFiles(this._files(old)); } catch (e) { console.warn('ניקוי אחרי סימון', e); }   // כמו "הורדה": הקבצים נמחקים וגם הכתובות שלהם. המודעה כבר ירדה, לכן כישלון כאן לא מבטל
return data;
},
async mySales() { const { data, error } = await this.sb.from('agency_sales').select('*').eq('owner_id', this.session.user.id).order('created_at', { ascending: false }).limit(200); if (error) throw error; return data || []; },
async deleteSale(id) { const { error } = await this.sb.from('agency_sales').delete().eq('id', id); if (error) throw error; },
async agencyCard(kind, id) { const { data, error } = await this.sb.rpc('agency_card', { p_kind: kind, p_id: +id }); if (error) throw error; return data || null; },
_rvSel: 'id, stars, body, show_name, status, reject_reason, flagged, flag_reason, created_at, updated_at, agent:profiles!agency_reviews_agent_id_fkey(full_name, company, store_slug), author:profiles!agency_reviews_author_id_fkey(full_name)',
async pendingReviews() { const { data, error } = await this.sb.from('agency_reviews').select(this._rvSel).eq('status', 'pending').order('updated_at').limit(200); if (error) throw error; return data || []; },
async flaggedReviews() { const { data, error } = await this.sb.from('agency_reviews').select(this._rvSel).eq('status', 'approved').eq('flagged', true).order('updated_at').limit(200); if (error) throw error; return data || []; },
async setReviewStatus(id, status, reason) { const { error } = await this.sb.from('agency_reviews').update({ status, reject_reason: status === 'rejected' ? (reason || null) : null, flagged: false, flag_reason: null }).eq('id', id); if (error) throw error; },
async unflagReview(id) { const { error } = await this.sb.from('agency_reviews').update({ flagged: false, flag_reason: null }).eq('id', id); if (error) throw error; }
});
const rvErr = (msg, code) => Object.assign(new Error(msg), { code });
Object.assign(Demo, {
_agent(d, key) { return d.users.find(u => u.id === key) || d.users.find(u => u.store_slug === key && BIZ_ROLES.includes(u.role)) || null; },
_canReview(d, me, agentId) {
if (!me || !agentId || me.id === agentId || me.blocked_at) return false;
const a = d.users.find(u => u.id === agentId); if (!a || !a.store_slug || !REVIEW_ROLES.includes(a.role) || a.blocked_at) return false;
const chat = (d.convs || []).some(c => c.buyer_id === me.id && c.seller_id === agentId && (d.msgs || []).some(m => m.conversation_id === c.id && m.sender_id === me.id));
return chat || (d.offers || []).some(o => o.buyer_id === me.id && o.seller_id === agentId);
},
async agencyExtras(slug) {
const d = this.db(), a = d.users.find(u => u.store_slug === slug && BIZ_ROLES.includes(u.role)); if (!a) return null;
const me = this.user(), all = d.reviews || [];
const ok = all.filter(r => r.agent_id === a.id && r.status === 'approved').sort((x, y) => y.created_at.localeCompare(x.created_at));
const mine = me && all.find(r => r.agent_id === a.id && r.author_id === me.id);
return {
since: ilMonth(a.created_at || Date.now()),
rating: { avg: ok.length ? Math.round(ok.reduce((s, r) => s + r.stars, 0) / ok.length * 10) / 10 : null, count: ok.length, dist: [1, 2, 3, 4, 5].map(n => ok.filter(r => r.stars === n).length) },
reviews: ok.slice(0, 50).map(r => ({ id: r.id, stars: r.stars, body: r.body, name: r.show_name ? (r.author_name || null) : null, month: ilMonth(r.created_at), mine: !!me && r.author_id === me.id, flagged: me && me.id === a.id ? !!r.flagged : null })),
sales: (d.sales || []).filter(s => s.owner_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at)).slice(0, 50)
.map(s => ({ id: s.id, outcome: s.outcome, prop_kind: s.prop_kind, city: s.city, hood: s.hood, rooms: s.rooms, sqm: s.sqm, month: s.deal_month })),
me: me ? { can_review: this._canReview(d, me, a.id), is_agent: a.id === me.id, agent_id: a.id,
my_review: mine ? { id: mine.id, stars: mine.stars, body: mine.body, show_name: mine.show_name, status: mine.status, reject_reason: mine.reject_reason } : null } : null
};
},
async saveReview(agentKey, r) {
const d = this.db(), me = this.user(); if (!me) throw rvErr('not signed in', '42501'); if (me.blocked_at) throw rvErr('blocked', '42501');
const a = this._agent(d, agentKey), stars = +r.stars, body = String(r.body || '').trim();
if (!a) throw rvErr('agency not found', 'P0002');
if (!(stars >= 1 && stars <= 5 && Number.isInteger(stars))) throw rvErr('bad stars', '23514');
if (body.length > RV_MAX) throw rvErr('too long', '23514');
d.reviews = d.reviews || []; const now = new Date().toISOString(), old = d.reviews.find(x => x.agent_id === a.id && x.author_id === me.id);
const patch = { stars, body: body || null, show_name: !!r.show_name, author_name: r.show_name ? (String(me.full_name || '').trim().split(/\s+/)[0].slice(0, 40) || null) : null, status: 'pending', reject_reason: null, flagged: false, flag_reason: null, updated_at: now };
if (old) Object.assign(old, patch);   // עריכה: חוזרת לבדיקה; המשרד, הכותב והתאריך לא משתנים
else { if (!this._canReview(d, me, a.id)) throw rvErr('new row violates row-level security policy', '42501'); d.reviews.push({ id: d.seq++, agent_id: a.id, author_id: me.id, created_at: now, ...patch }); }
this.save(d);
},
async deleteReview(id) { const d = this.db(), me = this.user(), r = (d.reviews || []).find(x => x.id === +id); if (!r || !me || (r.author_id !== me.id && me.role !== 'admin')) return; d.reviews = d.reviews.filter(x => x !== r); this.save(d); },
async flagReview(id, reason) {
const d = this.db(), me = this.user(), r = (d.reviews || []).find(x => x.id === +id);
if (!me || !r || r.agent_id !== me.id || r.status !== 'approved') throw rvErr('not allowed', '42501');
r.flagged = true; r.flag_reason = String(reason || '').trim().slice(0, 300) || null; this.save(d);   // נשארת מפורסמת עד החלטת המנהל
},
async markSold(id, outcome) {
const d = this.db(), me = this.user(); if (!me) throw rvErr('not signed in', '42501'); if (me.blocked_at) throw rvErr('blocked', '42501');
if (!BIZ_ROLES.includes(me.role)) throw rvErr('not allowed', '42501');
if (!['sold', 'rented'].includes(outcome)) throw rvErr('bad outcome', '22023');
const l = d.listings.find(x => x.id === +id && x.owner_id === me.id && x.status === 'approved'); if (!l) throw rvErr('listing not found', 'P0002');
d.sales = d.sales || []; const today = ilDay(new Date());
if (d.sales.filter(s => s.owner_id === me.id && ilDay(new Date(s.created_at)) === today).length >= 30) throw rvErr('too many', '54000');
const s = { id: d.seq++, owner_id: me.id, outcome, prop_kind: (l.kind || (['buy', 'rent'].includes(l.mode) ? 'דירה' : '')).slice(0, 30) || null, city: (l.city || '').slice(0, 40) || null, hood: (l.hood || '').slice(0, 60) || null,
rooms: l.rooms != null ? +l.rooms : null, sqm: l.sqm || null, deal_month: ilMonth(Date.now()), created_at: new Date().toISOString() };
d.sales.push(s); Object.assign(l, { status: 'removed', photos: [], video: null, plan: null }); l.updated_at = isoDay(Date.now()); this.save(d); return s.id;
},
async mySales() { const d = this.db(); return (d.sales || []).filter(s => s.owner_id === d.session).sort((a, b) => b.created_at.localeCompare(a.created_at)); },
async deleteSale(id) { const d = this.db(), me = this.user(); d.sales = (d.sales || []).filter(s => !(s.id === +id && me && (s.owner_id === me.id || me.role === 'admin'))); this.save(d); },
async agencyCard(kind, id) {
const d = this.db(), t = { home: d.listings, car: d.cars || [], project: d.projects || [] }[kind] || [], it = t.find(x => String(x.id) === String(id) && x.status === 'approved'); if (!it) return null;
const o = d.users.find(u => u.id === it.owner_id); if (!o || !o.store_slug || !BIZ_ROLES.includes(o.role)) return null;
const ok = (d.reviews || []).filter(r => r.agent_id === o.id && r.status === 'approved');
return { slug: o.store_slug, name: o.company || o.full_name, avg: ok.length ? Math.round(ok.reduce((s, r) => s + r.stars, 0) / ok.length * 10) / 10 : null, count: ok.length };
},
_rvAdmin() { const me = this.user(); if (!me || me.role !== 'admin') throw rvErr('not allowed', '42501'); },
_rvRows(f) { const d = this.db(), u = id => d.users.find(x => x.id === id) || {}; return (d.reviews || []).filter(f).map(r => ({ ...r, agent: { full_name: u(r.agent_id).full_name, company: u(r.agent_id).company, store_slug: u(r.agent_id).store_slug }, author: { full_name: u(r.author_id).full_name } })); },
async pendingReviews() { this._rvAdmin(); return this._rvRows(r => r.status === 'pending'); },
async flaggedReviews() { this._rvAdmin(); return this._rvRows(r => r.status === 'approved' && r.flagged); },
async setReviewStatus(id, status, reason) { this._rvAdmin(); const d = this.db(), r = (d.reviews || []).find(x => x.id === +id); if (!r) return; Object.assign(r, { status, reject_reason: status === 'rejected' ? (reason || null) : null, flagged: false, flag_reason: null, updated_at: new Date().toISOString() }); this.save(d); },
async unflagReview(id) { this._rvAdmin(); const d = this.db(), r = (d.reviews || []).find(x => x.id === +id); if (!r) return; r.flagged = false; r.flag_reason = null; this.save(d); }
});
const AG = { slug: null, a: null, x: null, edit: false, why: false };
let agReadyResolve; const agReady = new Promise(r => { agReadyResolve = r; }); setTimeout(() => agReadyResolve(), 15000);
const _initBackend9 = initBackend;
initBackend = async function () { try { await _initBackend9(); } finally { agReadyResolve(); } };   // דף העסק נפתח רק אחרי שהשרת והמודעות נטענו
openAgencyFromUrl = async function () {
const slug = new URLSearchParams(location.search).get('agency'); if (!slug) return;
await agReady; openAgency(slug.toLowerCase());
};
async function openAgency(slug) {
let a = null, x = null;
try { [a, x] = await Promise.all([Backend.agencyPage(slug), Backend.agencyExtras(slug).catch(e => { console.warn('דירוג והמלצות', e); return null; })]); } catch (e) { console.warn(e); }
if (!a) { toast('דף העסק לא נמצא'); return; }
Object.assign(AG, { slug, a, x, edit: false, why: false });
if (a.cars.length && typeof CAR_LISTINGS !== 'undefined' && !CAR_LISTINGS.some(c => c.user)) await new Promise(r => { addEventListener('np:cars', r, { once: true }); setTimeout(r, 4000); });
renderAgency();
}
async function agRefresh() { if (!AG.slug) return; try { AG.x = await Backend.agencyExtras(AG.slug); } catch (e) { console.warn(e); } renderAgency(); }
function agCtaHTML() {
const x = AG.x, me = x && x.me, mr = me && me.my_review;
if (!x || AG.a.role === 'admin') return '';
if (me && me.is_agent) return '<p class="tc-note ag-own"><i class="ti ti-info-circle" aria-hidden="true"></i>זה דף העסק שלך. המלצות מתפרסמות אחרי בדיקה של NexIL. אם המלצה לא עומדת בכללים, אפשר לדווח עליה.</p>';
if (AG.edit) return reviewFormHTML(mr);
if (mr) return `<div class="rv-mine"><div class="rv-mine-h"><b>ההמלצה שלך</b><span class="st st-${escH(mr.status)}">${RV_STATUS[mr.status] || ''}</span></div>${starsHTML(mr.stars)}
${mr.body ? `<p class="rv-body" translate="no" dir="auto">${escH(mr.body)}</p>` : ''}${mr.status === 'rejected' && mr.reject_reason ? `<small class="tv-err">סיבה: ${escH(mr.reject_reason)}</small>` : ''}
<div class="offer-acts"><button type="button" class="btn btn-line sm" data-rv-edit><i class="ti ti-pencil"></i>עריכה</button><button type="button" class="btn btn-ghost sm" data-rv-del="${mr.id}"><i class="ti ti-trash"></i>מחיקה</button></div>
<p class="tc-note">עריכה שולחת את ההמלצה שוב לבדיקה.</p></div>`;
return `<button type="button" class="btn btn-primary" data-rv-start><i class="ti ti-star"></i>דירוג והמלצה</button>
${AG.why ? '<p class="ag-why" tabindex="-1">אפשר לדרג ולהמליץ רק אחרי שפניתם לעסק הזה דרך NexIL: בצ׳אט על אחת המודעות שלו או בהצעת מחיר. כך ההמלצות באות רק מאנשים שהיו איתו בקשר.</p>' : ''}`;
}
function reviewFormHTML(mr) {
const v = mr ? +mr.stars : 0, body = mr && mr.body || '';
return `<form class="rv-form" id="rvForm" novalidate><h4 class="rv-form-h">${mr ? 'עריכת ההמלצה' : 'דירוג והמלצה'}</h4>
<fieldset class="rv-pick-f"><legend>הדירוג שלך *</legend><div class="rv-pick">${[1, 2, 3, 4, 5].map(n => `<label class="rv-star${n <= v ? ' on' : ''}"><input type="radio" name="stars" value="${n}"${n === v ? ' checked' : ''} required><i class="ti ti-star-filled" aria-hidden="true"></i><span class="sr-only">${starsWord(n)}</span></label>`).join('')}</div></fieldset>
<label class="rv-text"><span>מה הייתה החוויה שלך? (לא חובה)</span><textarea name="body" rows="4" maxlength="${RV_MAX}" aria-describedby="rvCount">${escH(body)}</textarea><small id="rvCount" class="rv-count">${body.length}/${RV_MAX} תווים</small></label>
<label class="rv-chk"><input type="checkbox" name="show_name"${mr && mr.show_name ? ' checked' : ''}><span>להציג את השם הפרטי שלי ליד ההמלצה</span></label>
<p class="tc-note">ההמלצה תפורסם אחרי בדיקה. כתבו על החוויה האישית שלכם, בלי עלבונות ובלי פרטים אישיים. <a href="?doc=terms" target="_blank" rel="noopener">כללי הדירוג וההמלצות בתקנון</a></p>
<p class="form-err" role="alert" hidden></p>
<div class="offer-acts"><button type="submit" class="btn btn-primary"><i class="ti ti-send"></i>שליחה</button><button type="button" class="btn btn-line" data-rv-cancel>ביטול</button></div></form>`;
}
function agRatingHTML(r) {
if (!r || !r.count) return '<p class="tv-hint ag-norv">עדיין אין המלצות.</p>';
const max = Math.max(1, ...r.dist);
return `<div class="rv-sum"><div class="rv-avg"><b class="num">${(+r.avg).toFixed(1)}</b>${starsHTML(r.avg, 'lg')}<small>${r.count === 1 ? 'המלצה אחת' : `${nf.format(r.count)} המלצות`}</small></div>
<ul class="rv-dist">${[5, 4, 3, 2, 1].map(n => { const c = r.dist[n - 1] || 0; return `<li aria-label="${starsWord(n)}: ${c}"><span aria-hidden="true">${n}<i class="ti ti-star-filled"></i></span><i class="rv-bar" aria-hidden="true"><i style="width:${Math.round(c / max * 100)}%"></i></i><span class="num" aria-hidden="true">${c}</span></li>`; }).join('')}</ul></div>`;
}
function renderAgency() {
const { a, x } = AG; if (!a) return;
const homes = a.homes.map(id => LISTINGS.find(l => l.id === 'u' + id)).filter(Boolean), cars = a.cars.map(id => (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + id)).filter(Boolean);
const role = { broker: 'משרד תיווך', developer: 'יזם / קבלן', dealer: 'סוכנות רכב', admin: 'NexIL' }[a.role] || '';
const me = x && x.me, sales = (x && x.sales) || [], reviews = (x && x.reviews) || [], active = a.homes.length + a.cars.length;
const html = `<div class="ag-page"><div class="ag-head"><span class="ag-ic"><i class="ti ti-building-store"></i></span><div><h3 id="dlgTitle">${escH(a.name)}</h3><p class="sm">${role}${a.license ? ` · רישיון תיווך <span dir="ltr">${escH(a.license)}</span>` : ''}${a.person && a.person !== a.name ? ' · ' + escH(a.person) : ''}</p></div></div>
<ul class="ag-facts">${x && x.since ? `<li><i class="ti ti-calendar" aria-hidden="true"></i>פעילים ב-NexIL מאז ${monthTxt(x.since)}</li>` : ''}<li><i class="ti ti-home" aria-hidden="true"></i><b class="num">${nf.format(active)}</b> ${active === 1 ? 'מודעה פעילה' : 'מודעות פעילות'}</li>${x ? `<li><i class="ti ti-circle-check" aria-hidden="true"></i><b class="num">${nf.format(sales.length)}</b> נמכרו או הושכרו</li>` : ''}</ul>
${a.about ? `<p class="ag-about"${UC(true)}>${escH(a.about)}</p>` : ''}
${x && a.role !== 'admin' ? `<section class="ag-sec" aria-labelledby="agRateH"><h4 id="agRateH">דירוג</h4>${agRatingHTML(x.rating)}<div class="ag-cta" id="agCta">${agCtaHTML()}</div></section>` : ''}
<section class="ag-sec" aria-labelledby="agListH"><h4 id="agListH">${cars.length && !homes.length ? 'רכבים למכירה' : 'נכסים למכירה ולהשכרה'}</h4>
<ul class="ag-list">${homes.map(l => `<li><button data-open-listing="${l.id}"><b class="num">${money(l)}</b><span>${escH(l.street)}, ${escH(l.city)}${l.rooms ? ` · ${l.rooms} חד׳` : ''}</span></button></li>`).join('')}
${cars.map(c => `<li><button data-open-car="${c.id}"><b class="num">${fmtPrice(c.price)}</b><span>${escH(c.make)} ${escH(c.model)} ${c.year} · ${escH(c.city || '')}</span></button></li>`).join('')}</ul>
${!homes.length && !cars.length ? '<p class="tv-hint">כרגע אין מודעות פעילות.</p>' : ''}</section>
${x && (a.role !== 'dealer' || sales.length) ? `<section class="ag-sec" aria-labelledby="agSoldH"><h4 id="agSoldH">נכסים שנמכרו או הושכרו</h4><p class="tc-note">לפי המשרד. בלי כתובת ובלי מחיר.</p>
${sales.length ? `<ul class="ag-sold-list">${sales.map(s => `<li class="ag-sold">${saleInner(s)}</li>`).join('')}</ul>` : '<p class="tv-hint">עדיין לא סומנו נכסים שנמכרו או הושכרו.</p>'}</section>` : ''}
${x && a.role !== 'admin' && reviews.length ? `<section class="ag-sec" aria-labelledby="agRvH"><h4 id="agRvH">המלצות</h4>
${reviews.length ? `<ul class="rv-list">${reviews.map(r => `<li class="rv-item">${starsHTML(r.stars)}${r.mine ? ' <span class="tag">ההמלצה שלך</span>' : ''}${r.body ? `<p class="rv-body" translate="no" dir="auto">${escH(r.body)}</p>` : ''}
<small class="rv-meta">${r.name ? `<b>${escH(r.name)}</b> · ` : ''}פנה/תה דרך NexIL · ${monthTxt(r.month)}</small>${me && me.is_agent ? (r.flagged ? '<small class="rv-meta"><i class="ti ti-flag" aria-hidden="true"></i> דיווחת על ההמלצה. היא תיבדק.</small>' : `<button type="button" class="tl rv-flag" data-rv-flag="${r.id}"><i class="ti ti-flag"></i>דיווח על ההמלצה</button>`) : ''}</li>`).join('')}</ul>` : '<p class="tv-hint">עדיין אין המלצות.</p>'}</section>` : ''}</div>`;
const cur = dlg.open && $('.ag-page', dlgBody);
if (cur) { const st = [dlg.scrollTop, dlgBody.scrollTop]; cur.outerHTML = html; dlg.scrollTop = st[0]; dlgBody.scrollTop = st[1]; }
else openDlg('html', { wide: true, kind: 'agency', html });
}
function agCtaRefresh(focus) { const c = $('#agCta'); if (!c) return; c.innerHTML = agCtaHTML(); const f = focus && $(focus, c); if (f) f.focus(); }
const rvErrTxt = ex => { const m = String(ex && (ex.message || ex.code) || ''), c = ex && ex.code;
return /blocked/.test(m) ? 'החשבון חסום. לפרטים צרו קשר.' : c === '23505' || /duplicate|unique/.test(m) ? 'כבר כתבת המלצה לעסק הזה. אפשר לערוך אותה.'
: c === '42501' || /row-level|not allowed/.test(m) ? 'אפשר לדרג רק אחרי פנייה לעסק דרך NexIL (צ׳אט או הצעת מחיר).' : 'השליחה לא הצליחה. נסו שוב בעוד רגע.'; };
document.addEventListener('click', async e => {
const t = e.target;
const al = t.closest('[data-agency-link]'); if (al && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openAgency(al.dataset.agencyLink); return; }
if (!t.closest('.ag-page')) return;
if (t.closest('[data-rv-start]')) {
const me = AG.x && AG.x.me;
if (!Backend.user()) { openAuth({ title: 'דירוג והמלצה — קודם נכנסים', next: 'agency:' + AG.slug }); return; }
if (me && me.can_review) { AG.edit = true; agCtaRefresh('input[name=stars]'); } else { AG.why = true; agCtaRefresh('.ag-why'); }
return;
}
if (t.closest('[data-rv-edit]')) { AG.edit = true; agCtaRefresh('input[name=stars]:checked'); return; }
if (t.closest('[data-rv-cancel]')) { AG.edit = false; agCtaRefresh('[data-rv-start],[data-rv-edit]'); return; }
const del = t.closest('[data-rv-del]');
if (del) { if (!confirm('למחוק את ההמלצה שלך?\nאי אפשר לשחזר אותה.')) return; del.disabled = true;
try { await Backend.deleteReview(+del.dataset.rvDel); toast('ההמלצה נמחקה'); AG.edit = false; await agRefresh(); const s = $('[data-rv-start]'); if (s) s.focus(); } catch (ex) { del.disabled = false; toast('המחיקה לא הצליחה. נסו שוב.'); } return; }
const fl = t.closest('[data-rv-flag]');
if (fl) { const why = prompt('מה הבעיה בהמלצה? (למשל: לא פנו אלינו, יש בה פרטים אישיים או עלבון)', ''); if (why === null) return; fl.disabled = true;
try { await Backend.flagReview(+fl.dataset.rvFlag, why.trim()); toast('הדיווח נשלח. ההמלצה נשארת באתר עד שנבדוק אותה.'); const li = fl.parentElement; fl.outerHTML = '<small class="rv-meta" role="status" tabindex="-1" data-rv-flagged><i class="ti ti-flag" aria-hidden="true"></i> דיווחת על ההמלצה. היא תיבדק.</small>'; const st = li && $('[data-rv-flagged]', li); if (st) st.focus(); } catch (ex) { fl.disabled = false; toast('הדיווח לא נשלח. נסו שוב.'); } }
});
document.addEventListener('change', e => { const r = e.target.closest('#rvForm input[name=stars]'); if (!r) return; const v = +r.value; $$('#rvForm .rv-star').forEach((l, i) => l.classList.toggle('on', i < v)); });
document.addEventListener('input', e => { const ta = e.target.closest('#rvForm textarea[name=body]'), c = $('#rvCount'); if (ta && c) c.textContent = `${ta.value.length}/${RV_MAX} תווים`; });
document.addEventListener('submit', async e => {
const f = e.target.closest('#rvForm'); if (!f) return; e.preventDefault();
const er = $('.form-err', f), st = f.querySelector('input[name=stars]:checked'), b = $('button[type=submit]', f), me = AG.x && AG.x.me;
er.hidden = true;
if (!st) { er.textContent = 'בחרו דירוג מכוכב אחד עד 5 כוכבים.'; er.hidden = false; const r1 = f.querySelector('input[name=stars]'); if (r1) r1.focus(); return; }
if (!me || !me.agent_id) { er.textContent = 'השליחה לא הצליחה. רעננו את הדף ונסו שוב.'; er.hidden = false; return; }
b.disabled = true;
try { await Backend.saveReview(me.agent_id, { stars: +st.value, body: f.body.value, show_name: f.show_name.checked }); AG.edit = false; toast('תודה! ההמלצה תפורסם אחרי בדיקה.'); await agRefresh(); const m = $('.rv-mine'); if (m) { m.tabIndex = -1; m.focus(); } }
catch (ex) { console.warn(ex); b.disabled = false; er.textContent = rvErrTxt(ex); er.hidden = false; }
});
const _afterLogin9 = afterLogin;
afterLogin = function (o = {}) {
const n = o.next || sessionStorage.getItem('np_next') || '';
if (/^agency:/.test(n)) { sessionStorage.removeItem('np_next'); closeDlg(); toast('נכנסת בהצלחה'); setTimeout(() => openAgency(n.slice(7)), 200); return; }
return _afterLogin9(o);
};
Backend.onChange(() => { if (AG.edit) return; if (dlg.open && $('.ag-page', dlgBody)) agRefresh(); });   // לא מוחקים טופס שעוד לא נשלח
function agCardSlot(kind, id, role) {
if (role && !BIZ_ROLES.includes(role)) return '';
return `<p class="ag-card" data-agcard="${escH(kind)}:${escH(id)}" aria-live="polite"></p>`;
}
const AG_CARDS = new Map();
async function fillAgCards() {
for (const el of $$('[data-agcard]:not([data-agdone])')) {
el.dataset.agdone = '1';
const [kind, id] = el.dataset.agcard.split(':'), k = kind + ':' + id;
if (!AG_CARDS.has(k)) AG_CARDS.set(k, (Backend.agencyCard ? Backend.agencyCard(kind, id) : Promise.resolve(null)).catch(() => null));
const c = await AG_CARDS.get(k); if (!c || !c.slug) continue;
const prm = c.role === 'broker' ? 'agent' : c.role === 'dealer' ? 'dealer' : 'agency';   // חבילה 13: כתובת לפי סוג העסק
el.innerHTML = `<a href="?${prm}=${encodeURIComponent(c.slug)}" data-agency-link="${escH(c.slug)}"><i class="ti ti-building-store" aria-hidden="true"></i><span class="ag-card-t">${c.role === 'dealer' ? 'לדף הסוכנות' : 'לדף המשרד'}${c.name ? ' · ' + escH(c.name) : ''}</span>${+c.count > 0 ? `<span class="ag-card-r" aria-label="דירוג ${(+c.avg).toFixed(1)} מתוך 5, ${+c.count === 1 ? 'המלצה אחת' : nf.format(c.count) + ' המלצות'}"><i class="ti ti-star-filled" aria-hidden="true"></i><span aria-hidden="true">${(+c.avg).toFixed(1)} (${nf.format(c.count)})</span></span>` : ''}</a>`;
el.classList.add('on');
}
}
let agCardRaf = 0;
new MutationObserver(() => { if (!agCardRaf) agCardRaf = requestAnimationFrame(() => { agCardRaf = 0; fillAgCards(); }); }).observe(document.body, { childList: true, subtree: true });
const _renderBumpUI9 = renderBumpUI;
renderBumpUI = async function (root) { try { await _renderBumpUI9(root); } finally { await renderSoldBtns(root); } };
async function renderSoldBtns(root) {
const u = Backend.user(); if (!root || !u || !BIZ_ROLES.includes(u.role)) return;
const homes = await Backend.myListings().catch(() => []);
homes.filter(l => l.status === 'approved').forEach(l => {
const row = $(`.acc-row[data-lid="${l.id}"]`, root), btns = row && $('.acc-btns', row); if (!btns || $('[data-sold]', btns)) return;
const rent = l.mode === 'rent' || (l.mode === 'commercial' && l.sub === 'rent');
btns.insertAdjacentHTML('beforeend', `<button class="tl it-sold" data-sold="${l.id}" data-sold-rent="${rent ? 1 : 0}"><i class="ti ti-circle-check"></i>סימון כנמכר/הושכר</button>`);
});
}
function openSoldDlg(id, rent) {
openDlg('html', { kind: 'sold', html: `<h3 id="dlgTitle"><i class="ti ti-circle-check"></i> סימון כנמכר או הושכר</h3>
<form id="soldForm" class="sold-form" data-id="${+id}"><fieldset class="sold-pick"><legend>מה קרה עם הנכס?</legend>
<label class="sold-opt"><input type="radio" name="outcome" value="sold"${rent ? '' : ' checked'}><span>נמכר</span></label>
<label class="sold-opt"><input type="radio" name="outcome" value="rented"${rent ? ' checked' : ''}><span>הושכר</span></label></fieldset>
<p>המודעה תרד מהאתר. בדף העסק שלך יופיע שהנכס נמכר או הושכר, עם סוג הנכס, חדרים, שטח, עיר, שכונה וחודש, <b>בלי כתובת ובלי מחיר</b>.</p>
${(Backend.user() || {}).store_slug ? '' : '<p class="tc-note">עדיין אין לך דף עסק. השורה תישמר ותופיע בדף אחרי שתגדירו לו כתובת באזור העסקים.</p>'}
<p class="tc-note">הרשימה בדף העסק היא הצהרה שלך ומסומנת "לפי המשרד". אפשר למחוק שורה בכל רגע מאזור העסקים.</p>
<p class="form-err" role="alert" hidden></p>
<div class="offer-acts"><button type="submit" class="btn btn-primary"><i class="ti ti-check"></i>אישור</button><button type="button" class="btn btn-line" data-close>ביטול</button></div></form>` });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sold]'); if (b) openSoldDlg(b.dataset.sold, b.dataset.soldRent === '1'); });
document.addEventListener('submit', async e => {
const f = e.target.closest('#soldForm'); if (!f) return; e.preventDefault();
const er = $('.form-err', f), b = $('button[type=submit]', f), out = (f.querySelector('input[name=outcome]:checked') || {}).value;
er.hidden = true; b.disabled = true;
try {
await Backend.markSold(+f.dataset.id, out); closeDlg(); toast(out === 'rented' ? 'סומן כהושכר. המודעה ירדה מהאתר.' : 'סומן כנמכר. המודעה ירדה מהאתר.');
await renderAccount(); if (typeof loadUserListings === 'function') loadUserListings();
const h = $('#accountRoot h1, #accountRoot h2'); if (h) { h.tabIndex = -1; h.focus(); }
} catch (ex) {
console.warn(ex); b.disabled = false; const m = String(ex && (ex.message || ex.code) || '');
er.textContent = /too many|54000/.test(m) ? 'אפשר לסמן עד 30 נכסים ביום. נסו שוב מחר.' : /blocked/.test(m) ? 'החשבון חסום. לפרטים צרו קשר.' : /not found|P0002/.test(m) ? 'אפשר לסמן רק מודעה מאושרת שלך.' : 'הסימון לא הצליח. נסו שוב בעוד רגע.';
er.hidden = false;
}
});
const _renderBizArea9 = renderBizArea;
renderBizArea = async function (root) { await _renderBizArea9(root); await renderMySales(); };
async function renderMySales() {
const sec = $('#bizArea'); if (!sec) return;
let list; try { list = await Backend.mySales(); } catch (e) { console.warn('נכסים שנמכרו', e); return; }
$$('.biz-sales', sec).forEach(x => x.remove());
sec.insertAdjacentHTML('beforeend', `<details class="biz-blk biz-sales"${list.length ? ' open' : ''}><summary><b>נכסים שסימנתי כנמכרו</b> <small>${list.length}</small></summary>
${list.length ? `<ul class="ag-sold-list">${list.map(s => `<li class="ag-sold">${saleInner(s)}<button type="button" class="tl it-del" data-sale-del="${s.id}" aria-label="מחיקה מהרשימה: ${escH(saleKind(s))}${s.city ? ', ' + escH(s.city) : ''}"><i class="ti ti-trash"></i>מחיקה</button></li>`).join('')}</ul>`
: '<p class="tv-hint">כשתסמנו מודעה מאושרת כ"נמכר" או "הושכר" ב"המודעות שלי", היא תופיע כאן ובדף העסק, בלי כתובת ובלי מחיר.</p>'}
<p class="sm tc-note">בדף העסק הרשימה מסומנת "לפי המשרד".</p></details>`);
}
document.addEventListener('click', async e => {
const b = e.target.closest('[data-sale-del]'); if (!b) return;
if (!confirm('למחוק את השורה מהרשימה בדף העסק?')) return; b.disabled = true;
try { await Backend.deleteSale(+b.dataset.saleDel); toast('נמחק מהרשימה'); await renderMySales(); } catch (ex) { b.disabled = false; toast('המחיקה לא הצליחה. נסו שוב.'); }
});
const PQ_TYPES = ['עמוד פרויקט עם טבלת דירות', 'מקום מקודם בראש התוצאות ובדף הבית', 'פרסומת ב-Reels ובין המודעות', 'דף נחיתה לקמפיין ברשתות החברתיות', 'סיור תלת־ממד מתוכנית הדירה', 'עוד לא יודעים — נשמח להמלצה'];
function pqExtraMsg(el) {   // בדיקות מעבר ל-bindValidation; מחזיר הודעה או ''
const v = el.value.trim();
if (el.name === 'pname' && v && (v.length < 2 || v.length > 80)) return 'שם הפרויקט צריך להיות בין 2 ל-80 תווים';
if (el.name === 'city' && v && !cityKnownName(v)) return 'בחרו יישוב מהרשימה';
if (el.name === 'units' && v) { const n = Number(v); if (!/^\d+$/.test(v) || n < 1 || n > 5000) return 'מספר היחידות צריך להיות מספר שלם בין 1 ל-5000'; }
return '';
}
function pqFormHTML() {
return `<form class="adv-form adv-req pq-form" id="pqForm" novalidate>
<fieldset class="pq-fs"><legend>הפרויקט</legend>
<label><span>שם הפרויקט *</span><input name="pname" required minlength="2" maxlength="80"></label>
<div class="adv-2"><label><span>עיר *</span><input name="city" required maxlength="40" data-ac="city" autocomplete="off"></label>
<label><span>מספר יחידות *</span><input name="units" required inputmode="numeric" maxlength="4" autocomplete="off"></label></div></fieldset>
<fieldset class="pq-fs pq-types" aria-describedby="pqTypeErr"><legend>סוג פרסום רצוי *</legend>
${PQ_TYPES.map(t => `<label class="chk"><input type="checkbox" name="adtype" value="${escH(t)}"><span>${escH(t)}</span></label>`).join('')}
<p class="pq-err" id="pqTypeErr" role="alert" hidden>בחרו לפחות סוג פרסום אחד</p></fieldset>
<fieldset class="pq-fs"><legend>פרטי קשר</legend>
<label><span>שם מלא *</span><input name="name" required maxlength="60" autocomplete="name"></label>
<label><span>שם החברה</span><input name="company" maxlength="80" autocomplete="organization"></label>
<div class="adv-2"><label><span>טלפון *</span><input name="phone" type="tel" required inputmode="tel" dir="ltr" autocomplete="tel"></label>
<label><span>אימייל *</span><input name="email" type="email" required dir="ltr" autocomplete="email"></label></div>
<label><span>הערות</span><textarea name="msg" rows="3" maxlength="500"></textarea></label></fieldset>
<label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" target="_blank" rel="noopener">התקנון</a> ואת <a href="?doc=privacy" target="_blank" rel="noopener">מדיניות הפרטיות</a> (נפתחים בחלון חדש) *</span></label>
${HONEY}<div class="form-err" role="alert" hidden></div>
<button type="submit" class="btn btn-primary btn-lg"><i class="ti ti-send"></i>שליחת בקשה</button></form>`;
}
function openProjectQuote() {
const html = `<h3 id="dlgTitle">הצעת מחיר לפרסום פרויקט</h3>
<p class="pq-intro">ספרו לנו על הפרויקט ואיזה פרסום מעניין אתכם, ונחזור אליכם עם הצעת מחיר אישית.</p>
${pqFormHTML()}
<p class="pq-alt"><button type="button" class="pq-link" data-pq-self>או פרסום עצמי של הפרויקט</button></p>`;
openDlg('html', { html, after: () => {
const f = $('#pqForm', dlgBody); if (!f) return;
const opened = Date.now(), valid = bindValidation(f), tErr = $('#pqTypeErr', f), boxes = $$('input[name=adtype]', f);
const u = (typeof Backend !== 'undefined' && Backend.user) ? Backend.user() : null;
if (u) [['name', u.full_name], ['company', u.company], ['phone', u.phone], ['email', u.email]].forEach(([k, v]) => { if (v && f[k] && !f[k].value) f[k].value = String(v).slice(0, 120); });
const apply = el => { const m = pqExtraMsg(el); if (m) { el.setCustomValidity(m); el.setAttribute('aria-invalid', 'true'); } };
['pname', 'city', 'units'].forEach(k => { f[k].addEventListener('input', () => apply(f[k])); f[k].addEventListener('blur', () => apply(f[k])); });
boxes.forEach(b => b.addEventListener('change', () => { if (boxes.some(x => x.checked)) tErr.hidden = true; }));
$('[data-pq-self]', dlgBody).addEventListener('click', () => { closeDlg(); startProjectPublish(); });
f.addEventListener('submit', async e => {
e.preventDefault();
const err = $('.form-err', f), b = $('button[type=submit]', f); if (b.disabled) return;
err.hidden = true;
let ok = valid(); ['pname', 'city', 'units'].forEach(k => { apply(f[k]); if (!f[k].validity.valid) ok = false; });
const picked = boxes.filter(x => x.checked).map(x => x.value); tErr.hidden = picked.length > 0;
if (!ok) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
if (!picked.length) { boxes[0].focus(); return; }
const g = k => f[k].value.trim(), label = b.innerHTML;
const data = { pname: g('pname'), city: cityKnownName(g('city')) || g('city'), units: String(parseInt(g('units'), 10)), adtype: picked.join(', '), name: g('name'), company: g('company'), phone: g('phone'), email: g('email'), msg: g('msg'), consent: 'on', _gotcha: f._gotcha ? f._gotcha.value : '' };
b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
const res = await submitLead('project_ad', data, opened);
if (FAIL[res]) { b.disabled = false; b.innerHTML = label; err.textContent = FAIL[res]; err.hidden = false; return; }
f.outerHTML = `<div class="ok" role="status" tabindex="-1">${res === 'demo' ? OK.demo : 'תודה! הבקשה התקבלה. נחזור אליכם עם הצעת מחיר אישית.'}</div>`;
const alt = $('.pq-alt', dlgBody); if (alt) alt.hidden = true;
const okEl = $('.ok', dlgBody); if (okEl) okEl.focus();
});
} });
}
document.addEventListener('click', e => { if (e.target.closest('[data-prj-quote]')) { e.preventDefault(); openProjectQuote(); } });
const IMG_BUCKET = 'profile-images', AREAS_MAX = 10, IMG_MAX = 2 * 1024 * 1024;
const bizParam = role => role === 'broker' ? 'agent' : role === 'dealer' ? 'dealer' : 'agency';
const bizLink = (slug, role) => `${siteUrl()}?${bizParam(role)}=${encodeURIComponent(slug)}`;
const bizImgUrl = p => !p ? '' : /^data:image\/(webp|png|jpeg);base64,/.test(p) ? p
: (typeof CONFIG !== 'undefined' && CONFIG.supabase && CONFIG.supabase.url && /^[0-9a-f-]{36}\/[a-z0-9_-]{1,64}\.(webp|jpg|jpeg|png)$/.test(p))
? `${CONFIG.supabase.url.replace(/\/$/, '')}/storage/v1/object/public/${IMG_BUCKET}/${p}` : '';
const bizInitials = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('');
const bizImgHTML = (path, name, cls) => { const u = bizImgUrl(path); return u ? `<img class="${cls}" src="${escH(u)}" alt="" width="64" height="64" loading="lazy" decoding="async">` : `<span class="${cls} biz-ini" aria-hidden="true">${escH(bizInitials(name)) || '<i class="ti ti-building-store"></i>'}</span>`; };
Object.assign(Live, {
async agencyPhone(slug) { const { data, error } = await this.sb.rpc('agency_phone', { p_slug: slug }); if (error) throw error; return data || null; },
async uploadStoreImage(blob) {
const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg', path = `${this.session.user.id}/img-${Date.now().toString(36)}.${ext}`;
const { error } = await this.sb.storage.from(IMG_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }); if (error) throw error; return path;
},
async removeStoreImageFile(path) { if (!path || /^data:/.test(path)) return; const { error } = await this.sb.storage.from(IMG_BUCKET).remove([path]); if (error) console.warn('מחיקת תמונה', error); },
});
Object.assign(Demo, {
async agencyPhone(slug) { const u = this.db().users.find(x => x.store_slug === slug && BIZ_ROLES.includes(x.role) && !x.blocked_at); return u && u.store_show_phone && u.phone ? u.phone : null; },
async agencyDirectory(role, city) {
const d = this.db(), roles = ['broker', 'dealer', 'developer'].includes(role) ? [role] : ['broker', 'dealer'], c = String(city || '').trim();
const rows = d.users.filter(u => u.store_slug && !u.blocked_at && roles.includes(u.role)).map(u => {
const homes = d.listings.filter(l => l.owner_id === u.id && l.status === 'approved'), cars = (d.cars || []).filter(x => x.owner_id === u.id && x.status === 'approved');
const rv = (d.reviews || []).filter(r => r.agent_id === u.id && r.status === 'approved'), n = rv.length, av = n ? rv.reduce((s, r) => s + +r.stars, 0) / n : null;
return { u, homes, cars, n, av, score: ((av || 0) * n + 4 * 3) / (n + 3) };
}).filter(x => !c || (x.u.store_areas || []).includes(c) || x.homes.some(l => l.city === c) || x.cars.some(k => k.city === c));
rows.sort((a, b) => b.score - a.score || (b.homes.length + b.cars.length) - (a.homes.length + a.cars.length) || String(a.u.created_at || '').localeCompare(String(b.u.created_at || '')));
return rows.slice(0, 100).map(x => ({ slug: x.u.store_slug, name: x.u.company || x.u.full_name, role: x.u.role, image: x.u.store_image || null, areas: x.u.store_areas || [],
active: x.homes.length + x.cars.length, count: x.n, avg: x.av == null ? null : Math.round(x.av * 10) / 10, score: x.score, since: x.u.created_at || null }));
},
async uploadStoreImage(blob) { return await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); }); },
async removeStoreImageFile() { },
});
const _demoAgencyCard13 = Demo.agencyCard;
Demo.agencyCard = async function (kind, id) {
const c = await _demoAgencyCard13.call(this, kind, id); if (!c) return c;
const o = this.db().users.find(u => u.store_slug === c.slug) || {};
return Object.assign(c, { role: o.role || null, image: o.store_image || null });
};
const _demoAgencyPage13 = Demo.agencyPage;
Demo.agencyPage = async function (slug) {
const a = await _demoAgencyPage13.call(this, slug); if (!a) return a;
const u = this.db().users.find(x => x.store_slug === slug) || {};
return Object.assign(a, { slug, image: u.store_image || null, areas: u.store_areas || [], address: u.store_address || null, hours: u.store_hours || null, phone: !!(u.store_show_phone && u.phone) });
};
const _demoSave13 = Demo.saveProfile;
Demo.saveProfile = async function (p) {
const r = await _demoSave13.call(this, p), d = this.db(), u = d.users.find(x => x.id === d.session); let ch = false;
['store_image', 'store_areas', 'store_address', 'store_hours', 'store_show_phone'].forEach(k => { if (u && k in p) { u[k] = p[k]; ch = true; } });
if (ch) { this.save(d); this.emit(); return u; } return r;
};
openAgencyFromUrl = async function () {
const q = new URLSearchParams(location.search), slug = q.get('agent') || q.get('dealer') || q.get('agency'); if (!slug) return;
await agReady; openAgency(slug.toLowerCase());
};
const AG13 = { title: null, desc: null };
const _renderAgency13 = renderAgency;
renderAgency = function () { _renderAgency13(); try { agEnhance(); } catch (e) { console.warn('דף העסק', e); } };
function agEnhance() {
const a = AG.a, pg = dlg.open && $('.ag-page', dlgBody); if (!a || !pg) return;
const ic = $('.ag-head .ag-ic', pg); if (ic) ic.outerHTML = bizImgHTML(a.image, a.name, 'ag-ic ag-img');
const facts = $('.ag-facts', pg); if (!facts || $('.ag-more', pg)) return;
if (a.followers != null) facts.insertAdjacentHTML('beforeend', `<li class="fol-li"${+a.followers ? '' : ' hidden'}><i class="ti ti-users" aria-hidden="true"></i><span data-fol-n="${escH(a.slug || AG.slug)}">${folTxt(a.followers)}</span></li>`);
const areas = (a.areas || []).filter(Boolean), q = encodeURIComponent(a.address || '');
facts.insertAdjacentHTML('afterend', `<div class="ag-more">
${areas.length ? `<p class="ag-areas"><span class="ag-lbl"><i class="ti ti-map-pin" aria-hidden="true"></i>אזורי פעילות</span><span class="chips">${areas.map(c => `<span class="chip-s">${escH(c)}</span>`).join('')}</span></p>` : ''}
${a.role === 'dealer' && a.address ? `<p class="ag-addr"><i class="ti ti-building" aria-hidden="true"></i><span${UC(true)}>${escH(a.address)}</span><span class="ag-nav"><a href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener">Waze</a><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google Maps</a></span></p>` : ''}
${a.role === 'dealer' && a.hours ? `<p class="ag-hours"><i class="ti ti-clock" aria-hidden="true"></i><span${UC(true)}>${escH(a.hours)}</span></p>` : ''}
<div class="contact-acts ag-acts">${folBtnHTML({ slug: a.slug || AG.slug, name: a.name, followers: a.followers, mine: a.following })}${a.phone ? `<button type="button" class="btn btn-line" data-ag-phone="${escH(a.slug || AG.slug)}"><i class="ti ti-phone"></i>הצגת מספר טלפון</button>` : ''}<button type="button" class="btn btn-ghost" data-ag-share><i class="ti ti-share"></i>שיתוף הדף</button></div></div>`);
if (AG13.title == null) {
AG13.title = document.title; const md = $('meta[name="description"]'); AG13.desc = md ? md.getAttribute('content') : null;
dlg.addEventListener('close', () => { if (AG13.title != null) document.title = AG13.title; const m = $('meta[name="description"]'); if (m && AG13.desc != null) m.setAttribute('content', AG13.desc); AG13.title = AG13.desc = null; }, { once: true });
}
document.title = `${a.name} | NexIL`;
const md = $('meta[name="description"]'); if (md) md.setAttribute('content', String(a.about || a.name).slice(0, 160));
}
document.addEventListener('click', async e => {
const pb = e.target.closest('[data-ag-phone]');
if (pb) {
pb.disabled = true; let p = null;
try { p = await Backend.agencyPhone(pb.dataset.agPhone); } catch (ex) { pb.disabled = false; toast('לא הצלחנו להביא את המספר. נסו שוב.'); return; }
if (!p) { pb.outerHTML = '<p class="sm phone-none"><i class="ti ti-phone-off"></i> העסק לא מציג כרגע טלפון.</p>'; return; }
const txt = encodeURIComponent('שלום, הגעתי אליך דרך דף העסק ב-NexIL');
pb.outerHTML = `<a class="btn btn-line phone-num" href="tel:${escH(p.replace(/[^\d+]/g, ''))}" dir="ltr"><i class="ti ti-phone"></i>${escH(p)}</a><a class="btn btn-line" href="https://wa.me/${waNum(p)}?text=${txt}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</a>`;
return;
}
if (e.target.closest('[data-ag-share]') && AG.a) {
const url = bizLink(AG.a.slug || AG.slug, AG.a.role), title = `${AG.a.name} | NexIL`;
if (navigator.share) { try { await navigator.share({ title, url }); } catch (ex) { /* בוטל */ } return; }
try { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } catch (ex) { prompt('הקישור:', url); }
}
});
const areaChip = c => `<span class="chip-s" data-area="${escH(c)}">${escH(c)}<button type="button" class="chip-x" data-area-del aria-label="הסרה: ${escH(c)}"><i class="ti ti-x" aria-hidden="true"></i></button></span>`;
function bizExtraHTML(u) {
const dealer = u.role === 'dealer', logo = dealer || u.role === 'developer', has = !!bizImgUrl(u.store_image);
return `<div class="biz-img-row"><span class="biz-img-prev">${bizImgHTML(u.store_image, u.company || u.full_name, 'biz-img')}</span>
<div><b>${logo ? 'לוגו' : 'תמונת פרופיל או לוגו'}</b><small class="tc-note">${u.role === 'developer' ? 'JPG, PNG או WebP. התמונה מוקטנת ומופיעה בדף העסק ובכרטיסי הפרויקטים שלך.' : 'JPG, PNG או WebP. התמונה מוקטנת ומופיעה בדף העסק ובמדריך המשרדים.'}</small>
<div class="offer-acts"><label class="btn btn-line sm biz-img-up"><i class="ti ti-upload" aria-hidden="true"></i><span class="biz-img-up-t">${has ? 'החלפת תמונה' : 'העלאת תמונה'}</span><input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" data-biz-img></label>
<button type="button" class="btn btn-ghost sm" data-biz-img-del${has ? '' : ' hidden'}><i class="ti ti-trash"></i>הסרת התמונה</button></div></div></div>
<fieldset class="biz-areas"><legend>אזורי פעילות <small>(עד ${AREAS_MAX} יישובים)</small></legend>
<div class="chips" data-biz-areas>${(u.store_areas || []).map(areaChip).join('')}</div>
<div class="biz-area-add"><input data-ac="city" data-biz-area-in autocomplete="off" placeholder="הקלידו יישוב" aria-label="הוספת יישוב"><button type="button" class="btn btn-line sm" data-biz-area-add>הוספה</button></div></fieldset>
${dealer ? `<label><span>כתובת הסוכנות</span><input name="store_address" maxlength="120" value="${escH(u.store_address || '')}" placeholder="רחוב, מספר ועיר"></label>
<label><span>שעות פעילות</span><input name="store_hours" maxlength="160" value="${escH(u.store_hours || '')}" placeholder="א׳–ה׳ 9:00–19:00, ו׳ 9:00–13:00"></label>` : ''}
<label class="rv-chk"><input type="checkbox" name="store_show_phone"${u.store_show_phone ? ' checked' : ''}${u.phone ? '' : ' disabled'}><span>להציג בדף העסק כפתור "הצגת מספר טלפון"${u.phone ? ` (<span dir="ltr">${escH(u.phone)}</span>)` : ''}</span></label>
${u.phone ? '' : '<p class="tc-note">כדי להציג טלפון, הוסיפו מספר בפרופיל.</p>'}`;
}
function bizExtraVals(f) {
const u = Backend.user() || {}, box = $('[data-biz-areas]', f), inp = $('[data-biz-area-in]', f);
const areas = [...$$('[data-area]', box)].map(x => x.dataset.area), pend = inp && cityKnownName(inp.value);
if (pend && !areas.includes(pend) && areas.length < AREAS_MAX) areas.push(pend);
const o = { store_areas: areas.slice(0, AREAS_MAX), store_show_phone: !!(f.store_show_phone && f.store_show_phone.checked && u.phone) };
const clean = v => String(v || '').replace(/[<>]/g, '').trim() || null;
if (f.store_address) o.store_address = clean(f.store_address.value);
if (f.store_hours) o.store_hours = clean(f.store_hours.value);
if (u.role !== 'dealer') { o.store_address = null; o.store_hours = null; }   // מי שעבר מסוכנות רכב לסוג אחר — הכתובת והשעות לא נשארות בדף
return o;
}
async function bizShrink(file) {   // עד 512px, WebP (בספארי שלא מקודד WebP — PNG)
let src = null; try { src = await createImageBitmap(file); } catch (e) { src = null; }
if (!src) { src = new Image(); const url = URL.createObjectURL(file); try { src.src = url; await src.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } }
const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight; if (!w || !h) throw new Error('bad image');
const s = Math.min(1, 512 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
const enc = t => new Promise(r => c.toBlob(r, t, 0.86));
let b = await enc('image/webp'); if (!b || b.type !== 'image/webp') b = await enc('image/png');
if (!b || b.size > IMG_MAX) b = await enc('image/jpeg');
if (!b || b.size > IMG_MAX) throw new Error('too big'); return b;
}
function bindBizExtra(sec) {
const f = $('.biz-store', sec); if (!f || f._b13) return; f._b13 = true;
const box = $('[data-biz-areas]', f), inp = $('[data-biz-area-in]', f), fi = $('[data-biz-img]', f), del = $('[data-biz-img-del]', f);
const add = async quiet => {
await loadList('cities').catch(() => { }); const v = cityKnownName(inp.value); if (!v) { if (!quiet && inp.value.trim()) toast('בחרו יישוב מהרשימה'); return; }
const have = [...$$('[data-area]', box)].map(x => x.dataset.area);
if (!have.includes(v)) { if (have.length >= AREAS_MAX) { toast(`אפשר עד ${AREAS_MAX} יישובים`); return; } box.insertAdjacentHTML('beforeend', areaChip(v)); }
inp.value = '';
};
$('[data-biz-area-add]', f).addEventListener('click', () => { add(false); inp.focus(); });
inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (inp.getAttribute('aria-expanded') !== 'true') add(false); } });
inp.addEventListener('change', () => add(true));
box.addEventListener('click', e => { const x = e.target.closest('[data-area-del]'); if (x) { x.closest('[data-area]').remove(); inp.focus(); } });
const setPrev = p => { const u = Backend.user() || {}; $('.biz-img-prev', f).innerHTML = bizImgHTML(p, u.company || u.full_name, 'biz-img'); $('.biz-img-up-t', f).textContent = p ? 'החלפת תמונה' : 'העלאת תמונה'; del.hidden = !p; };
fi.addEventListener('change', async () => {
const file = fi.files && fi.files[0]; fi.value = ''; if (!file) return;
if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('אפשר להעלות רק תמונה מסוג JPG, PNG או WebP'); return; }
if (file.size > 20 * 1024 * 1024) { toast('הקובץ גדול מדי. נסו תמונה אחרת.'); return; }
const lab = fi.closest('label'); lab.classList.add('busy'); let path = null, saved = false;
try {
const old = (Backend.user() || {}).store_image; path = await Backend.uploadStoreImage(await bizShrink(file));
BIZ_SNAP = { until: Date.now() + 8000, v: bizSnap(f) };   // שמירת התמונה מציירת מחדש את "החשבון שלי" — מה שהוקלד ועוד לא נשמר חוזר לטופס
await Backend.saveProfile({ store_image: path }); saved = true;
if (old && old !== path) Backend.removeStoreImageFile(old).catch(() => { });
setPrev(path); toast('התמונה נשמרה');
} catch (e) {
console.warn('העלאת תמונה', e);
if (path && !saved) Backend.removeStoreImageFile(path).catch(() => { });   // הקובץ עלה אבל לא נשמר בפרופיל — לא משאירים קובץ יתום
toast('העלאת התמונה נכשלה. נסו תמונה אחרת.');
}
finally { lab.classList.remove('busy'); }
});
del.addEventListener('click', async () => {
const old = (Backend.user() || {}).store_image; if (!old) return;
try { BIZ_SNAP = { until: Date.now() + 8000, v: bizSnap(f) }; await Backend.saveProfile({ store_image: null }); Backend.removeStoreImageFile(old).catch(() => { }); setPrev(null); toast('התמונה הוסרה'); }
catch (e) { toast('לא הצלחנו להסיר את התמונה. נסו שוב.'); }
});
}
const _renderBizArea13 = renderBizArea;
let BIZ_SNAP = null;
const bizSnap = f => ({ slug: f.store_slug ? f.store_slug.value : null, about: f.store_about ? f.store_about.value : null,
areas: [...$$('[data-area]', f)].map(x => x.dataset.area), pend: ($('[data-biz-area-in]', f) || {}).value || '',
addr: f.store_address ? f.store_address.value : null, hours: f.store_hours ? f.store_hours.value : null, phone: f.store_show_phone ? f.store_show_phone.checked : null });
function bizRestore(f, s) {
if (s.slug != null && f.store_slug) f.store_slug.value = s.slug;
if (s.about != null && f.store_about) f.store_about.value = s.about;
const box = $('[data-biz-areas]', f); if (box) box.innerHTML = s.areas.map(areaChip).join('');
const inp = $('[data-biz-area-in]', f); if (inp) inp.value = s.pend;
if (s.addr != null && f.store_address) f.store_address.value = s.addr;
if (s.hours != null && f.store_hours) f.store_hours.value = s.hours;
if (s.phone != null && f.store_show_phone && !f.store_show_phone.disabled) f.store_show_phone.checked = s.phone;
}
renderBizArea = async function (root) {
await _renderBizArea13(root); const sec = $('#bizArea'); if (!sec) return; bindBizExtra(sec);
const f = $('.biz-store', sec); if (f && BIZ_SNAP && Date.now() < BIZ_SNAP.until) bizRestore(f, BIZ_SNAP.v);
};
const DIR_GEO = {   // מרכז העיר בקירוב של קילומטר — רק לבחירת הערים הקרובות
'תל אביב-יפו': [32.08, 34.78], 'ירושלים': [31.77, 35.21], 'חיפה': [32.79, 34.99], 'ראשון לציון': [31.97, 34.79], 'פתח תקווה': [32.09, 34.88], 'אשדוד': [31.80, 34.65], 'נתניה': [32.33, 34.86], 'באר שבע': [31.25, 34.79],
'בני ברק': [32.08, 34.83], 'חולון': [32.01, 34.78], 'רמת גן': [32.07, 34.82], 'אשקלון': [31.67, 34.57], 'רחובות': [31.89, 34.81], 'בת ים': [32.02, 34.75], 'בית שמש': [31.75, 34.99], 'כפר סבא': [32.18, 34.91], 'הרצליה': [32.16, 34.84],
'חדרה': [32.43, 34.92], 'מודיעין-מכבים-רעות': [31.90, 35.01], 'נצרת': [32.70, 35.30], 'לוד': [31.95, 34.89], 'רמלה': [31.93, 34.87], 'רעננה': [32.18, 34.87], 'הוד השרון': [32.15, 34.89], 'גבעתיים': [32.07, 34.81], 'נהריה': [33.01, 35.10],
'קרית אתא': [32.81, 35.11], 'קרית גת': [31.61, 34.76], 'אילת': [29.56, 34.95], 'עכו': [32.93, 35.08], 'כרמיאל': [32.92, 35.30], 'טבריה': [32.79, 35.53], 'עפולה': [32.61, 35.29], 'יבנה': [31.88, 34.74], 'נס ציונה': [31.93, 34.80],
'ראש העין': [32.10, 34.96], 'קרית מוצקין': [32.84, 35.08], 'קרית ביאליק': [32.83, 35.09], 'קרית ים': [32.85, 35.07], 'קרית אונו': [32.06, 34.86], 'רמת השרון': [32.15, 34.84], 'אור יהודה': [32.03, 34.85], 'צפת': [32.96, 35.50],
'דימונה': [31.07, 35.03], 'אריאל': [32.11, 35.17], 'מעלה אדומים': [31.78, 35.30], 'קרית שמונה': [33.21, 35.57], 'נתיבות': [31.42, 34.59], 'שדרות': [31.52, 34.60], 'אופקים': [31.31, 34.62], 'ערד': [31.26, 35.21], 'אום אל-פחם': [32.52, 35.15],
'טייבה': [32.27, 35.01], 'רהט': [31.39, 34.75], 'שפרעם': [32.81, 35.17], 'סח׳נין': [32.86, 35.30], 'יקנעם עילית': [32.66, 35.10], 'זכרון יעקב': [32.57, 34.95], 'גדרה': [31.81, 34.78], 'קרית מלאכי': [31.73, 34.75], 'נוף הגליל': [32.71, 35.32], 'מגדל העמק': [32.68, 35.24], 'כפר יונה': [32.32, 34.93]
};
const DIR_CHIPS = ['תל אביב-יפו', 'ירושלים', 'חיפה', 'ראשון לציון', 'פתח תקווה', 'אשדוד', 'נתניה', 'באר שבע', 'חולון', 'רמת גן', 'הרצליה', 'רחובות', 'בת ים', 'אשקלון'];
const ADIR = { role: 'broker', tab: 'area', city: '', q: '', near: null, mine: false, seq: 0 };
const dirScore = b => b.score != null ? +b.score : ((+b.avg || 0) * (+b.count || 0) + 12) / ((+b.count || 0) + 3);   // כמו בשרת: בסיס 4.0 במשקל 3
async function dirRows() {
if (ADIR.mine) return Backend.agencyDirectory(null, null, { mine: true });   // כל סוגי העסקים יחד
if (ADIR.tab === 'free') return Backend.agencyDirectory(ADIR.role, null, { q: ADIR.q });
if (ADIR.tab !== 'near') return Backend.agencyDirectory(ADIR.role, ADIR.city || null);
if (!ADIR.near) return null;   // עוד לא ביקשו מיקום
const lists = await Promise.all(ADIR.near.map(n => Backend.agencyDirectory(ADIR.role, n.c))), seen = new Map();
lists.forEach((rows, i) => rows.forEach(b => { if (!seen.has(b.slug)) seen.set(b.slug, { ...b, near: ADIR.near[i].c }); }));   // קודם העיר הקרובה ביותר
return [...seen.values()];
}
function dirCardHTML(b, top) {
const n = +b.count || 0, act = +b.active || 0, areas = (b.near ? [b.near, ...(b.areas || []).filter(c => c !== b.near)] : b.areas || []).slice(0, 3);
return `<li class="dir-card">${bizImgHTML(b.image, b.name, 'dir-img')}
<div class="dir-main">${b.slug === top ? '<span class="dir-best"><i class="ti ti-award" aria-hidden="true"></i>הכי מדורג</span>' : ''}
<a class="dir-name" href="?${bizParam(b.role)}=${encodeURIComponent(b.slug)}" data-agency-link="${escH(b.slug)}"${UC(true)}>${escH(b.name)}</a>
<span class="dir-rate">${n ? `${starsHTML(+b.avg)}<b class="num">${(+b.avg).toFixed(1)}</b><small>${n === 1 ? 'המלצה אחת' : `${nf.format(n)} המלצות`}</small>` : '<small>עדיין אין המלצות</small>'}</span>
<small class="dir-meta"><span><b class="num">${nf.format(act)}</b> ${act === 1 ? 'מודעה פעילה' : 'מודעות פעילות'}</span>${b.followers == null ? '' : `<span data-fol-n="${escH(b.slug)}"${+b.followers ? '' : ' hidden'}>${folTxt(b.followers)}</span>`}</small>
${areas.length ? `<small class="dir-areas"><i class="ti ti-map-pin" aria-hidden="true"></i>${areas.map(c => `<span>${escH(c)}</span>`).join('')}</small>` : ''}</div>
${folBtnHTML(b)}</li>`;
}
function dirEmptyHTML() {
const box = (ic, t, btn = '') => `<div class="dir-empty"><i class="ti ${ic}" aria-hidden="true"></i><p>${t}</p>${btn}</div>`, all = '<button type="button" class="btn btn-line sm" data-dir-all>הצגת כל הארץ</button>';
if (ADIR.mine) return box('ti-user-plus', 'עוד לא עקבתם אחרי עסקים. לחיצה על "לעקוב" בכרטיס או בדף העסק שומרת אותו כאן.');
if (ADIR.tab === 'free' && ADIR.q) return box('ti-search', 'לא מצאנו עסק בשם הזה.', all);
if (ADIR.tab === 'near') return box('ti-map-pin', 'עדיין אין כאן עסקים מהאזור שלכם.', all);
return box('ti-building-store', ADIR.city ? 'עדיין אין כאן עסקים מהעיר הזו.' : 'עדיין אין כאן עסקים.', ADIR.city ? all : '');
}
function dirChrome() {   // לשוניות, צ׳יפים וכותרת לפי המצב
$$('[data-dir-role]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dirRole === ADIR.role)));
const rl = $('.dir-roles'); if (rl) rl.hidden = ADIR.mine;
$$('[data-dir-tab]').forEach(b => { const on = b.dataset.dirTab === ADIR.tab; b.setAttribute('aria-selected', String(on && !ADIR.mine)); b.tabIndex = on ? 0 : -1; if (on) $('#dirPanel').setAttribute('aria-labelledby', ADIR.mine ? 'dirHead' : b.id); });   // ב"במעקב שלי" אף לשונית לא מסומנת
$$('[data-dir-pane]').forEach(p => { p.hidden = p.dataset.dirPane !== ADIR.tab || ADIR.mine; });
const cb = $('#dirCities'), chips = ADIR.city && !DIR_CHIPS.includes(ADIR.city) ? [ADIR.city, ...DIR_CHIPS] : DIR_CHIPS;
if (cb) {
const h = [['', 'כל הארץ'], ...chips.map(c => [c, c])].map(([v, t]) => `<button type="button" class="chip" data-dir-city="${escH(v)}" aria-pressed="${ADIR.city === v}">${escH(t)}</button>`).join('');
if (cb._h !== h) { const f = cb.contains(document.activeElement) ? document.activeElement.dataset.dirCity : null, x = cb.scrollLeft; cb._h = h; cb.innerHTML = h; cb.scrollLeft = x; if (f != null) { const b = $$('[data-dir-city]', cb).find(k => k.dataset.dirCity === f); if (b) b.focus({ preventScroll: true }); } }
}
const hd = $('#dirHead'); if (hd) hd.innerHTML = ADIR.mine ? '<span>עסקים במעקב שלי</span>'
: ADIR.tab === 'near' ? (ADIR.near ? `<span>עסקים לידי</span><small>לפי הערים הקרובות: ${ADIR.near.map(n => `<span>${escH(n.c)}</span>`).join(', ')}</small>` : '')
: ADIR.tab === 'free' ? `<span>${ADIR.q ? 'תוצאות החיפוש' : 'כל העסקים'}</span>` : ADIR.city ? `<span>מומלצים באזור:</span> <b>${escH(ADIR.city)}</b>` : '<span>כל הארץ</span>';
const mb = $('#dirMine'); if (mb) { mb.setAttribute('aria-pressed', String(ADIR.mine)); mb.hidden = !(ADIR.mine || (FOL.on && Backend.user())); }
}
async function dirRender() {
const box = $('#dirList'); if (!box) return;
const seq = ++ADIR.seq; box.setAttribute('aria-busy', 'true'); dirChrome(); await agReady; if (seq !== ADIR.seq) return;
const note = $('#dirNote'); let rows = null;
try { rows = await dirRows(); }
catch (e) {
console.warn('מדריך', e);
if (seq === ADIR.seq) { box.innerHTML = '<p class="tv-err">לא הצלחנו לטעון את הרשימה. נסו שוב.</p>'; box.removeAttribute('aria-busy'); if (note) note.hidden = true; }
return;
}
if (seq !== ADIR.seq) return;
if (rows && rows.length) FOL.on = rows[0].followers != null;   // השרת מכיר מעקב (033)
dirChrome();
if (note) { note.hidden = !rows || rows.length < 2 || ADIR.mine; note.textContent = ADIR.tab === 'near' ? 'הסדר: קודם העיר הקרובה, ובכל עיר לפי דירוג ומספר המודעות הפעילות.' : 'הסדר: דירוג (עם משקל למספר ההמלצות), ואחר כך מספר המודעות הפעילות.'; }
const best = rows && rows.length > 1 ? rows.slice().sort((a, b) => dirScore(b) - dirScore(a))[0] : null;
box.innerHTML = !rows ? '' : rows.length ? `<ul class="dir-cards" role="list">${rows.map(b => dirCardHTML(b, best && +best.count >= 3 ? best.slug : null)).join('')}</ul>` : dirEmptyHTML();
box.removeAttribute('aria-busy');
}
function dirKm(a, b) {   // מרחק בקו אוויר
const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2;
return 12742 * Math.asin(Math.sqrt(x));
}
function dirLocate() {
const b = $('#dirGeo'), t = $('span', b);
if (!navigator.geolocation) { toast('הדפדפן הזה לא תומך במיקום. אפשר לבחור עיר ב"מומלצים באזור".'); return; }
b.disabled = true; t.textContent = 'מאתרים…';
const end = () => { b.disabled = false; t.textContent = 'מצאו עסקים לידי'; };
navigator.geolocation.getCurrentPosition(async pos => {
await loadList('cities').catch(() => { });
const me = [pos.coords.latitude, pos.coords.longitude], all = Object.entries(DIR_GEO).map(([c, p]) => ({ c: cityKnownName(c) || c, km: dirKm(me, p) })).sort((x, y) => x.km - y.km);
end();
if (all[0].km > 60) { toast('לא מצאנו ערים קרובות למיקום הזה. אפשר לבחור עיר ב"מומלצים באזור".'); return; }
const near = all.filter(x => x.km <= 20).slice(0, 4); ADIR.near = near.length ? near : all.slice(0, 1); dirRender();
}, err => { end(); toast(err.code === 1 ? 'אין הרשאה למיקום. אפשר לבחור עיר ב"מומלצים באזור".' : 'לא הצלחנו לאתר את המיקום. נסו שוב או בחרו עיר.'); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
}
const _route13 = route;
route = function (id, smooth) { const was = curView; _route13(id, smooth); if (curView === 'agents' && was !== 'agents') dirRender(); };
document.addEventListener('click', e => {
const t = e.target, rb = t.closest('[data-dir-role]'); if (rb) { if (ADIR.role !== rb.dataset.dirRole) { ADIR.role = rb.dataset.dirRole; dirRender(); } return; }
const tb = t.closest('[data-dir-tab]'); if (tb) { if (ADIR.tab !== tb.dataset.dirTab || ADIR.mine) { ADIR.tab = tb.dataset.dirTab; ADIR.mine = false; dirRender(); } return; }
const cb = t.closest('[data-dir-city]'); if (cb) { ADIR.city = cb.dataset.dirCity; const i = $('#dirCityIn'); if (i) i.value = ''; dirRender(); return; }
if (t.closest('#dirGeo')) { dirLocate(); return; }
if (t.closest('#dirMine')) { ADIR.mine = !ADIR.mine; dirRender(); return; }
if (t.closest('[data-dir-all]')) { Object.assign(ADIR, { tab: 'area', city: '', q: '', mine: false }); ['#dirCityIn', '#dirQ'].forEach(k => { const i = $(k); if (i) i.value = ''; }); dirRender(); return; }
const lk = t.closest('[data-dir-link]'); if (lk) { ADIR.role = lk.dataset.dirLink; if (curView === 'agents') dirRender(); }
});
document.addEventListener('keydown', e => {   // לשוניות: חצים
const tb = e.target.closest && e.target.closest('[data-dir-tab]'); if (!tb || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
const all = [...$$('[data-dir-tab]')], i = all.indexOf(tb), rtl = document.dir !== 'ltr';
const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + ((e.key === 'ArrowLeft') === rtl ? 1 : -1) + all.length) % all.length;
e.preventDefault(); all[j].focus(); all[j].click();
});
{
const f = $('#dirCity');
if (f) {
const go = async () => { await loadList('cities').catch(() => { }); const i = $('#dirCityIn'), v = i.value.trim(), k = v ? cityKnownName(v) : ''; if (!v) return; if (!k) { toast('בחרו יישוב מהרשימה'); return; } ADIR.city = k; i.value = ''; dirRender(); };   // מחכים לרשימה המלאה (אחרת רק הערים של ההדגמה)
f.addEventListener('submit', e => { e.preventDefault(); go(); });
$('#dirCityIn').addEventListener('change', () => { if (cityKnownName($('#dirCityIn').value.trim())) go(); });
}
const ff = $('#dirFree'), q = $('#dirQ'); let tm = 0;
if (ff) {
const run = () => { clearTimeout(tm); const v = q.value.trim(); if (v === ADIR.q) return; ADIR.q = v; dirRender(); };
q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 300); });
ff.addEventListener('submit', e => { e.preventDefault(); run(); if (matchMedia('(max-width:720px)').matches) q.blur(); });
}
}
setTimeout(() => { if (curView === 'agents' && !ADIR.seq) dirRender(); }, 0);   // נכנסו ישר ל-#agents
const BZ_EVERY = 45000;
const BZ_ZERO = { view: 0, lead: 0, fav: 0 };
const BZ = { uid: null, seq: 0, fid: 0, applied: 0, rev: 0, busy: 0, down: 0, timer: 0, days: 7, view: 'list', filter: 'all', open: {}, ads: [], leads: null, stats: null, srv: null, opt: {}, seen: null, tried: new Set(), no: {}, html: {}, late: {}, q: Promise.resolve() };
const bzGone = e => /^(PGRST202|PGRST205|42883|42P01)$/.test(String((e && e.code) || '')) || /could not find the (function|table)|does not exist/i.test(String((e && e.message) || ''));   // 032 עוד לא הורץ
const bzDayBack = (day, n) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10); };   // חישוב על תאריכים, בלי שעון קיץ
const bzStageOk = s => CRM_STAGES.some(x => x[0] === s);
Object.assign(Live, {
async businessStats() { const { data, error } = await this.sb.rpc('my_business_stats'); if (error) throw error; return data; },
async leadStages() {
const { data, error } = await this.sb.from('lead_stages').select('conversation_id, offer_id, stage').order('id', { ascending: false }); if (error) throw error;
return Object.fromEntries((data || []).map(r => [r.conversation_id != null ? 'c' + r.conversation_id : 'o' + r.offer_id, r.stage]));
},
async _putStages(map, keep) {   // keep: רק מה שאין בשרת (השרת קובע)
for (const [p, col] of [['c', 'conversation_id'], ['o', 'offer_id']]) {
const rows = Object.entries(map).filter(([k]) => k[0] === p).map(([k, stage]) => ({ owner_id: this.session.user.id, [col]: +k.slice(1), stage })); if (!rows.length) continue;
const { error } = await this.sb.from('lead_stages').upsert(rows, { onConflict: 'owner_id,' + col, ignoreDuplicates: !!keep }); if (error) throw error;
}
},
async setLeadStage(key, stage) { await this._putStages({ [key]: stage }); },
async addLeadStages(map) { await this._putStages(map, true); }
});
Object.assign(Demo, {
async businessStats() {
const d = this.db(), today = ilDay(new Date()), from = bzDayBack(today, 29), week = bzDayBack(today, 6), sum = {}, items = [];
const days = [...Array(30)].map((_, i) => ({ day: bzDayBack(today, 29 - i), view: 0, lead: 0 })), by = Object.fromEntries(days.map(x => [x.day, x]));
[['home', d.listings], ['car', d.cars || []]].forEach(([kind, list]) => list.filter(x => d.session && x.owner_id === d.session).forEach(x => {
const it = { kind, id: x.id, w: { ...BZ_ZERO }, m: { ...BZ_ZERO } }; items.push(it);
(((d.stats || {})[kind + x.id]) || []).forEach(([t, ev]) => {
const k = ev === 'phone' || ev === 'msg' ? 'lead' : ev, day = ilDay(new Date(t)); if (!(k in BZ_ZERO) || day < from || day > today) return;
it.m[k]++; if (day >= week) it.w[k]++; if (k !== 'fav') by[day][k]++;
});
}));
return { today, items, days };
},
_leadMine(d, key) { const id = +key.slice(1), l = key[0] === 'c' ? (d.convs || []).find(x => x.id === id) : (d.offers || []).find(x => x.id === id); return !!l && l.seller_id === d.session; },
async leadStages() { const d = this.db(); return { ...((d.lead_stages || {})[d.session] || {}) }; },
async setLeadStage(key, stage) {
const d = this.db(); if (!bzStageOk(stage) || !this._leadMine(d, key)) throw new Error('not allowed');
d.lead_stages = d.lead_stages || {}; (d.lead_stages[d.session] = d.lead_stages[d.session] || {})[key] = stage; this.save(d);
},
async addLeadStages(map) { const have = await this.leadStages(); for (const [k, s] of Object.entries(map)) if (!(k in have)) await this.setLeadStage(k, s); }
});
const bzStage = k => { const s = BZ.opt[k] || (BZ.srv && BZ.srv[k]) || (crmLoad()[k] || {}).stage; return bzStageOk(s) ? s : 'new'; };
const bzLocal = (k, o) => { try { const m = crmLoad(); m[k] = { ...(m[k] || {}), ...o }; crmSave(m); return true; } catch (e) { return false; } };
const bzTry = async (what, fn) => { if (BZ.no[what]) return null; try { return await fn(); } catch (e) { if (bzGone(e)) { BZ.no[what] = true; return null; } return undefined; } };   // null = אין בשרת, undefined = תקלה זמנית
async function bzFetch() {
const fid = ++BZ.fid, rev = BZ.rev, uid = BZ.uid;
const [leads, stats, srv] = await Promise.all([crmLeads().catch(() => undefined), bzTry('stats', () => Backend.businessStats()), bzTry('stages', () => Backend.leadStages())]);
if (uid !== BZ.uid || uid !== (Backend.user() || {}).id || fid < BZ.applied) return;   // משתמש אחר, או תשובה ישנה שהגיעה אחרי חדשה
BZ.applied = fid;
if (stats !== undefined) BZ.stats = stats;
if (srv && rev === BZ.rev) BZ.srv = srv;   // שלב ששונה בזמן הטעינה — לא חוזרים אחורה
if (leads) {
const fresh = BZ.seen ? leads.filter(l => !BZ.seen.has(l.key)) : [];
BZ.seen = BZ.seen || new Set(); leads.forEach(l => BZ.seen.add(l.key)); BZ.leads = leads;
if (fresh.length) toast(fresh.length === 1 ? I18N.tr('פנייה חדשה:') + ' ' + fresh[0].name : `${fresh.length} פניות חדשות`);   // #toast הוא role=status — גם מוקרא
}
bzUpload();
}
function bzUpload() {   // שלבים שקיימים רק במכשיר עולים לשרת פעם אחת
if (!BZ.srv || !BZ.leads) return;
const loc = crmLoad(), up = {}, uid = BZ.uid;
BZ.leads.forEach(({ key: k }) => { const s = (loc[k] || {}).stage; if (bzStageOk(s) && s !== 'new' && !BZ.srv[k] && !BZ.opt[k] && !BZ.tried.has(k)) { up[k] = s; BZ.tried.add(k); } });
if (Object.keys(up).length) BZ.q = BZ.q.then(async () => { if (uid !== BZ.uid) return; try { await Backend.addLeadStages(up); BZ.rev++; } catch (e) { console.warn('העלאת שלבים', e); } });
}
function bzSetStage(key, stage) {
if (!bzStageOk(stage) || bzStage(key) === stage) return;
const uid = BZ.uid; BZ.opt[key] = stage; BZ.rev++;
BZ.q = BZ.q.then(async () => {   // לפי הסדר: הבחירה האחרונה היא זו שנשארת
if (uid !== BZ.uid) return;
let ok = true;
if (!BZ.no.stages) try { await Backend.setLeadStage(key, stage); if (uid === BZ.uid) (BZ.srv = BZ.srv || {})[key] = stage; } catch (e) { if (bzGone(e)) BZ.no.stages = true; else ok = false; }
if (uid !== BZ.uid) return;
if (ok) ok = bzLocal(key, { stage }) || !BZ.no.stages;   // גם במכשיר — למקרה שהשרת לא זמין
BZ.rev++; if (BZ.opt[key] !== stage) return;
delete BZ.opt[key]; if (!ok) { toast('השינוי לא נשמר. בדקו את החיבור ונסו שוב.'); bzPaint('leads'); }
});
}
const bzDayLbl = day => new Date(day + 'T12:00:00Z').toLocaleDateString(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'numeric' });
const bzTop = v => { const p = 10 ** Math.floor(Math.log10(v)); return v <= 5 ? v : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(x => x * p).find(x => x >= v); };   // ראש סולם עגול
function bzBars(days, k, title) {
const n = days.length, vals = days.map(d => +d[k] || 0), max = Math.max(...vals), top = bzTop(Math.max(1, max)), sum = vals.reduce((a, b) => a + b, 0), H = 76, W = 100 / n;
const slot = i => (DIR === 'ltr' ? i : n - 1 - i) * W, start = DIR === 'ltr' ? ['0', 'start'] : ['100%', 'end'], end = DIR === 'ltr' ? ['100%', 'end'] : ['0', 'start'];
return `<div class="bz-fig bz-k-${k}" data-bz-fig="${k}"><div class="bz-fig-h"><h4>${title}</h4><span class="bz-read" aria-hidden="true">הכי הרבה ביום: ${nf.format(max)}</span></div>
<svg class="bz-svg" width="100%" height="${H + 34}" role="img" aria-label="${title}: ${nf.format(sum)}. הכי הרבה ביום אחד: ${nf.format(max)}.">
<line x1="0" x2="100%" y1="16.5" y2="16.5" class="bz-grid"/><text x="${start[0]}" y="11" text-anchor="${start[1]}">${nf.format(top)}</text>
<svg x="0" y="17" width="100%" height="${H}" overflow="hidden">${vals.map((v, i) => { const h = v ? Math.max(3, Math.round(v / top * H)) : 0; return h ? `<rect data-i="${i}" x="${(slot(i) + W * .14).toFixed(2)}%" y="${H - h}" width="${(W * .72).toFixed(2)}%" height="${h + 6}" rx="4"/>` : ''; }).join('')}</svg>
<line x1="0" x2="100%" y1="${H + 17.5}" y2="${H + 17.5}" class="bz-base"/>
<text x="${start[0]}" y="${H + 31}" text-anchor="${start[1]}">${bzDayLbl(days[0].day)}</text><text x="${(slot(15) + W / 2).toFixed(2)}%" y="${H + 31}" text-anchor="middle">${bzDayLbl(days[15].day)}</text><text x="${end[0]}" y="${H + 31}" text-anchor="${end[1]}">היום</text></svg></div>`;
}
function bzStatsHTML() {
const s = BZ.stats; if (!s) return '<p class="tv-hint">לא הצלחנו לטעון את הנתונים</p><button type="button" class="btn btn-line sm" data-bz-retry>לנסות שוב</button>';
const items = s.items || [], days = s.days || [], p = BZ.days === 7 ? 'w' : 'm', by = Object.fromEntries(items.map(i => [i.kind + i.id, i]));
if (!BZ.ads.length && !items.length) return '<p class="tv-hint">עוד אין לך מודעות. כשתפרסמו מודעה, יופיעו כאן הצפיות, הפניות והשמירות שלה.</p>';
const tot = items.reduce((a, i) => ({ view: a.view + +i[p].view, lead: a.lead + +i[p].lead, fav: a.fav + +i[p].fav }), BZ_ZERO);
const rows = BZ.ads.map(a => ({ ...a, n: (by[a.kind + a.id] || {})[p] || BZ_ZERO })).sort((a, b) => b.n.view - a.n.view || b.n.lead - a.n.lead || b.n.fav - a.n.fav);
const any = days.some(d => +d.view || +d.lead), favs = tot.fav > 0 || BZ.ads.some(a => a.kind === 'home');   // לרכב אין עדיין כפתור לב: לא מציגים 0 שנראה כמו נתון
return `<div class="bz-bar"><div class="seg" role="group" aria-label="תקופת הנתונים">${[[7, '7 ימים'], [30, '30 ימים']].map(([n, t]) => `<button type="button" data-bz-days="${n}" aria-pressed="${BZ.days === n}">${t}</button>`).join('')}</div></div>
<div class="st-tot bz-tot${favs ? '' : ' two'}"><div><b class="num">${nf.format(tot.view)}</b><span>צפיות</span></div><div><b class="num">${nf.format(tot.lead)}</b><span>פניות</span></div>${favs ? `<div><b class="num">${nf.format(tot.fav)}</b><span>שמירות למועדפים</span></div>` : ''}</div>
<p class="sm tc-note">פניות = הצגת טלפון, פנייה בוואטסאפ או פתיחת צ׳אט. כשהחשבון שלך מחובר, הצפיות והפניות שלך לא נספרות. כשמודעה נמחקת או מסתיימת, גם הנתונים שלה נמחקים ויורדים מהסיכום ומהגרף.</p>
${any ? `<div class="bz-figs">${bzBars(days, 'view', 'צפיות ב-30 הימים האחרונים')}${bzBars(days, 'lead', 'פניות ב-30 הימים האחרונים')}</div>
<details class="bz-table" data-blk="table"${BZ.open.table ? ' open' : ''}><summary>הנתונים לפי יום, בטבלה</summary><div class="bz-scroll" tabindex="0" role="region" aria-label="הנתונים לפי יום, בטבלה" data-bz-scroll="table"><table><thead><tr><th scope="col">תאריך</th><th scope="col">צפיות</th><th scope="col">פניות</th></tr></thead>
<tbody>${[...days].reverse().map(d => `<tr><th scope="row">${bzDayLbl(d.day)}</th><td>${nf.format(+d.view || 0)}</td><td>${nf.format(+d.lead || 0)}</td></tr>`).join('')}</tbody></table></div></details>`
: '<p class="tv-hint">עוד אין צפיות או פניות ב-30 הימים האחרונים. שיתוף המודעה ברשתות עוזר להתחיל.</p>'}
${rows.length ? `<h4>לפי מודעה</h4><ul class="bz-ads">${rows.map(a => `<li><button type="button" data-stats="${a.kind}:${a.id}"><i class="ti ti-${a.kind === 'car' ? 'car' : 'home'}" aria-hidden="true"></i><span class="bz-ad-t"><b>${escH(a.title)}</b>${a.status !== 'approved' ? ` <span class="st st-${escH(a.status)}">${STATUS_LABEL[a.status] || ''}</span>` : ''}</span>
<span class="bz-ad-n"><span><b class="num">${nf.format(a.n.view)}</b> צפיות</span><span><b class="num">${nf.format(a.n.lead)}</b> פניות</span>${a.kind === 'car' ? '' : `<span><b class="num">${nf.format(a.n.fav)}</b> שמירות</span>`}</span></button></li>`).join('')}</ul>` : ''}`;
}
const bzWhen = at => { const d = new Date(at), z = { timeZone: 'Asia/Jerusalem' }; return isNaN(d) ? ['', ''] : [d.toLocaleDateString(LOCALE, { ...z, day: 'numeric', month: 'numeric', year: 'numeric' }), d.toLocaleTimeString(LOCALE, { ...z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })]; };
const bzStageName = k => (CRM_STAGES.find(s => s[0] === k) || CRM_STAGES[0])[1];
const bzPass = (l, f) => f === 'all' || bzStage(l.key) === f;
const bzShown = () => (BZ.leads || []).filter(l => BZ.view === 'board' || bzPass(l, BZ.filter));   // בלוח רואים הכול
const bzName = l => `<b${UC(!/^משתמש/.test(l.name || ''))}>${escH(l.name)}</b>`;
function bzLeadsHTML() {
if (!BZ.leads) return '<p class="tv-hint">לא הצלחנו לטעון את הפניות.</p><button type="button" class="btn btn-line sm" data-bz-retry>לנסות שוב</button>';
const leads = BZ.leads, hint = BZ.stats ? '<p class="sm tc-note">מי שרק פתח את מספר הטלפון נספר ב"נתונים", בלי שם, ולכן לא מופיע כאן.</p>' : '';
if (!leads.length) return '<p class="tv-hint">כשמישהו יפנה בצ׳אט או יגיש הצעה על המודעות שלך, הוא יופיע כאן.</p>' + hint;
const m = crmLoad(), today = ilDay(new Date()), due = l => { const f = (m[l.key] || {}).follow; return !!f && f <= today; }, dueTag = '<span class="sm crm-due">הגיע זמן לחזור</span>';
const chatBtn = l => l.chat ? `<button type="button" class="btn btn-ghost sm" data-chat="${l.chat}">לשיחה</button>` : '';
const list = () => { const ls = bzShown(); return ls.length ? `<ul class="bz-leads">${ls.map(l => { const s = bzStage(l.key), [d, t] = bzWhen(l.at); return `<li class="bz-lead" data-lead="${l.key}">
<span class="bz-l-at"><time datetime="${escH(l.at || '')}">${d} <span class="num">${t}</span></time></span>
<span class="bz-l-who">${bzName(l)}<small>${escH(l.title)}</small></span>
<span class="bz-l-how"><i class="ti ti-${l.chat ? 'message-2' : 'gavel'}" aria-hidden="true"></i>${escH(l.src)}</span>
<span class="bz-l-st"><span class="st bz-st-${s}">${bzStageName(s)}</span>${due(l) ? dueTag : ''}</span>
<span class="bz-l-act"><button type="button" class="btn btn-line sm" data-bz-act="${s === 'done' ? 'new' : 'done'}">${s === 'done' ? 'החזרה לחדש' : 'סימון כטופל'}</button>${chatBtn(l)}</span></li>`; }).join('')}</ul>` : '<p class="tv-hint">אין פניות בסינון הזה.</p>'; };
const board = () => `<div class="crm-board" data-bz-scroll="board">${CRM_STAGES.map(([k, t]) => { const ls = leads.filter(l => bzStage(l.key) === k); return `<div class="crm-col"><h4>${t} <small>${ls.length}</small></h4>${ls.map(l => { const r = m[l.key] || {}; return `<div class="crm-card${due(l) ? ' due' : ''}" data-lead="${l.key}">
${bzName(l)}<small>${escH(l.title)} · ${escH(l.src)}</small>
<label class="sm">שלב <select data-crm="stage">${CRM_STAGES.map(([v, n]) => `<option value="${v}"${v === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
<label class="sm">מעקב <input type="date" data-crm="follow" value="${escH(r.follow || '')}"></label>${due(l) ? dueTag : ''}
<textarea data-crm="note" rows="2" maxlength="500" placeholder="הערה" aria-label="הערה">${escH(r.note || '')}</textarea>${chatBtn(l)}</div>`; }).join('')}</div>`; }).join('')}</div>`;
return `<div class="bz-bar"><div class="seg" role="group" aria-label="תצוגה">${[['list', 'רשימה', 'list-details'], ['board', 'לוח', 'layout-kanban']].map(([k, t, ic]) => `<button type="button" data-bz-view="${k}" aria-pressed="${BZ.view === k}"><i class="ti ti-${ic}" aria-hidden="true"></i> ${t}</button>`).join('')}</div>
${BZ.view === 'list' ? `<div class="bz-chips" role="group" aria-label="סינון">${[['all', 'הכול'], ['new', 'חדשות'], ['done', 'טופלו']].map(([k, t]) => `<button type="button" class="chip" data-bz-filter="${k}" aria-pressed="${BZ.filter === k}">${t} <small>${leads.filter(l => bzPass(l, k)).length}</small></button>`).join('')}</div>` : ''}</div>
${BZ.view === 'list' ? list() : board()}
<div class="offer-acts"><button type="button" class="btn btn-line sm" data-crm-csv${bzShown().length ? '' : ' disabled'}><i class="ti ti-download" aria-hidden="true"></i> ייצוא ל-CSV (אקסל)</button></div>
<p class="sm tc-note">${BZ.no.stages ? 'השלבים, ההערות ותאריכי המעקב נשמרים במכשיר הזה בלבד.' : 'השלב של כל פנייה נשמר בחשבון שלך ומופיע בכל המכשירים. ההערות ותאריכי המעקב נשמרים במכשיר הזה בלבד.'}</p>${hint}`;
}
const bzCell = v => { let s = String(v == null ? '' : v).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\0]/g, '').replace(/\u00a0/g, ' '); if (/^[\t\r\n]|^\s*[=+\-@＝＋－＠]/.test(s)) s = "'" + s; return '"' + s.replace(/\r\n?/g, '\n').replace(/"/g, '""') + '"'; };
function bzCsv(leads) {
const m = crmLoad(), dmy = v => /^\d{4}-\d\d-\d\d$/.test(v || '') ? v.split('-').reverse().join('/') : '', tr = s => I18N.tr(s);
const rows = [['תאריך', 'שעה', 'שם', 'מודעה', 'איך פנו', 'סטטוס', 'מעקב', 'הערה'].map(tr)];
leads.forEach(l => { const r = m[l.key] || {}, d = new Date(l.at), ok = !isNaN(d);
rows.push([ok ? dmy(ilDay(d)) : '', ok ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' }).format(d) : '', l.name, l.title, tr(l.src), tr(bzStageName(bzStage(l.key))), dmy(r.follow), r.note]); });
return '\ufeff' + rows.map(r => r.map(bzCell).join(',')).join('\r\n') + '\r\n';
}
function bzExport() {
const blob = new Blob([bzCsv(bzShown())], { type: 'text/csv;charset=utf-8' }), name = `nexil-leads-${ilDay(new Date())}.csv`;
if (typeof saveOrShareFile === 'function') { saveOrShareFile(blob, name); return; }
const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const BZ_HTML = { stats: bzStatsHTML, leads: bzLeadsHTML };
function bzHold(box) {   // לא נוגעים עכשיו: מקלידים / בוחרים, באמצע לחיצה, או שחלון פתוח מעל
const a = document.activeElement;
return !!(a && box.contains(a) && a.matches('input,textarea,select')) || Date.now() - BZ.down < 5000 || !!document.querySelector('dialog[open]');
}
const BZ_FOC = ['data-crm', 'data-bz-act', 'data-chat', 'data-stats', 'data-bz-days', 'data-bz-view', 'data-bz-filter', 'data-crm-csv', 'data-bz-scroll', 'data-bz-retry'];
function bzFocusOf(box) {
const a = document.activeElement; if (!a || a === box || !box.contains(a)) return null;
const row = a.closest('[data-lead]'), at = BZ_FOC.find(n => a.hasAttribute(n));
return { key: row && row.dataset.lead, i: row ? $$('[data-lead]', box).indexOf(row) : -1, sel: at ? row ? `[${at}]${at === 'data-crm' ? `[${at}="${a.dataset.crm}"]` : ''}` : `[${at}="${a.getAttribute(at)}"]` : a.closest('.bz-table') ? '.bz-table>summary' : null };
}
function bzFocusBack(box, f) {
if (!f || !f.sel) return; let el;
if (f.i < 0) el = $(f.sel, box);
else { const rows = $$('[data-lead]', box), row = rows.find(r => r.dataset.lead === f.key) || rows[Math.min(f.i, rows.length - 1)]; el = (row && $(f.sel, row)) || $('[data-bz-filter][aria-pressed="true"]', box); }   // השורה יצאה מהסינון — לשורה שבאה במקומה
if (el) el.focus({ preventScroll: true });
}
function bzPaint(what, now) {   // now: פעולה של המשתמש — מיד. רענון — רק כשלא מפריע
const sec = $('#bizArea'), box = sec && $(`[data-bz="${what}"]`, sec); if (!box) return;
const blk = box.closest('.biz-blk'); if (what === 'stats') blk.hidden = !!BZ.no.stats;
const n = $('[data-bz-n]', blk); if (n) n.textContent = BZ.leads ? BZ.leads.length : '';
const html = BZ_HTML[what](); if (BZ.html[what] === html && box.firstChild) { BZ.late[what] = false; return; }
if (!now && bzHold(box)) { BZ.late[what] = true; return; }
const f = bzFocusOf(box), sc = $$('[data-bz-scroll]', box).map(e => [e.dataset.bzScroll, e.scrollLeft, e.scrollTop]);
const rows = $$('[data-lead]', box), first = rows.find(r => r.getBoundingClientRect().bottom > 0), top = !now && first && first !== rows[0] ? first.getBoundingClientRect().top : null;   // קוראים באמצע הרשימה — שורה חדשה למעלה לא מזיזה את המסך
box.innerHTML = html; BZ.html[what] = html; BZ.late[what] = false;
sc.forEach(([k, l, t]) => { const e = $(`[data-bz-scroll="${k}"]`, box); if (e) { e.scrollLeft = l; e.scrollTop = t; } });
if (top != null) { const r = $(`[data-lead="${first.dataset.lead}"]`, box), dy = r ? r.getBoundingClientRect().top - top : 0; if (Math.abs(dy) > 1) scrollBy({ top: dy, behavior: 'instant' }); }
bzFocusBack(box, f);
}
function bzFlush() { for (const k of Object.keys(BZ_HTML)) if (BZ.late[k]) bzPaint(k); }
async function bzRefresh() {
if (BZ.busy && Date.now() - BZ.busy < 30000) return; const t = BZ.busy = Date.now();   // בקשה שנתקעה לא עוצרת את הבאות
try { await bzFetch(); } finally { if (BZ.busy === t) BZ.busy = 0; }
bzPaint('stats'); bzPaint('leads');
}
function bzTick() {
const sec = $('#bizArea'); if (!sec) { clearInterval(BZ.timer); BZ.timer = 0; return; }   // יצאו מהחשבון — הטיימר נעצר
if (document.hidden || !sec.getClientRects().length) return Promise.resolve();
return bzRefresh();
}
function bzTimer() { clearInterval(BZ.timer); BZ.timer = setInterval(bzTick, BZ_EVERY); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#bizArea')) { bzTimer(); bzTick(); } });
document.addEventListener('pointerdown', () => { BZ.down = Date.now(); }, true);
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { BZ.down = 0; setTimeout(bzFlush, 80); }, true));   // אחרי ה-click, כדי שהכפתור לא יוחלף באמצע לחיצה
document.addEventListener('close', () => setTimeout(bzFlush, 0), true);   // חלון נסגר (האירוע לא מבעבע)
function bzStart(u) {   // משתמש אחר — מתחילים נקי (לא מערבבים פניות בין חשבונות)
if (BZ.uid !== u.id) Object.assign(BZ, { uid: u.id, applied: BZ.fid, leads: null, stats: null, srv: null, opt: {}, seen: null, tried: new Set(), open: {}, view: 'list', filter: 'all', days: 7, q: Promise.resolve() });
return ++BZ.seq;
}
const bzOpen = (k, def) => (k in BZ.open ? BZ.open[k] : def) ? ' open' : '';
const bzStatsBlock = () => `<details class="biz-blk" data-blk="stats"${bzOpen('stats', true)}><summary><b class="bz-cap">נתונים</b></summary><div data-bz="stats"></div></details>`;
const bzLeadsBlock = () => `<details class="biz-blk" data-blk="leads"${bzOpen('leads', true)}><summary><b>לידים</b> <small data-bz-n></small></summary><div data-bz="leads"></div></details>`;
function bzMount(sec) {   // אחרי שהאזור בדף
BZ.html = {}; BZ.late = {}; bzPaint('stats', true); bzPaint('leads', true); bzTimer();
sec.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.blk; if (k && sec.isConnected) BZ.open[k] = e.target.open; }, true);
sec.addEventListener('focusout', () => setTimeout(bzFlush, 0));
sec.addEventListener('input', e => { const c = e.target.closest('[data-lead]'); if (c && e.target.dataset.crm === 'note') bzLocal(c.dataset.lead, { note: e.target.value }); });   // כל הקשה נשמרת — הערה לא הולכת לאיבוד
sec.addEventListener('change', e => {
const c = e.target.closest('[data-lead]'), f = e.target.dataset.crm; if (!c || !f) return;
if (f !== 'stage') { bzLocal(c.dataset.lead, { [f]: e.target.value }); BZ.late.leads = true; return; }
bzSetStage(c.dataset.lead, e.target.value); bzPaint('leads', true); const a = document.activeElement; if (a && a.closest('.crm-board')) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
sec.addEventListener('click', e => {
const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
if (d.bzDays) { BZ.days = +d.bzDays; bzPaint('stats', true); }
else if (d.bzView) { BZ.view = d.bzView; bzPaint('leads', true); }
else if (d.bzFilter) { BZ.filter = d.bzFilter; bzPaint('leads', true); }
else if (d.bzAct) { bzSetStage(b.closest('[data-lead]').dataset.lead, d.bzAct); bzPaint('leads', true); toast(d.bzAct === 'done' ? 'הפנייה סומנה כטופלה' : 'הפנייה חזרה ל"חדש"'); }
else if ('bzRetry' in d) { b.disabled = true; bzRefresh().finally(() => { b.disabled = false; }); }
else if ('crmCsv' in d) bzExport();
});
const read = (fig, x) => {   // מעבר על הגרף (עכבר או אצבע): היום והמספר בכותרת
const days = (BZ.stats || {}).days || [], r = $('.bz-svg', fig).getBoundingClientRect(), n = days.length, out = $('.bz-read', fig); if (!n || !r.width) return;
const p = Math.min(n - 1, Math.max(0, Math.floor((x - r.left) / r.width * n))), i = DIR === 'ltr' ? p : n - 1 - p;
if (!out.dataset.def) out.dataset.def = out.textContent; out.textContent = `${bzDayLbl(days[i].day)}: ${nf.format(+days[i][fig.dataset.bzFig] || 0)}`;
$$('rect[data-i]', fig).forEach(q => q.classList.toggle('on', +q.dataset.i === i));
};
['pointermove', 'pointerdown'].forEach(ev => sec.addEventListener(ev, e => { const f = e.target.closest('[data-bz-fig]'); if (f) read(f, e.clientX); }));
sec.addEventListener('pointerout', e => { const f = e.target.closest('[data-bz-fig]'); if (!f || f.contains(e.relatedTarget)) return; const o = $('.bz-read', f); if (o.dataset.def) o.textContent = o.dataset.def; $$('rect.on', f).forEach(q => q.classList.remove('on')); });
}
const BZ_FAVLOG = 'nadlanplus_favlog';
function bzLogFav(siteId) {
const m = /^(uc|u)(\d+)$/.exec(String(siteId || '')); if (!m || !Backend.logEvent) return;
let a = []; try { a = JSON.parse(localStorage.getItem(BZ_FAVLOG)) || []; } catch (e) { /* ignore */ }
if (!Array.isArray(a)) a = []; if (a.includes(m[0])) return;
try { localStorage.setItem(BZ_FAVLOG, JSON.stringify([...a, m[0]].slice(-500))); } catch (e) { return; }   // אי אפשר לזכור — לא סופרים, כדי לא לספור פעמיים
Backend.logEvent(m[1] === 'uc' ? 'car' : 'home', m[2], 'fav');
}
const _toggleFav14 = toggleFav;
toggleFav = function (id) { const had = S.fav.has(id), r = _toggleFav14.apply(this, arguments); if (!had && S.fav.has(id)) bzLogFav(id); return r; };
const FOL = { on: false };
const folTxt = n => +n === 1 ? 'עוקב אחד' : `<b class="num">${nf.format(+n || 0)}</b> עוקבים`;
const folMine = slug => { const u = Backend.user(); return !!(u && u.store_slug && u.store_slug === slug); };
function folBtnHTML(b) {
if (b.followers == null || folMine(b.slug)) return '';
return `<button type="button" class="btn btn-line sm fol-btn" data-follow="${escH(b.slug)}" data-fol-name="${escH(b.name)}" aria-pressed="${!!b.mine}" aria-label="${b.mine ? 'במעקב' : 'לעקוב'}: ${escH(b.name)}"><i class="ti ${b.mine ? 'ti-user-check' : 'ti-user-plus'}" aria-hidden="true"></i><span>${b.mine ? 'במעקב' : 'לעקוב'}</span></button>`;
}
function folSync(slug, r) {
if (AG.a && (AG.a.slug || AG.slug) === slug) Object.assign(AG.a, { followers: r.followers, following: !!r.following });   // דף העסק מצויר שוב מהנתונים האלה
$$('[data-follow]').filter(b => b.dataset.follow === slug).forEach(b => {
b.setAttribute('aria-pressed', String(!!r.following)); b.setAttribute('aria-label', `${r.following ? 'במעקב' : 'לעקוב'}: ${b.dataset.folName}`);
$('i', b).className = 'ti ' + (r.following ? 'ti-user-check' : 'ti-user-plus'); $('span', b).textContent = r.following ? 'במעקב' : 'לעקוב';
});
$$('[data-fol-n]').filter(x => x.dataset.folN === slug).forEach(x => { x.innerHTML = folTxt(r.followers); (x.closest('li.fol-li') || x).hidden = !+r.followers; });
}
Object.assign(Live, {
async followAgency(slug, on) { const { data, error } = await this.sb.rpc('follow_agency', { p_slug: slug, p_on: !!on }); if (error) throw error; return data; },
async agencyDirectory(role, city, o = {}) {
const a = { p_role: role || null, p_city: city || null }; if (o.q) a.p_q = o.q; if (o.mine) a.p_mine = true;
let { data, error } = await this.sb.rpc('agency_directory', a);
if (error && (o.q || o.mine) && /PGRST202|could not find/i.test(`${error.code} ${error.message}`)) {   // השרת עוד בלי 033: מסננים כאן
if (o.mine) return [];
({ data, error } = await this.sb.rpc('agency_directory', { p_role: role || null, p_city: null })); if (!error) data = (data || []).filter(b => bizHit(b, normHe(o.q)));
}
if (error) throw error; return data || [];
}
});
{
const base = Demo.agencyDirectory, page = Demo.agencyPage;
const fols = (d, id) => (d.follows || []).filter(x => x.a === id);
Demo.agencyDirectory = async function (role, city, o = {}) {
const d = this.db(), id = s => (d.users.find(u => u.store_slug === s) || {}).id;
const src = o.mine && !role ? [...await base.call(this, null, city), ...await base.call(this, 'developer', city)] : await base.call(this, role, city);   // "במעקב שלי": גם יזמים
let rows = src.map(b => ({ ...b, followers: fols(d, id(b.slug)).length, mine: fols(d, id(b.slug)).some(x => x.u === d.session) }));
if (o.mine) rows = rows.filter(b => b.mine); if (o.q) rows = rows.filter(b => bizHit(b, normHe(o.q)));
return rows;
};
Demo.agencyPage = async function (slug) {
const a = await page.call(this, slug), d = this.db(), u = d.users.find(x => x.store_slug === slug); if (!a || !u) return a;
return Object.assign(a, { followers: fols(d, u.id).length, following: fols(d, u.id).some(x => x.u === d.session) });
};
Demo.followAgency = async function (slug, on) {
const d = this.db(), u = d.users.find(x => x.store_slug === slug && !x.blocked_at); if (!d.session || !u || u.id === d.session) throw new Error('not allowed');
d.follows = (d.follows || []).filter(x => !(x.a === u.id && x.u === d.session)); if (on) d.follows.push({ a: u.id, u: d.session }); this.save(d);
return { followers: fols(d, u.id).length, following: !!on };
};
}
document.addEventListener('click', async e => {
const pl = e.target.closest('a[href="#projects"],[data-go="projects"]'); if (pl && !pl.hasAttribute('data-prj-back') && PRJ.cur) { PRJ.cur = null; PRJ.cmp = []; if (curView === 'projects') renderProjects(); }
const b = e.target.closest('[data-follow]'); if (!b) return;
const slug = b.dataset.follow, on = b.getAttribute('aria-pressed') !== 'true';
if (!Backend.user()) { openAuth({ title: 'כדי לעקוב אחרי עסק — קודם נכנסים', next: 'agency:' + slug }); return; }
if (b._busy) return; b._busy = true; b.setAttribute('aria-busy', 'true');   // לא disabled: הפוקוס של המקלדת היה נעלם
try {
const r = await Backend.followAgency(slug, on); folSync(slug, r); toast(on ? 'העסק נוסף למעקב שלך' : 'העסק הוסר מהמעקב שלך');
if (ADIR.mine && curView === 'agents' && !on) { await dirRender(); if (!dlg.open) $('#dirMine')?.focus(); }
}
catch (ex) { console.warn('מעקב', ex); toast('לא הצלחנו לעדכן את המעקב. נסו שוב.'); }
finally { b._busy = false; b.removeAttribute('aria-busy'); }
});
{   // נכנסו או יצאו בזמן שהמדריך פתוח: מצב המעקב בכרטיסים מתעדכן (לא בכל חזרה ללשונית)
let uid = null;
Backend.onChange(() => { const u = Backend.user(), id = u ? u.id : null; if (id === uid) return; uid = id; if (!u) ADIR.mine = false; if (curView === 'agents') dirRender();
const s = AG.slug; if (s && dlg.open && $('.ag-page', dlgBody)) Backend.agencyPage(s).then(a => { if (a && a.followers != null && AG.slug === s) folSync(s, a); }).catch(e => console.warn('מצב המעקב', e)); });   // גם בדף עסק פתוח
}
const BIZ_IDX = { at: 0, rows: [], p: null };
function bizIndex() {
if (BIZ_IDX.p && Date.now() - BIZ_IDX.at < 300000) return BIZ_IDX.p;
BIZ_IDX.at = Date.now();
return BIZ_IDX.p = (async () => { await agReady; BIZ_IDX.rows = await Backend.agencyDirectory(null, null); })().catch(e => { console.warn('רשימת העסקים', e); BIZ_IDX.p = null; });
}
const nameHit = (n, k) => { const s = ' ' + normHe(n); return s.includes(' ' + k) || (k.length > 2 && s.includes(k)); };
const bizHit = (b, k) => !k || nameHit(b.name, k);
function findBiz(text) {
const k = normHe(text); if (k.length < 2) return [];
const where = b => (b.areas || [])[0] ? ' · ' + b.areas[0] : '';
return [...BIZ_IDX.rows.filter(b => bizHit(b, k)).slice(0, 3).map(b => ({ t: 'agent', own: true, role: b.role, slug: b.slug, n: b.name, s: (b.role === 'dealer' ? 'סוכנות רכב' : 'משרד תיווך') + where(b) })),
...PRJ.list.filter(p => nameHit(p.name, k)).slice(0, 2).map(p => ({ t: 'prj', own: !p.sample, id: p.id, n: p.name, s: 'פרויקט חדש · ' + p.city }))];
}
init();
})();
