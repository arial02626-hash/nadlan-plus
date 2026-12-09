/* ===== סינון מתקדם — נכסים ורכב (אריאל, 9.12.2026) =====
   כפתור "סינון מתקדם" עם מונה, פאנל שנפתח מתחת לסרגל הכלים, וניקוי בלחיצה.
   נכסים: קומה, מאפיינים (מעלית, ממ״ד, חניה…), מחיר למ״ר, עלה לאחרונה, רק עם תמונות של המפרסם.
   רכב: שנה, קילומטראז׳, יד, מחיר מינימלי, מנוע, תיבת הילוכים, עלה לאחרונה. */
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
