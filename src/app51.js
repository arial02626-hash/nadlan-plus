/* ===== חבילה 10: טופס הצעת מחיר לפרסום פרויקט (ליזמים וקבלנים) =====
   הטופס נשמר ב-leads (type 'project_ad') והמנהל מקבל מייל. ההצעה נשלחת ידנית על ידי הבעלים, לא אוטומטית, ואין מחירים באתר. */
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
