/* =====================================================================
   מערכת הפרסום
   1. מפרסמים: טופס בקשה בעמוד "פרסום באתר" עם תצוגה מקדימה חיה של המודעה. נשלח כמו שאר הטפסים (Formspree).
   2. מודעות מאושרות נקראות מ-data/ads.json. מודעה מוצגת רק אם approved: true והתאריך בטווח.
      כל מודעה מסומנת "מודעה", והקישור מסומן rel="sponsored". אם אין מודעה למקום — "המקום פנוי לפרסום".
   3. לבעלי האתר: כלי לבניית מודעה (נפתח בכתובת ?ads-admin) — ממלאים, רואים תצוגה, מעתיקים לקובץ ads.json.
   חבילה 7: אותן מודעות מוצגות גם ב-Reels (slot listings בנדל״ן, cars ברכב), פרסומת אחת אחרי כל 8 — ראו app21.
   שדה video (לא חובה, קישור https ל-mp4): בריל מתנגן בלי קול רק כשהכרטיס על המסך; image משמש כתמונת פתיחה.
   מקומות (slot): listings (באנר בעמוד הנכסים), mortgage (ליד מחשבון המשכנתא), lawyer (כונס נכסים ובלוג), abroad (מדור חו״ל), cars (מדור רכב).
   ===================================================================== */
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
// "מקום פנוי לפרסום" מוצג רק לבעלי עסקים (מתווך, יזם, סוחר) ולמנהל — לא לגולש רגיל (אריאל, 9.12.2026)
function adSeesFreeSlots() { const u = typeof Backend !== 'undefined' && Backend.user && Backend.user(); return !!u && ['broker', 'developer', 'dealer', 'admin'].includes(u.role); }
async function loadAds() {
  try { const r = await fetch('data/ads.json', { cache: 'no-cache' }); if (r.ok) { const j = await r.json(); LIVE_ADS = Array.isArray(j.ads) ? j.ads : []; } } catch (e) { /* בלי קובץ: מקומות פנויים */ }
  try { if (typeof Backend !== 'undefined') LIVE_ADS = LIVE_ADS.concat((await Backend.ads()).map(a => ({ ...a, start: a.start_date, end: a.end_date }))); } catch (e) { /* בלי שרת */ }
  renderAdsLive();
}

/* ----- טופס בקשת פרסום ----- */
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

/* ----- כלי לבעלי האתר: בניית מודעה מאושרת ל-ads.json (נפתח ב-?ads-admin) ----- */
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
