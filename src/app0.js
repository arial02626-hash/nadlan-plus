/* =====================================================================
   NexIL — חבילה 11: שפות (עברית / English / العربية)
   השפה נבחרת בסקריפט קטן בראש הדף (src/build.py): ?lang=en|ar|he, אחרת מה שנשמר בדפדפן.
   עברית היא שפת המקור: הקוד כותב עברית כרגיל. בשפה אחרת נטען i18n/en.json או i18n/ar.json,
   וכל טקסט שמופיע בדף (וגם placeholder / aria-label / title / alt) מוחלף בתרגום שלו.
   - התאמה מלאה למחרוזת, או לדפוס ("נשארו {0} ימים"), או לכל החלקים העבריים שבה (למשל "4 חדרים · קומה 2").
   - לא נוגעים בתוכן של משתמשים: כל מה שמסומן translate="no" (הודעות צ׳אט, המלצות, הערות).
   - ערכי נתונים בקוד נשארים בעברית (למשל סוג נכס "דירה"), ולכן החיפוש והסינון לא משתנים.
   הוספת טקסט חדש: כותבים בעברית בקוד, מריצים python scripts/i18n_extract.py ומוסיפים תרגום ל-en.json ול-ar.json.
   ===================================================================== */
/* הגדרות הדף (העיר, רשימת הערים) מגיעות כנתונים ולא כקוד: מדיניות האבטחה באחסון (hosting/) חוסמת קוד מוטמע */
try { const d = document.getElementById('npPage'); if (d) window.NP_PAGE = JSON.parse(d.textContent); } catch (e) { /* דף בלי הגדרות */ }
/* תמונה שלא נטענה: data-err="rm" מוסרת (נשאר האיור שמתחתיה), data-err="hide" מוסתרת. במקום onerror בתוך ה-HTML, מאותה סיבה */
document.addEventListener('error', e => { const t = e.target, k = t && t.dataset && t.dataset.err; if (k === 'rm') t.remove(); else if (k === 'hide') t.style.display = 'none'; }, true);
const LANG = /^(en|ar)$/.test(window.NP_LANG) ? window.NP_LANG : 'he';
const LOCALE = { he: 'he-IL', en: 'en-IL', ar: 'ar-IL-u-nu-latn' }[LANG];   // בערבית ספרות 0–9 (כמקובל בישראל)
const DIR = LANG === 'en' ? 'ltr' : 'rtl';
const HE_ONLY = LANG === 'he' ? '' : ' lang="he" dir="rtl" translate="no"';   // טקסט שנשאר בעברית (כתבות, מסמכים משפטיים)
// מה שמשתמש כתב (רחוב, תיאור, "על העסק"): לא מתורגם, והכיוון לפי הטקסט עצמו. UC(true) רק במודעה/עסק של משתמש — נתוני דוגמה כן מתורגמים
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
  // כל קטע עברי לבד (בין מספרים, אותיות לועזיות וסימנים כמו · | ₪ %). רק אם כולם מתורגמים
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
  // value מתורגם רק בכפתור (input submit/button), content רק בתיאור הדף; ערך של שדה טופס או <option> לעולם לא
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
    // חלונות של הדפדפן (אישור / שאלה) לא עוברים דרך הדף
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
  // חיפוש חופשי באנגלית/ערבית: "Haifa 3 rooms" → "חיפה 3 חדרים". שמות ומילים שבמילון (ערים, יצרנים, ממשק) חוזרים לעברית, השאר נשאר כמו שהוא
  let REV = null;
  const STOP = new Set(['in', 'on', 'at', 'to', 'for', 'of', 'the', 'a', 'an', 'and', 'with', 'from', 'near', 'في', 'من', 'على', 'إلى', 'مع', 'و']);
  const rn = s => s.toLowerCase().replace(/[’']/g, '').replace(/[-‐–—]/g, ' ').replace(/[.,:;!?()"״]/g, '').replace(/\s+/g, ' ').trim();
  function toHe(q) {
    if (LANG === 'he' || !T || !q || HEB.test(q)) return q;
    if (!REV) {
      REV = new Map();
      const add = (e, k) => { if (e.length >= 2 && !STOP.has(e) && !/\d/.test(e) && !REV.has(e)) REV.set(e, k); };
      // מילים נפוצות בחיפוש שהמילון לא מכיר או מתרגם אחרת ("Home" = דף הבית)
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

/* בורר השפה בראש האתר: שומר את הבחירה ונטען מחדש באותו עמוד (כולל #עמוד ו-?listing=...) */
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
