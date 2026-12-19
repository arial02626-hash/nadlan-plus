/* =====================================================================
   שיתוף מודעות ברשתות + שרטוט תוכנית דירה במודעה
   A. כפתור "שיתוף" בכל מודעה (נכס, רכב, פרויקט): וואטסאפ, פייסבוק, X, לינקדאין, טלגרם, מייל, העתקת קישור;
      אינסטגרם וטיקטוק — דרך תפריט השיתוף של הטלפון (אין להם קישור שיתוף מהאתר), ובמחשב הקישור מועתק.
      הקישור פותח את המודעה ישירות: ?l=<id> / ?car=<id> / ?prj=<id>
   B. שרטוט תוכנית דירה בטופס המודעה ("החשבון שלי"): קירות, חדרים, שמות חדרים, מחק, ביטול. נשמר כתמונה.
      בדף הנכס התוכנית מוצגת רק אם המפרסם העלה או שרטט אחת — בלי סכמה ריקה.
   ===================================================================== */

/* ---------------- A. שיתוף ---------------- */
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

/* קישור ישיר למודעה: פותחים אחרי שהנתונים נטענו */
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

/* ---------------- B. שרטוט תוכנית דירה ---------------- */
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

/* תוכנית בטופס המודעה (נקרא מ-openEditor ב-app18) */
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
/* תוכנית בדף הנכס — רק כשיש */
const listingPlanHTML = l => l.plan ? `<div class="ld-more"><section class="ld-plan"><h4>תוכנית הדירה</h4><a href="${escH(l.plan)}" target="_blank" rel="noopener"><img src="${escH(l.plan)}" alt="תוכנית הדירה, ${escH(l.street)}" loading="lazy"></a><small>תוכנית שהוסיף המפרסם. לחיצה פותחת בגודל מלא.</small></section></div>` : '';

function initShare() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-shr]');
    if (b) { e.preventDefault(); e.stopPropagation(); const i = b.dataset.shr.indexOf(':'); openShare(b.dataset.shr.slice(0, i), b.dataset.shr.slice(i + 1)); return; }
    const n = e.target.closest('[data-shr-net]'); if (n) { e.preventDefault(); shareNet(n.dataset.shrNet); }
  }, true);   // לפני הלחיצה על הכרטיס עצמו
  initPlanField(); openSharedFromUrl();
}
