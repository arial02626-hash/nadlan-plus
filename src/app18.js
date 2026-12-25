/* =====================================================================
   הרשמה, כניסה ו"החשבון שלי": בעלי נכסים, מתווכים ויזמים
   - כניסה במייל (בלי סיסמה): בפרויקט אמיתי נשלח קישור כניסה; בהדגמה נכנסים מיד
   - פרופיל: שם, טלפון, משרד/חברה, ולמתווך — מספר רישיון (חובה לפי חוק המתווכים)
   - מודעות: הוספה עם תמונות, עריכה, הורדה. כל מודעה נשלחת לאישור לפני שהיא עולה
   ===================================================================== */
VIEWS.account = 'החשבון שלי'; VIEWS.admin = 'ניהול האתר';
let ACC = { editing: null, newPhotos: [], keptPhotos: [] };

/* ----- חלון כניסה / הרשמה: מייל + סיסמה, או Google ----- */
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
// סגרו בלי להיכנס: לא פותחים משהו מפתיע אחר כך. האירוע מגיע באיחור, ולכן אם כבר נפתח חלון אחר (מהמודעה לכניסה) הוא לא נוגע בו
dlg.addEventListener('close', () => setTimeout(() => { if (!dlg.open && !Backend.user()) sessionStorage.removeItem('np_next'); }, 0));
/* קישור ממייל (אישור הרשמה / איפוס / שינוי מייל): ‎#confirm?token_hash=…&type=…
   האישור קורה רק בלחיצה של המשתמש — כך סורקי מייל (Gmail ועוד) שפותחים קישורים מראש לא "שורפים" אותו */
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
/* אחרי חזרה מ-Google או מקישור במייל (OA ב-app17) */
async function backFromLogin() {
  const b = OA.back, u = Backend.user();
  if (!b && OA.at && OA.type && backendLive()) { confirmDlg(OA.type, () => Backend.useTokens(OA.at, OA.rt)); return; }
  if (!OA.ok) {
    const err = OA.google ? 'הכניסה עם Google לא הושלמה. אפשר לנסות שוב, או להיכנס עם מייל וסיסמה.' : LINK_ERR;
    if (u) toast(err); else openAuth({ next: b && b.next || undefined, role: b && b.role || undefined, err }, b && b.tab === 'signup' ? 'signup' : 'login'); return;
  }
  // נרשמו עכשיו עם Google, ולפני כן בחרו "אני מתווך / יזם / סוחר": Google לא מעבירה את הבחירה, אז שומרים אותה כאן. חשבון קיים לא משתנה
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
// פותחים את העורך בסוף renderAccount (ולא ב-setTimeout — בשרת הטעינה איטית והעורך עוד לא קיים)
function openEditorAfterRender(kind) { ACC.kind = kind; (kind === 'car' ? openCarEditor : openEditor)(); }   // חלון צף מעל העמוד הנוכחי (חבילה 3ב)
function needProfile() { toast('לפני פרסום משלימים פרופיל: שם וטלפון'); if (curView !== 'account') goTo('account'); setTimeout(() => $('#profForm input')?.focus(), 400); }
function startCarPublish() { if (SRV === 'wait' || SRV === 'down') whenServer(startCarPublish); else if (Backend.user()) openEditorAfterRender('car'); else openAuth({ title: 'פרסום רכב — קודם נכנסים', next: 'car', role: 'owner' }); }
function startPublish() { if (SRV === 'wait' || SRV === 'down') whenServer(startPublish); else if (Backend.user()) openEditorAfterRender('home'); else openAuth({ title: 'פרסום נכס — קודם נכנסים', next: 'new' }); }

/* ----- "החשבון שלי" ----- */
const profileIncomplete = u => !u.full_name || !u.phone || (u.role === 'broker' && !u.license_no);
const premiumActive = u => u && u.premium_until && u.premium_until >= new Date().toISOString().slice(0, 10);
/* supabase שולח אירוע חיבור גם בכל חזרה ללשונית ובכל חידוש אסימון. אם זה אותו משתמש — לא מציירים מתחת לידיים:
   רק כשעומדים בראש הדף, בלי שדה פעיל, בלי טקסט שעוד לא נשמר ובלי חלון פתוח */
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

/* ----- טופס מודעה ----- */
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

/* ----- חיבור ----- */
function syncAuthButtons() {
  const u = Backend.user();
  $$('[data-open="login"]:not(.mb-me)').forEach(b => { const t = b.childNodes[b.childNodes.length - 1]; if (t && t.nodeType === 3) t.textContent = u ? 'החשבון שלי' : 'כניסה'; else b.lastChild.textContent = u ? 'החשבון שלי' : 'כניסה'; });
}
/* כפתורי כניסה, הצטרפות ופרסום. נרשם כבר בטעינת הדף ולא ב-initAccount, כדי שגם לחיצה מוקדמת תגיע לכאן ולא לטפסים הישנים של app3 */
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
