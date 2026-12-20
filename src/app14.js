/* =====================================================================
   משימה 7 — אפליקציה, דפי עיר ומדידת כניסות
   - דפי עיר (tel-aviv.html וכו', נוצרים ב-build.py): window.NP_PAGE = { city, title, cities }
     הדף נפתח ישר על נכסים באותה עיר, עם כותרת משלו וקישורים לערים האחרות
   - service worker (sw.js): התקנה כאפליקציה ועבודה בלי אינטרנט
   - כפתור "התקנת האפליקציה" (אנדרואיד/מחשב) והסבר לאייפון
   - מדידת כניסות בלי עוגיות: כבויה עד שמגדירים את CONFIG.analytics (דורש חשבון — באישור אריאל)
   ===================================================================== */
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

/* ----- התקנה כאפליקציה ----- */
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* ----- 20.12.2026: עדכון אוטומטי. באייפון האפליקציה ממסך הבית נשארת פתוחה ברקע עם הקוד הישן, ולכן תיקון לסרגל התחתון לא הגיע לאריאל.
   בכל פתיחה ובכל חזרה לאפליקציה (אחרי 15 שניות ברקע) בודקים את version.json בלי זיכרון; אם יש גרסה חדשה — טוענים מחדש,
   אבל לא באמצע משהו (חלון פתוח, הקלדה, תפריט, Reels). פעם אחת לכל גרסה בכל 2 דקות, כדי שלא תהיה לולאה בזמן שהשרת מתעדכן. ----- */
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

/* ----- מדידת כניסות בלי עוגיות (כבוי כברירת מחדל) -----
   מומלץ: { provider: 'goatcounter', code: 'הקוד-שלכם' } — חינמי לעסק קטן, בלי עוגיות, ומתועד לספירת מעברי # (https://www.goatcounter.com/code/spa).
   אפשרות שנייה: { provider: 'cloudflare', token: '...' }
   שני השירותים לא משתמשים בעוגיות, ולכן לא נדרשת הודעת עוגיות. לפני הפעלה: לעדכן את מדיניות הפרטיות. */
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
/* ----- תיקוני נגישות כלליים (ת"י 5568 / WCAG 2.0 AA) ----- */
function a11yFixes() {
  // מחוונים (סליידרים) במחשבונים: שם נגיש מהכותרת שמעליהם, והערך המעוצב מתוך <output>
  $$('.fld').forEach((f, i) => {
    const inp = $('input[type=range]', f), lab = $('.lbl span', f), out = $('output', f);
    if (!inp || !lab || inp.labels.length || inp.getAttribute('aria-label')) return;
    if (!lab.id) lab.id = 'fldl' + i; inp.setAttribute('aria-labelledby', lab.id);
    if (out) { const sync = () => inp.setAttribute('aria-valuetext', out.textContent.trim() || inp.value); inp.addEventListener('input', () => requestAnimationFrame(sync)); requestAnimationFrame(sync); }
  });
}
function initV7() { initCityPage(); cityFooterLinks(); initPWA(); initAnalytics(); a11yFixes(); }
