/* ===== חבילה 3ב: פרסום מודעה בחלון צף עם שלבים (16.12.2026) =====
   החלון משותף לנכס ולרכב. הטופס עצמו (שדות, שמירה, בדיקות חובה) נשאר ב-app18 / app22;
   כאן רק החלון, השלבים, הטיוטה, הסגירה ומסך ההצלחה. */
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
  // החלקה למטה על ראש החלון (טלפון) — סוגרת
  const sheet = d.firstElementChild, head = d.querySelector('.pub-head'); let y0 = null, dy = 0;
  head.addEventListener('touchstart', e => { if (e.target.closest('button')) return; y0 = e.touches[0].clientY; dy = 0; sheet.style.transition = 'none'; }, { passive: true });
  head.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
  head.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 110) pubTryClose(); });
  return d;
})();

/* פותח את החלון ומחזיר את גוף החלון שאליו נכתב הטופס */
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

/* שלבים: כל <section class="pub-step" data-title> בטופס הוא שלב */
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
/* אם בשליחה נמצא שדה חסר בשלב אחר — עוברים אליו */
function pubShowField(el) { const s = el && el.closest('.pub-step'); if (!s || !PUB.form) return; const i = $$('.pub-step', PUB.form).indexOf(s); if (i >= 0 && i !== PUB.step) pubGo(i, true); }

/* כפתורים בתחתית החלון */
function pubFootHTML(submitLabel) {
  return `<p class="pub-del-note">מ-31.12.2026 כל מודעה מוצגת 30 יום מהשליחה הראשונה, ואז נמחקת לגמרי עם התמונות והנתונים. עריכה לא מאריכה את התקופה.</p><div class="form-err" role="alert" hidden></div>
    <div class="pub-foot"><button type="button" class="btn btn-line" data-pub-back><i class="ti ti-arrow-right"></i>חזרה</button>
      <button type="button" class="btn btn-primary" data-pub-next>המשך<i class="ti ti-arrow-left"></i></button>
      <button type="submit" class="btn btn-primary pub-submit"><i class="ti ti-send"></i>${submitLabel}</button></div>`;
}

/* תצוגה מקדימה בשלב האחרון */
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

/* מחיר למ״ר מתעדכן מיד */
function pubPpm(f) {
  const out = $('.pub-ppm', f); if (!out) return;
  const upd = () => { const p = +f.price.value, s = +f.sqm.value, m = (f.querySelector('[name=mode]:checked') || {}).value, rent = m === 'rent' || (m === 'commercial' && f.sub.value === 'rent');
    out.textContent = p > 0 && s > 0 ? `${fmtPrice(Math.round(p / s))} ${rent ? 'למ״ר לחודש' : 'למ״ר'} (לפי ${nf.format(s)} מ״ר)` : s > 0 ? '' : 'אם תמלאו שטח בשלב "פרטים", נחשב כאן מחיר למ״ר.'; };
  f.addEventListener('input', e => { if (['price', 'sqm'].includes(e.target.name)) upd(); }); f.addEventListener('change', upd); upd();
}

/* חדרים: כפתורי מספרים (1–5+) ו"וחצי"; הרשימה המלאה נשארת לשמירה (ול-5 ומעלה) */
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

/* ----- טיוטה במכשיר (רק למודעה חדשה): כל שדה נשמר, רענון לא מוחק ----- */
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

/* מסך הצלחה — נשארים באותו עמוד */
function pubDone(kind) {
  pubDraftClear(kind); PUB.form = null; PUB.dirty = false; $('.pub-side', pubDlg).innerHTML = ''; $('.pub-prog', pubDlg).hidden = true;
  $('#pubTitle').textContent = 'המודעה נשלחה';
  $('#pubBody').innerHTML = `<div class="pub-done"><span class="pub-done-ic"><i class="ti ti-circle-check"></i></span>
    <h3>${kind === 'car' ? 'מודעת הרכב' : 'המודעה'} נשלחה לאישור</h3><p>אנחנו עוברים על כל מודעה לפני שהיא עולה לאוויר. נעדכן כשהיא תופיע באתר.</p><p class="pub-del-note">מ-31.12.2026 כל מודעה מוצגת 30 יום מהשליחה הראשונה, ואז נמחקת לגמרי עם התמונות והנתונים. עריכה לא מאריכה את התקופה.</p>
    <div class="pub-done-btns"><button type="button" class="btn btn-primary" data-pub-view><i class="ti ti-eye"></i>צפה במודעה</button><button type="button" class="btn btn-line" data-pub-close>סגור</button></div></div>`;
  if (curView === 'account') renderAccount();
}

/* סמל לכל סוג נכס (אריחי "סוג נכס") */
const KIND_IC = [['דירת גן', 'ti-plant-2'], ['גג', 'ti-building-skyscraper'], ['פנטהאוז', 'ti-building-skyscraper'], ['דופלקס', 'ti-stairs'], ['טריפלקס', 'ti-stairs-up'], ['סטודיו', 'ti-armchair'],
  ['יחידת דיור', 'ti-door'], ['יחידת נופש', 'ti-beach'], ['קוטג', 'ti-home'], ['דו משפחתי', 'ti-home-2'], ['משק', 'ti-tractor'], ['מגרש', 'ti-map-2'], ['דיור מוגן', 'ti-heart-handshake'],
  ['בניין', 'ti-building-community'], ['מרתף', 'ti-stairs-down'], ['קבוצת רכישה', 'ti-users-group'], ['מחסן', 'ti-building-warehouse'], ['חניה', 'ti-parking'], ['חניון', 'ti-parking'],
  ['משרד', 'ti-briefcase'], ['חנות', 'ti-building-store'], ['אולם', 'ti-building-store'], ['קליניקה', 'ti-stethoscope'], ['תעשייה', 'ti-building-factory'], ['לוגיסטיקה', 'ti-truck'],
  ['עבודה משותף', 'ti-users'], ['מסעדה', 'ti-tools-kitchen-2'], ['מזון', 'ti-tools-kitchen-2'], ['מלון', 'ti-bed'], ['חקלאית', 'ti-plant'], ['יופי', 'ti-sparkles'], ['כושר', 'ti-barbell'],
  ['שירותים', 'ti-briefcase'], ['הסעות', 'ti-bus'], ['חינוך', 'ti-school'], ['אונליין', 'ti-world'], ['זכיינות', 'ti-building-store'], ['דירה', 'ti-building']];
function kindIcon(k) { const m = KIND_IC.find(([x]) => String(k).includes(x)); return m ? m[1] : 'ti-category'; }
