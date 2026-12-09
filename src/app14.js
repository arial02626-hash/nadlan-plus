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
function installButtons(show) { $$('[data-install]').forEach(b => { b.hidden = !show; }); }
function initPWA() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker לא נרשם', e)));
  }
  const btn = '<button type="button" class="install-btn" data-install hidden><i class="ti ti-device-mobile-down"></i>התקנת האפליקציה</button>';
  const nav = $('#nav'); if (nav) nav.insertAdjacentHTML('beforeend', btn);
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
