/* ===== חבילה 3ג: מצב הדגמה — דגל אחד (16.12.2026) =====
   CONFIG.demoMode (app1) = DEMO_MODE. כש-false: אין סרגל הדגמה, אין נכסים/רכבים/פרויקטים/כונס/כתבות לדוגמה,
   ואין גרפים או טבלאות עם מספרים לדוגמה (מסומנים data-demo-only ב-body.html; data-nodemo = מה שמוצג במקומם).
   נתוני הדוגמה עצמם לא נמחקו מהקוד — רק לא מוצגים. */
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

/* ===== חבילה 3ג: רשתות חברתיות (src/social.json → SOCIAL_LINKS) ודפים משפטיים בכתובת משלהם ===== */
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

/* ===== חבילה 3ג: כתובת לכל מודעה — ?listing=<id> / ?car=<id> (history.pushState) =====
   פתיחת מודעה משנה את הכתובת; "אחורה" סוגר את החלון וחוזר לרשימה; סגירה ב-X מחזירה את הכתובת. קישורי ?l= ישנים עדיין עובדים. */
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
