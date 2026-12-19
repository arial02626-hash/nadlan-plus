/* =====================================================================
   סיור וירטואלי — שלב 3: נכס שעוד לא נבנה (docs/סיור_וירטואלי_תלת_מימד.md)
   תוכנית דירה (תמונה) → קנה מידה → סימון קירות → דלתות וחלונות → "הקמה" לתלת־ממד
   קטלוג חומרים וגרסאות עיצוב, הליכה בגוף ראשון עם התנגשות בקירות, "בית בובות" מלמעלה, כיוון שמש.
   ייבוא מודל של האדריכל (GLB). הכול רץ בדפדפן, בלי שרת ובלי עלות.
   three.js 0.180 + תוספים (OrbitControls, GLTFLoader) מאותו importmap של שלב 2 — בלי תלות חדשה.
   כל מה שמוצג כאן מסומן "הדמיה".
   ===================================================================== */
const PL_H = 2.7, PL_T = .15, PL_DOOR = .9, PL_WIN = 1.4, PL_SILL = .9, PL_HEAD = 2.1, PL_EYE = 1.6;
const FLOORS = {
  oak:      { n: 'פרקט אלון', c: ['#B98A5E', '#A97B52', '#C4976B'] },
  porcelain:{ n: 'פורצלן בהיר', c: ['#DCD8D2', '#D2CEC8'] },
  grey:     { n: 'פורצלן אפור', c: ['#9C9C99', '#91918E'] },
  terrazzo: { n: 'טרצו', c: ['#E6E1DA'] },
  concrete: { n: 'בטון מוחלק', c: ['#B4B2AE'] }
};
const WALLS = { white: ['לבן', '#F4F2EE'], cream: ['שמנת', '#EFE6D6'], grey: ['אפור בהיר', '#D9D9D6'], sage: ['ירוק מרווה', '#C9D3C0'], smoke: ['כחול עשן', '#C7D0DA'], blush: ['ורוד עתיק', '#E6D3D1'] };

/* ----- מרקמי ריצוף (מצוירים בקוד, 2×2 מ׳ לאריח מרקם) ----- */
function floorCanvas(id) {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), f = FLOORS[id], r = rng(id.length * 97);
  x.fillStyle = f.c[0]; x.fillRect(0, 0, S, S);
  if (id === 'oak') {
    const rows = 11, h = S / rows;
    for (let i = 0; i < rows; i++) { let px = -r() * 200; while (px < S) { const w = 140 + r() * 160; x.fillStyle = f.c[Math.floor(r() * f.c.length)]; x.fillRect(px, i * h, w, h); x.strokeStyle = 'rgba(60,35,15,.35)'; x.strokeRect(px + .5, i * h + .5, w, h); for (let g = 0; g < 4; g++) { x.strokeStyle = 'rgba(80,50,25,.12)'; x.beginPath(); const gy = i * h + r() * h; x.moveTo(px, gy); x.bezierCurveTo(px + w / 3, gy + 3, px + w * 2 / 3, gy - 3, px + w, gy); x.stroke(); } px += w; } }
  } else if (id === 'porcelain' || id === 'grey') {
    const n = 2, s = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = f.c[(i + j) % f.c.length]; x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, S); x.moveTo(0, i * s); x.lineTo(S, i * s); x.stroke(); }
  } else {
    const dots = id === 'terrazzo' ? 1400 : 2600;
    for (let i = 0; i < dots; i++) { const t = r(); x.fillStyle = id === 'terrazzo' ? ['#9A8F84', '#C9B9A6', '#6F6A66', '#D9C7B8'][i % 4] : `rgba(${t > .5 ? 255 : 0},${t > .5 ? 255 : 0},${t > .5 ? 255 : 0},.05)`; const rad = id === 'terrazzo' ? 1 + r() * 4 : 2 + r() * 10; x.beginPath(); x.arc(r() * S, r() * S, rad, 0, 7); x.fill(); }
  }
  return cv;
}

/* ----- תוכנית לדוגמה: 4 חדרים, 10×7 מ׳ (100 פיקסלים = 1 מ׳) ----- */
const SAMPLE_PX = 100;
function samplePlanWalls() {
  const W = (a, b, ops = []) => ({ a, b, ops });
  return [
    W([100, 100], [1100, 100], [{ type: 'window', t: .25, w: 1.6 }, { type: 'window', t: .75, w: 1.6 }]),
    W([1100, 100], [1100, 800], [{ type: 'window', t: .75, w: 1.2 }]),
    W([1100, 800], [100, 800], [{ type: 'door', t: .58, w: 1 }, { type: 'window', t: .8, w: 1.6 }]),
    W([100, 800], [100, 100], [{ type: 'window', t: .5, w: 1.2 }]),
    W([600, 100], [600, 450], [{ type: 'door', t: .78, w: .9 }]),
    W([600, 450], [1100, 450], [{ type: 'door', t: .15, w: .9 }]),
    W([100, 450], [600, 450], [{ type: 'door', t: .42, w: .8 }]),
    W([600, 450], [600, 800], [{ type: 'door', t: .3, w: .8 }])
  ];
}
function samplePlanImage() {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 900);
  x.strokeStyle = '#222'; x.lineCap = 'square';
  for (const w of samplePlanWalls()) {
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, cuts = w.ops.map(o => [o.t * L - o.w * SAMPLE_PX / 2, o.t * L + o.w * SAMPLE_PX / 2, o.type]).sort((a, b) => a[0] - b[0]);
    let c = 0; x.lineWidth = 14;
    const seg = (s, e) => { x.beginPath(); x.moveTo(w.a[0] + ux * s, w.a[1] + uy * s); x.lineTo(w.a[0] + ux * e, w.a[1] + uy * e); x.stroke(); };
    for (const [s, e, ty] of cuts) {
      seg(c, s); c = e;
      if (ty === 'window') { x.lineWidth = 3; const n = [-uy * 5, ux * 5]; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(w.a[0] + ux * s + n[0] * k, w.a[1] + uy * s + n[1] * k); x.lineTo(w.a[0] + ux * e + n[0] * k, w.a[1] + uy * e + n[1] * k); x.stroke(); } x.lineWidth = 14; }
      else { x.lineWidth = 2; x.beginPath(); const px = w.a[0] + ux * s, py = w.a[1] + uy * s, ang = Math.atan2(uy, ux); x.arc(px, py, e - s, ang, ang + Math.PI / 2); x.stroke(); x.lineWidth = 14; }
    }
    seg(c, L);
  }
  x.fillStyle = '#444'; x.font = '600 30px Heebo, sans-serif'; x.textAlign = 'center';
  [['סלון ומטבח', 350, 640], ['חדר שינה', 350, 290], ['חדר שינה', 850, 290], ['חדר רחצה', 850, 640]].forEach(([t, a, b]) => x.fillText(t, a, b));
  x.strokeStyle = '#B03A48'; x.fillStyle = '#B03A48'; x.lineWidth = 2; x.beginPath(); x.moveTo(100, 50); x.lineTo(1100, 50); x.moveTo(100, 38); x.lineTo(100, 62); x.moveTo(1100, 38); x.lineTo(1100, 62); x.stroke();
  x.fillText('10.00 מ׳', 600, 40);
  x.font = '22px Heebo, sans-serif'; x.fillStyle = '#888'; x.fillText('תוכנית לדוגמה (הדמיה)', 600, 870);
  return cv;
}

/* ===================== עורך התוכנית (דו־ממד) ===================== */
const PE = { tool: 'scale', chain: null, hover: null, scalePts: [], view: { z: 1, px: 0, py: 0 }, undo: [], img: null };
function planTools() {
  return [['scale', 'ti-ruler-measure', 'קנה מידה'], ['wall', 'ti-line', 'קיר'], ['door', 'ti-door', 'דלת'], ['window', 'ti-window', 'חלון'], ['erase', 'ti-eraser', 'מחיקה'], ['pan', 'ti-hand-move', 'הזזה']];
}
const PE_HINT = {
  scale: 'לחצו על שתי נקודות בקצוות של קיר שהאורך שלו ידוע (למשל קו מידה בתוכנית), ואז כתבו את האורך במטרים.',
  wall: 'לחיצה אחרי לחיצה מציירת קירות רצופים. לחיצה כפולה או Esc מסיימת. הקירות נצמדים לקווים ישרים ולפינות קיימות.',
  door: 'לחצו על קיר כדי להוסיף דלת (90 ס״מ).', window: 'לחצו על קיר כדי להוסיף חלון (1.40 מ׳).',
  erase: 'לחצו על קיר, דלת או חלון כדי למחוק.', pan: 'גררו כדי להזיז את התוכנית. גלגלת או +/− לזום.'
};
function planEditorHTML() {
  const p = ED.plan;
  if (p.kind === 'model') return modelEditorHTML();
  if (!p.img && !PE.img) return `<div class="ed-grid"><div>
      <label class="ed-drop"><input type="file" id="plImg" accept="image/png,image/jpeg,image/webp"><i class="ti ti-file-upload"></i><b>העלאת תוכנית דירה</b><span>תמונה של התוכנית (PNG או JPG). יש PDF? צלמו מסך של העמוד ושמרו כתמונה.</span></label>
      <p class="tv-hint">אין תוכנית בהישג יד? <button class="lnk" id="plSample">נסו עם תוכנית לדוגמה</button> · <button class="lnk" id="plSampleDone">דוגמה מסומנת מוכנה</button></p>
      <p class="tv-hint">יש מודל מהאדריכל? <button class="lnk" id="plModel">ייבוא מודל תלת־ממדי (GLB)</button></p></div>
    <div class="ed-empty"><i class="ti ti-building-community"></i><p>מתוכנית דירה למודל תלת־ממדי שאפשר להסתובב בו, עוד לפני שהבניין נבנה.</p></div></div>`;
  const ok = !!p.walls.length && !!p.scale;
  return `<div class="pe">
    <div class="pe-bar" role="toolbar" aria-label="כלי סימון">${planTools().map(([id, ic, t]) => `<button class="pe-t" data-pe-tool="${id}" aria-pressed="${PE.tool === id}"><i class="ti ${ic}"></i><span>${t}</span></button>`).join('')}
      <span class="pe-sp"></span><button class="pe-t" id="peUndo" aria-label="ביטול פעולה אחרונה"><i class="ti ti-arrow-back-up"></i></button><button class="pe-t" id="peZin" aria-label="הגדלה"><i class="ti ti-zoom-in"></i></button><button class="pe-t" id="peZout" aria-label="הקטנה"><i class="ti ti-zoom-out"></i></button></div>
    <p class="pe-hint" id="peHint">${PE_HINT[PE.tool]}</p>
    <div class="pe-stage"><canvas id="peCv" aria-label="תוכנית הדירה לסימון"></canvas>
      <form class="pe-len" id="peLen" hidden><label>אורך הקו במטרים <input type="number" id="peLenV" min=".3" max="200" step=".01" required inputmode="decimal"></label><button class="btn btn-primary" type="submit">אישור</button></form></div>
    <div class="pe-stat"><span>${p.scale ? `קנה מידה: <b>${(1 / p.scale).toFixed(1)}</b> פיקסלים למטר` : '<span class="tv-err">עדיין אין קנה מידה</span>'}</span><span>${p.walls.length} קירות · ${p.walls.reduce((a, w) => a + w.ops.length, 0)} פתחים</span>
      <label class="pe-h">גובה תקרה <input type="number" id="peH" min="2.2" max="6" step=".05" value="${p.height}"> מ׳</label></div>
    <div class="tv-actions"><button class="btn btn-primary" id="peBuild" ${ok ? '' : 'disabled'}><i class="ti ti-cube"></i>הקמה בתלת־ממד</button><button class="btn btn-line" id="peReset"><i class="ti ti-file-upload"></i>תוכנית אחרת</button></div>
    <div id="pe3d"></div></div>`;
}
function planEditorMount() {
  const p = ED.plan; if (p.kind === 'model') { modelEditorMount(); return; }
  const cv = $('#peCv'); if (!cv) return;
  const go = () => { peFit(); peDraw(); bindPE(cv); if (p.built) peBuild(); };
  if (PE.img && PE.imgOf === p.img) go();
  else if (p.img) { const u = URL.createObjectURL(p.img), im = new Image(); im.onload = () => { PE.img = im; PE.imgOf = p.img; go(); }; im.src = u; }
}
function peFit() {
  const cv = $('#peCv'), st = cv.parentElement, W = st.clientWidth, H = st.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; PE.dpr = d;
  const im = PE.img; PE.k0 = Math.min(W / im.width, H / im.height) * .96; if (!PE.view.set) { PE.view = { z: 1, px: (W - im.width * PE.k0) / 2, py: (H - im.height * PE.k0) / 2, set: 1 }; }
}
const peK = () => PE.k0 * PE.view.z;
const toImg = (sx, sy) => [(sx - PE.view.px) / peK(), (sy - PE.view.py) / peK()];
const toScr = p => [p[0] * peK() + PE.view.px, p[1] * peK() + PE.view.py];
function peSnap(pt) {
  const p = ED.plan, tol = 12 / peK();
  for (const w of p.walls) for (const e of [w.a, w.b]) if (Math.hypot(e[0] - pt[0], e[1] - pt[1]) < tol) return [e[0], e[1]];
  if (PE.chain) { const dx = pt[0] - PE.chain[0], dy = pt[1] - PE.chain[1]; if (Math.abs(dy) < Math.abs(dx) * .14) return [pt[0], PE.chain[1]]; if (Math.abs(dx) < Math.abs(dy) * .14) return [PE.chain[0], pt[1]]; }
  return pt;
}
function nearWall(pt, tolPx = 14) {
  let best = null; const tol = tolPx / peK();
  ED.plan.walls.forEach((w, i) => { const L2 = (w.b[0] - w.a[0]) ** 2 + (w.b[1] - w.a[1]) ** 2; if (!L2) return; const t = clamp(((pt[0] - w.a[0]) * (w.b[0] - w.a[0]) + (pt[1] - w.a[1]) * (w.b[1] - w.a[1])) / L2, 0, 1); const d = Math.hypot(w.a[0] + t * (w.b[0] - w.a[0]) - pt[0], w.a[1] + t * (w.b[1] - w.a[1]) - pt[1]); if (d < tol && (!best || d < best.d)) best = { i, t, d, w }; });
  return best;
}
const wallLenM = w => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) * ED.plan.scale;
function pePush() { PE.undo.push(JSON.stringify(ED.plan.walls)); if (PE.undo.length > 60) PE.undo.shift(); }
function peChanged() { ED.plan.built = false; peDraw(); peStat(); const b = $('#peBuild'); if (b) b.disabled = !(ED.plan.walls.length && ED.plan.scale); }
function peStat() { const s = $('.pe-stat span:nth-child(2)'); if (s) s.textContent = `${ED.plan.walls.length} קירות · ${ED.plan.walls.reduce((a, w) => a + w.ops.length, 0)} פתחים`; }
function bindPE(cv) {
  if (cv._b) return; cv._b = 1;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let drag = null;
  cv.addEventListener('pointerdown', e => {
    const [sx, sy] = pos(e), p = ED.plan;
    if (PE.tool === 'pan' || e.button === 1) { drag = { sx, sy, px: PE.view.px, py: PE.view.py }; cv.setPointerCapture(e.pointerId); return; }
    const pt = toImg(sx, sy);
    if (PE.tool === 'scale') {
      PE.scalePts.push(pt); if (PE.scalePts.length > 2) PE.scalePts = [pt];
      if (PE.scalePts.length === 2) { const f = $('#peLen'); f.hidden = false; $('#peLenV').value = ''; $('#peLenV').focus(); }
    } else if (PE.tool === 'wall') {
      const q = peSnap(pt);
      if (!PE.chain) PE.chain = q;
      else if (Math.hypot(q[0] - PE.chain[0], q[1] - PE.chain[1]) * peK() < 6) PE.chain = null;
      else { pePush(); p.walls.push({ a: PE.chain, b: q, ops: [] }); PE.chain = q; peChanged(); }
    } else if (PE.tool === 'door' || PE.tool === 'window') {
      if (!p.scale) { toast('קודם קובעים קנה מידה'); return; }
      const n = nearWall(pt); if (!n) return;
      const L = wallLenM(n.w), wd = PE.tool === 'door' ? PL_DOOR : PL_WIN;
      if (L < wd + .1) { toast('הקיר קצר מדי לפתח הזה'); return; }
      const half = wd / 2 / L, t = clamp(n.t, half + .02, 1 - half - .02);
      if (n.w.ops.some(o => Math.abs(o.t - t) * L < (o.w + wd) / 2)) { toast('יש כבר פתח במקום הזה'); return; }
      pePush(); n.w.ops.push({ type: PE.tool, t, w: wd }); peChanged();
    } else if (PE.tool === 'erase') {
      const n = nearWall(pt); if (!n) return; pePush();
      const L = Math.hypot(n.w.b[0] - n.w.a[0], n.w.b[1] - n.w.a[1]), oi = n.w.ops.findIndex(o => Math.abs(o.t - n.t) * L < (o.w / p.scale) / 2 + 4 / peK());
      if (oi >= 0) n.w.ops.splice(oi, 1); else p.walls.splice(n.i, 1);
      peChanged();
    }
    peDraw();
  });
  cv.addEventListener('pointermove', e => {
    const [sx, sy] = pos(e);
    if (drag) { PE.view.px = drag.px + sx - drag.sx; PE.view.py = drag.py + sy - drag.sy; peDraw(); return; }
    PE.hover = toImg(sx, sy); if (PE.tool === 'wall' || PE.tool === 'scale') peDraw();
  });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('dblclick', () => { PE.chain = null; peDraw(); });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = pos(e); peZoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, sx, sy); }, { passive: false });
  cv.tabIndex = 0;
  cv.addEventListener('keydown', e => { if (e.key === 'Escape') { PE.chain = null; PE.scalePts = []; peDraw(); } });
}
function peZoom(f, sx, sy) {
  const cv = $('#peCv'); if (sx == null) { sx = cv.clientWidth / 2; sy = cv.clientHeight / 2; }
  const [ix, iy] = toImg(sx, sy); PE.view.z = clamp(PE.view.z * f, .5, 8); PE.view.px = sx - ix * peK(); PE.view.py = sy - iy * peK(); peDraw();
}
function peDraw() {
  const cv = $('#peCv'); if (!cv || !PE.img) return;
  const x = cv.getContext('2d'), d = PE.dpr, p = ED.plan, brand = cssVar('--brand'), k = peK();
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  x.save(); x.translate(PE.view.px, PE.view.py); x.scale(k, k); x.globalAlpha = .85; x.drawImage(PE.img, 0, 0); x.restore();
  x.lineCap = 'round'; x.font = '600 12px Heebo, sans-serif'; x.textAlign = 'center';
  const line = (a, b, c, w) => { const A = toScr(a), B = toScr(b); x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); };
  const label = (a, b, t) => { const A = toScr(a), B = toScr(b), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, tw = x.measureText(t).width + 8; x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(mx - tw / 2, my - 9, tw, 18); x.fillStyle = '#222'; x.fillText(t, mx, my + 4); };
  for (const w of p.walls) {
    line(w.a, w.b, brand, 6);
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    for (const o of w.ops) { const hw = p.scale ? o.w / p.scale / 2 / L : .05, a = [w.a[0] + (w.b[0] - w.a[0]) * (o.t - hw), w.a[1] + (w.b[1] - w.a[1]) * (o.t - hw)], b = [w.a[0] + (w.b[0] - w.a[0]) * (o.t + hw), w.a[1] + (w.b[1] - w.a[1]) * (o.t + hw)]; line(a, b, o.type === 'door' ? '#E09A3E' : '#4F9BD9', 8); }
    for (const e of [w.a, w.b]) { const s = toScr(e); x.fillStyle = '#fff'; x.strokeStyle = brand; x.lineWidth = 2; x.beginPath(); x.arc(s[0], s[1], 4, 0, 7); x.fill(); x.stroke(); }
    if (p.scale && L * k > 60) label(w.a, w.b, wallLenM(w).toFixed(2) + ' מ׳');
  }
  if (PE.tool === 'wall' && PE.chain && PE.hover) { const q = peSnap(PE.hover); x.setLineDash([6, 5]); line(PE.chain, q, brand, 3); x.setLineDash([]); if (p.scale) label(PE.chain, q, (Math.hypot(q[0] - PE.chain[0], q[1] - PE.chain[1]) * p.scale).toFixed(2) + ' מ׳'); }
  if (PE.tool === 'scale' && PE.scalePts.length) { const b = PE.scalePts[1] || PE.hover; if (b) { line(PE.scalePts[0], b, '#B03A48', 3); } PE.scalePts.forEach(s => { const q = toScr(s); x.fillStyle = '#B03A48'; x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fill(); }); }
}
function peSetTool(t) { PE.tool = t; PE.chain = null; if (t !== 'scale') { PE.scalePts = []; const f = $('#peLen'); if (f) f.hidden = true; } $$('[data-pe-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.peTool === t)); const h = $('#peHint'); if (h) h.textContent = PE_HINT[t]; peDraw(); }
function peNewPlan(blob, walls, scale) {
  Object.assign(ED.plan, { kind: 'plan', img: blob, walls: walls || [], scale: scale || null, built: false });
  PE.img = null; PE.view = { z: 1, px: 0, py: 0 }; PE.undo = []; PE.chain = null; PE.scalePts = [];
  PE.tool = scale ? 'wall' : 'scale'; edRender();
}
function peBuild() {
  const host = $('#pe3d'); if (!host) return; ED.plan.built = true;
  mountPlan3d(host, ED.plan, { edit: true }); host.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
}
/* אירועי העורך (מחוברים פעם אחת לחלון) */
function planEditorEvents(root) {
  root.addEventListener('click', e => {
    if (!ED || ED.mode !== 'plan') return;
    const t = e.target.closest('[data-pe-tool]'); if (t) { peSetTool(t.dataset.peTool); return; }
    if (e.target.closest('#peUndo')) { const s = PE.undo.pop(); if (s) { ED.plan.walls = JSON.parse(s); peChanged(); } return; }
    if (e.target.closest('#peZin')) { peZoom(1.25); return; }
    if (e.target.closest('#peZout')) { peZoom(1 / 1.25); return; }
    if (e.target.closest('#plSample') || e.target.closest('#plSampleDone')) {
      const done = !!e.target.closest('#plSampleDone');
      samplePlanImage().toBlob(b => { peNewPlan(b, done ? samplePlanWalls() : [], done ? 1 / SAMPLE_PX : null); if (done) { const d0 = ED.plan.designs[0]; d0.furniture = SAMPLE_FURN.map(f => ({ ...f })); d0.fabric = 'olive'; ED.plan.built = true; edRender(); } }, 'image/png'); return;
    }
    if (e.target.closest('#plModel')) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.glb,.gltf'; i.onchange = () => modelPick(i.files[0]); i.click(); return; }
    if (e.target.closest('#peReset')) { ED.plan = newPlan(); PE.img = null; edRender(); return; }
    if (e.target.closest('#peBuild')) { peBuild(); return; }
  });
  root.addEventListener('submit', e => {
    if (e.target.id !== 'peLen') return; e.preventDefault();
    const m = parseFloat($('#peLenV').value), [a, b] = PE.scalePts, px = a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
    if (!(m > 0) || px < 5) { toast('צריך לסמן קו ואורך תקין'); return; }
    ED.plan.scale = m / px; PE.scalePts = []; e.target.hidden = true; toast('קנה המידה נשמר. עכשיו מסמנים קירות.');
    const keep = PE.view; edRender(); PE.view = keep; peSetTool('wall');
  });
  root.addEventListener('change', e => {
    if (!ED || ED.mode !== 'plan') return;
    if (e.target.id === 'plImg') { const f = e.target.files[0]; if (!f) return; if (!/^image\//.test(f.type)) { toast('צריך קובץ תמונה'); return; } encode2(f).then(b => peNewPlan(b)); }
    if (e.target.id === 'peH') { ED.plan.height = clamp(parseFloat(e.target.value) || PL_H, 2.2, 6); ED.plan.built = false; }
    if (e.target.id === 'plGlb') modelPick(e.target.files[0]);
  });
  addEventListener('resize', () => { if (ED && ED.mode === 'plan' && $('#peCv') && PE.img) { peFit(); peDraw(); } });
}
async function encode2(file) {     // תוכנית: עד 3000 פיקסלים, בלי נתוני EXIF
  const bm = await toBitmap(file), b = await encode(bm, 3000); if (bm.close) bm.close(); return b;
}
const newPlan = () => ({ kind: 'plan', img: null, walls: [], scale: null, height: PL_H, designs: [{ name: 'עיצוב 1', floor: 'oak', wall: 'white' }], cur: 0, sun: 135 });

/* ----- מודל של האדריכל ----- */
function modelPick(f) {
  if (!f) return;
  if (!/\.(glb|gltf)$/i.test(f.name)) { toast('צריך קובץ GLB. קבצי IFC/FBX/SKP ממירים קודם ל-GLB (למשל ב-Blender).'); return; }
  if (f.size > 80 * 1048576) { toast('המודל גדול מ-80MB. בקשו מהאדריכל גרסה מוקטנת.'); return; }
  Object.assign(ED.plan, { kind: 'model', file: f, fileName: f.name, size: f.size }); edRender();
}
function modelEditorHTML() {
  const p = ED.plan;
  return `<p class="ed-file"><i class="ti ti-box"></i><span dir="ltr">${escH(p.fileName)}</span> · ${(p.size / 1048576).toFixed(1)}MB <button class="lnk" id="peReset">החלפה</button></p>
    <p class="tv-hint">המודל מוצג כפי שהאדריכל בנה אותו. אם הוא קטן או ענק מדי, כנראה שנשמר ביחידות שאינן מטרים.</p><div id="pe3d"></div>`;
}
function modelEditorMount() { mountPlan3d($('#pe3d'), ED.plan, { edit: true }); }

/* ===================== הצופה התלת־ממדי ===================== */
let PLAN_VIEW = null, P3 = null;
function loadPlan3() {
  if (P3) return Promise.resolve(P3);
  return Promise.all([import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/loaders/GLTFLoader.js')])
    .then(([T, O, G]) => (P3 = { T, OrbitControls: O.OrbitControls, GLTFLoader: G.GLTFLoader }));
}
function planGeo(p) {          // קירות במטרים, ממורכזים סביב 0
  const s = p.scale, xs = p.walls.flatMap(w => [w.a[0], w.b[0]]), ys = p.walls.flatMap(w => [w.a[1], w.b[1]]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const walls = p.walls.map(w => ({ a: [(w.a[0] - cx) * s, (w.a[1] - cy) * s], b: [(w.b[0] - cx) * s, (w.b[1] - cy) * s], ops: w.ops }));
  return { walls, cx, cy, s, w: (Math.max(...xs) - Math.min(...xs)) * s, d: (Math.max(...ys) - Math.min(...ys)) * s };
}
class PlanViewer {
  constructor(host, plan, o = {}) {
    const { T, OrbitControls } = P3; this.T = T; this.host = host; this.plan = plan; this.o = o; this.alive = true; this.keys = new Set(); this.mode = 'doll'; this.colliders = [];
    this.stage = $('.tv-stage', host); this.clock = new T.Clock();
    this.renderer = new T.WebGLRenderer({ antialias: !lowEnd(), powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd() ? 1.25 : 2));
    this.renderer.shadowMap.enabled = !lowEnd(); this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.stage.prepend(this.renderer.domElement);
    this.scene = new T.Scene(); this.scene.background = new T.Color('#DCE7F0');
    this.camera = new T.PerspectiveCamera(60, 1, .05, 400);
    this.scene.add(new T.HemisphereLight('#F3F6FA', '#8A8178', 1.1), new T.AmbientLight('#FFFFFF', .45));
    this.sun = new T.DirectionalLight('#FFF4E2', 2.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.scene.add(this.sun, this.sun.target);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: !reduce, dampingFactor: .08, maxPolarAngle: Math.PI * .47, minDistance: 2, maxDistance: 80 });
    this.mats = { wall: new T.MeshStandardMaterial({ roughness: .92 }), floor: new T.MeshStandardMaterial({ roughness: .75 }), glass: new T.MeshStandardMaterial({ color: '#BFDDF2', transparent: true, opacity: .28, roughness: .1 }), frame: new T.MeshStandardMaterial({ color: '#F7F7F5', roughness: .6 }), ceil: new T.MeshStandardMaterial({ color: '#FAFAF8', roughness: 1, emissive: '#3A3A38' }) };
    this.texCache = {};
    this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
    this.bindWalk();
    this.renderer.setAnimationLoop(() => this.frame());
  }
  async build() {
    const T = this.T, p = this.plan; this.group = new T.Group(); this.scene.add(this.group);
    if (p.kind === 'model') {
      const buf = await p.file.arrayBuffer(), g = await new Promise((res, rej) => new P3.GLTFLoader().parse(buf, '', res, rej));
      const m = g.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
      const b = new T.Box3().setFromObject(m), c = b.getCenter(new T.Vector3()); m.position.sub(new T.Vector3(c.x, b.min.y, c.z)); this.group.add(m);
      const sz = b.getSize(new T.Vector3()); this.size = { w: sz.x, d: sz.z, h: sz.y };
    } else {
      const G = this.G = planGeo(p), H = p.height || PL_H; this.size = { w: G.w, d: G.d, h: H };
      if (typeof roomsInit === 'function') roomsInit(this);   // חדרים לפני קירות: צבע הקיר בכל צד לפי החדר
      for (const w of G.walls) this.wall(w, H);
      const fg = new T.PlaneGeometry(G.w + PL_T, G.d + PL_T), fuv = fg.attributes.uv; for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * (G.w + PL_T) / 2, fuv.getY(i) * (G.d + PL_T) / 2);   // UV במטרים/2
      const fl = new T.Mesh(fg, this.mats.floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; this.group.add(fl); this.floorMesh = fl;
      this.ceil = new T.Mesh(new T.PlaneGeometry(G.w + PL_T, G.d + PL_T), this.mats.ceil); this.ceil.rotation.x = Math.PI / 2; this.ceil.position.y = H; this.ceil.visible = false; this.group.add(this.ceil);
      const ground = new T.Mesh(new T.CircleGeometry(Math.max(G.w, G.d) * 3, 48), new T.MeshStandardMaterial({ color: '#C9C3B6', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.01; ground.receiveShadow = true; this.group.add(ground);
      this.applyDesign(p.designs[p.cur || 0]);
    }
    this.setSun(p.sun == null ? 135 : p.sun); this.home();
  }
  wall(w, H) {
    const T = this.T, dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz); if (L < .05) return;
    const ux = dx / L, uz = dz / L, ang = -Math.atan2(dz, dx);
    const box = (s, e, y0, y1, mat, th = PL_T) => {
      if (e - s < .01 || y1 - y0 < .01) return; const mid = (s + e) / 2;
      if (mat === this.mats.wall && this.R) { const [mp, mn] = roomWallMats(this, w.a[0] + ux * mid, w.a[1] + uz * mid, -uz, ux); mat = [mat, mat, mat, mat, mp, mn]; }   // סדר הפאות ב-BoxGeometry: +x,-x,+y,-y,+z,-z
      const m = new T.Mesh(new T.BoxGeometry(e - s, y1 - y0, th), mat); m.position.set(w.a[0] + ux * mid, (y0 + y1) / 2, w.a[1] + uz * mid); m.rotation.y = ang; m.castShadow = m.receiveShadow = true; this.group.add(m); };
    const block = (s, e) => this.colliders.push([w.a[0] + ux * s, w.a[1] + uz * s, w.a[0] + ux * e, w.a[1] + uz * e]);
    const ops = w.ops.map(o => ({ ...o, s: o.t * L - o.w / 2, e: o.t * L + o.w / 2 })).sort((a, b) => a.s - b.s);
    let c = -PL_T / 2;
    for (const o of ops) {
      box(c, o.s, 0, H, this.mats.wall); block(c, o.s);
      if (o.type === 'door') { box(o.s, o.e, PL_HEAD, H, this.mats.wall); }
      else { box(o.s, o.e, 0, PL_SILL, this.mats.wall); box(o.s, o.e, PL_HEAD, H, this.mats.wall); box(o.s, o.e, PL_SILL, PL_HEAD, this.mats.glass, .03); box(o.s, o.e, PL_SILL - .03, PL_SILL, this.mats.frame, PL_T + .04); block(o.s, o.e); }
      c = o.e;
    }
    box(c, L + PL_T / 2, 0, H, this.mats.wall); block(c, L + PL_T / 2);
  }
  tex(id) {
    if (this.texCache[id]) return this.texCache[id];
    const t = new this.T.CanvasTexture(floorCanvas(id)); t.colorSpace = this.T.SRGBColorSpace; t.wrapS = t.wrapT = this.T.RepeatWrapping; t.anisotropy = 4;
    return this.texCache[id] = t;
  }
  applyDesign(d) {
    if (!d || this.plan.kind === 'model') return;
    this.mats.floor.map = this.tex(d.floor); this.mats.floor.needsUpdate = true;   // ה-UV כבר במטרים, אין צורך ב-repeat
    this.mats.wall.color.set(WALLS[d.wall][1]);
    if (typeof roomsApply === 'function') roomsApply(this, d);
    if (typeof furnBuild === 'function') furnBuild(this, d);
  }
  blockers() { return this.fColliders && this.fColliders.length ? this.colliders.concat(this.fColliders) : this.colliders; }
  setSun(a) {
    const T = this.T, r = Math.max(this.size.w, this.size.d, 6) * 1.6, el = 50 * deg; this.sunA = a;
    this.sun.position.set(Math.cos(a * deg) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(a * deg) * Math.cos(el) * r); this.sun.target.position.set(0, 0, 0);
    const c = this.sun.shadow.camera, e = Math.max(this.size.w, this.size.d) * .8 + 2; Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: .5, far: r * 3 }); c.updateProjectionMatrix();
  }
  home() {
    const s = Math.max(this.size.w, this.size.d, 4);
    if (this.mode === 'doll') { this.controls.target.set(0, 0, 0); this.camera.position.set(s * .55, s * .95, s * .75); this.controls.update(); }
    else { const s0 = this.startSpot(); this.camera.position.set(s0.x, PL_EYE, s0.z); this.yaw = s0.yaw; this.pitch = -.12; this.collide(); }
  }
  clearance(x, z) { let m = 1e9; for (const [x1, z1, x2, z2] of this.blockers()) { const dx = x2 - x1, dz = z2 - z1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - x1 - t * dx, z - z1 - t * dz)); } return m; }
  startSpot() {        // נקודת פתיחה להליכה: המקום הכי פתוח בדירה, מול הכיוון עם המבט הארוך ביותר
    if (this.start) return this.start;
    const W = this.size.w / 2, D = this.size.d / 2; let best = { x: 0, z: 0, c: -1 };
    if (!this.colliders.length) return this.start = { x: 0, z: Math.max(W, D) * .8 + 1, yaw: 0 };
    for (let x = -W + .3; x < W; x += .25) for (let z = -D + .3; z < D; z += .25) { const c = this.clearance(x, z); if (c > best.c) best = { x, z, c }; }
    let yaw = 0, far = 0;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; let d = 0; const inside = q => Math.abs(best.x - Math.sin(a) * q) < W && Math.abs(best.z - Math.cos(a) * q) < D; while (d < 30 && inside(d) && this.clearance(best.x - Math.sin(a) * d, best.z - Math.cos(a) * d) > .3) d += .2; if (d > far) { far = d; yaw = a; } }
    return this.start = { x: best.x, z: best.z, yaw };
  }
  setMode(m) {
    this.mode = m; this.controls.enabled = m === 'doll';
    if (this.ceil) this.ceil.visible = m === 'walk';
    this.camera.rotation.order = 'YXZ'; this.home();
    $$('[data-pv-mode]', this.host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvMode === m));
    $('.pv-pad', this.host).hidden = m !== 'walk';
  }
  bindWalk() {
    const st = this.stage; let d = null;
    st.addEventListener('pointerdown', e => { if (this.mode !== 'walk' || e.target.closest('button')) return; d = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch }; st.setPointerCapture(e.pointerId); });
    st.addEventListener('pointermove', e => { if (!d) return; this.yaw = d.yaw + (e.clientX - d.x) * .004; this.pitch = clamp(d.pitch + (e.clientY - d.y) * .004, -1.2, 1.2); });
    const up = () => { d = null; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); if (this.mode !== 'walk') this.setMode('walk'); this.keys.add(k); } });
    st.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    st.addEventListener('blur', () => this.keys.clear());
    $$('.pv-pad [data-k]', this.host).forEach(b => {   // כפתורי הליכה בטלפון (לחיצה ממושכת)
      const k = b.dataset.k, on = e => { e.preventDefault(); this.keys.add(k); }, off = () => this.keys.delete(k);
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    });
  }
  collide() {          // התנגשות: עיגול ברדיוס 25 ס״מ מול קטעי קיר (דלתות פתוחות למעבר)
    const p = this.camera.position, r = .25;
    const segs = this.blockers();
    for (let it = 0; it < 3; it++) for (const [x1, z1, x2, z2] of segs) {
      const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1, t = clamp(((p.x - x1) * dx + (p.z - z1) * dz) / L2, 0, 1), cx = x1 + t * dx, cz = z1 + t * dz, ox = p.x - cx, oz = p.z - cz, dd = Math.hypot(ox, oz), lim = r + PL_T / 2;
      if (dd < lim && dd > 1e-6) { p.x = cx + ox / dd * lim; p.z = cz + oz / dd * lim; }
    }
  }
  frame() {
    if (!this.alive) return;
    if (!this.host.isConnected) { this.dispose(); return; }
    const dt = Math.min(.05, this.clock.getDelta());
    if (this.mode === 'walk') {
      const K = this.keys, sp = 1.5 * dt, turn = 1.6 * dt;
      if (K.has('arrowleft') || K.has('turnL')) this.yaw += turn; if (K.has('arrowright') || K.has('turnR')) this.yaw -= turn;
      let f = 0, s = 0; if (K.has('w') || K.has('arrowup') || K.has('fwd')) f++; if (K.has('s') || K.has('arrowdown') || K.has('back')) f--; if (K.has('a')) s--; if (K.has('d')) s++;
      if (f || s) { const p = this.camera.position; p.x += (-Math.sin(this.yaw) * f + Math.cos(this.yaw) * s) * sp; p.z += (-Math.cos(this.yaw) * f - Math.sin(this.yaw) * s) * sp; this.collide(); }
      this.camera.position.y = PL_EYE; this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    } else this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  resize() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  dispose() {
    if (!this.alive) return; this.alive = false; this.ro.disconnect(); this.renderer.setAnimationLoop(null); this.controls.dispose();
    if (typeof roomsDispose === 'function') roomsDispose(this);
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); Object.values(this.mats).concat(Object.values(this.fMats || {})).forEach(m => m.dispose()); Object.values(this.texCache).forEach(t => t.dispose());
    this.renderer.dispose(); if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
    if (PLAN_VIEW === this) PLAN_VIEW = null;
  }
}
function plan3dShell(p, o) {
  const d = p.designs ? p.designs[p.cur || 0] : null, isModel = p.kind === 'model';
  return `<div class="tv" dir="${DIR}"><div class="tv-stage pv-stage" tabindex="0" aria-label="מודל תלת־ממדי. במבט מלמעלה גוררים לסיבוב; בהליכה גוררים כדי להסתכל, חצים או הכפתורים כדי ללכת">
    <div class="tv-load" role="status"><span class="tv-spin"></span>בונה מודל…</div>
    <div class="tv-top"><span class="tv-badge">הדמיה — לא צילום</span>${p.status === 'pending' ? '<span class="tv-badge warn">טיוטה — ממתין לאישור</span>' : ''}</div>
    <div class="tv-ctrl"><button class="tv-fs" type="button" aria-label="מסך מלא"><i class="ti ti-maximize"></i></button><button class="pv-home" type="button" aria-label="חזרה לנקודת ההתחלה"><i class="ti ti-focus-centered"></i></button></div>
    <div class="pv-modes"><button type="button" data-pv-mode="doll" aria-pressed="true"><i class="ti ti-home-2"></i>מבט מלמעלה</button><button type="button" data-pv-mode="walk" aria-pressed="false"><i class="ti ti-walk"></i>הליכה</button></div>
    <div class="pv-pad" hidden><button type="button" data-k="fwd" aria-label="קדימה"><i class="ti ti-arrow-up"></i></button><button type="button" data-k="turnR" aria-label="פנייה ימינה"><i class="ti ti-rotate-clockwise"></i></button><button type="button" data-k="back" aria-label="אחורה"><i class="ti ti-arrow-down"></i></button><button type="button" data-k="turnL" aria-label="פנייה שמאלה"><i class="ti ti-rotate"></i></button></div>${!isModel && o.edit && typeof FURN_STAGE !== 'undefined' ? FURN_STAGE : ''}</div>
    <div class="pv-panel"><div class="pv-rooms-host"></div>
      ${!isModel && p.designs ? `<div class="pv-row"><b>גרסת עיצוב</b><div class="pv-chips" id="pvDesigns">${p.designs.map((x, i) => `<button type="button" data-pv-design="${i}" aria-pressed="${i === (p.cur || 0)}">${escH(x.name)}</button>`).join('')}${o.edit && p.designs.length < 5 ? '<button type="button" class="pv-add" data-pv-add><i class="ti ti-plus"></i>גרסה</button>' : ''}</div></div>
      <div class="pv-row"><b>ריצוף</b><div class="pv-chips">${Object.entries(FLOORS).map(([k, f]) => `<button type="button" data-pv-floor="${k}" aria-pressed="${d && d.floor === k}"><i class="pv-sw" style="background:${f.c[0]}"></i>${f.n}</button>`).join('')}</div></div>
      <div class="pv-row"><b>קירות</b><div class="pv-chips">${Object.entries(WALLS).map(([k, [n, c]]) => `<button type="button" data-pv-wall="${k}" aria-pressed="${d && d.wall === k}"><i class="pv-sw" style="background:${c}"></i>${n}</button>`).join('')}</div></div>` : ''}
      ${typeof furnPanelHTML === 'function' ? furnPanelHTML(p, o) : ''}
      <div class="pv-row"><b>כיוון השמש</b><input type="range" id="pvSun" min="0" max="359" step="1" value="${p.sun == null ? 135 : p.sun}" aria-label="כיוון השמש"></div>
      ${!o.edit && !isModel ? '<p class="tv-hint">אפשר לנסות ריצוף וצבעי קירות אחרים. השינויים לא נשמרים.</p>' : ''}</div></div>`;
}
async function mountPlan3d(host, plan, o = {}) {
  if (!host) return;
  if (PLAN_VIEW) PLAN_VIEW.dispose();
  host.innerHTML = plan3dShell(plan, o);
  try { await loadPlan3(); } catch (e) { $('.tv-load', host).textContent = 'הצופה לא נטען. בדקו חיבור לאינטרנט ונסו שוב.'; return; }
  if (!host.isConnected) return;
  let v; try { v = new PlanViewer(host, plan, o); await v.build(); } catch (e) { console.warn('מודל תלת־ממדי', e); $('.tv-load', host).textContent = plan.kind === 'model' ? 'לא הצלחנו לפתוח את המודל. ודאו שזה קובץ GLB תקין.' : 'הדפדפן הזה לא תומך בתצוגה תלת־ממדית.'; return; }
  PLAN_VIEW = v; $('.tv-load', host).hidden = true;
  const design = () => plan.designs[plan.cur || 0];
  const press = (sel, val) => $$(`[${sel}]`, host).forEach(b => b.setAttribute('aria-pressed', b.getAttribute(sel) === String(val)));
  if (typeof furnBind === 'function') furnBind(v, host, plan, o);
  if (typeof roomsBind === 'function' && plan.kind !== 'model') roomsBind(v, host, plan);
  host.onclick = e => {
    if (typeof furnClick === 'function' && furnClick(e, v, plan, host)) return;
    if (typeof roomClick === 'function' && roomClick(e, v, plan, host)) return;
    const m = e.target.closest('[data-pv-mode]'); if (m) { if (m.dataset.pvMode === 'walk') { v.fPlace = null; if (typeof furnArm === 'function') { furnArm(host, null); furnSelect(v, null); } } v.setMode(m.dataset.pvMode); return; }
    if (e.target.closest('.pv-home')) { v.home(); return; }
    if (e.target.closest('.tv-fs')) { const el = $('.tv', host); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); return; }
    const ds = e.target.closest('[data-pv-design]'); if (ds) { if (+ds.dataset.pvDesign !== (plan.cur || 0)) { plan.cur = +ds.dataset.pvDesign; mountPlan3d(host, plan, o); } return; }
    if (e.target.closest('[data-pv-add]')) { plan.designs.push({ ...JSON.parse(JSON.stringify(design())), name: 'עיצוב ' + (plan.designs.length + 1) }); plan.cur = plan.designs.length - 1; mountPlan3d(host, plan, o); return; }
    const fl = e.target.closest('[data-pv-floor]'); if (fl) { design().floor = fl.dataset.pvFloor; v.applyDesign(design()); press('data-pv-floor', design().floor); return; }
    const wl = e.target.closest('[data-pv-wall]'); if (wl) { design().wall = wl.dataset.pvWall; v.applyDesign(design()); press('data-pv-wall', design().wall); }
  };
  $('#pvSun', host).addEventListener('input', e => { plan.sun = +e.target.value; v.setSun(plan.sun); });
}
function openPlanTour(l, tour) {
  const view = JSON.parse(JSON.stringify({ ...tour, img: null, file: null }));   // עותק לגולש: שינויי עיצוב לא נשמרים
  view.file = tour.file;
  const html = `<h3 id="dlgTitle">${tour.kind === 'model' ? 'מודל תלת־ממדי' : 'הדמיה תלת־ממדית'} — ${escH(l.street)}</h3><div id="planHost"></div>
    <p class="tv-note">הדמיה ממוחשבת לפי ${tour.kind === 'model' ? 'מודל של האדריכל' : 'תוכנית הדירה'}, ולא צילום. חומרים, ריהוט ואור עשויים להיות שונים במציאות.${tour.status === 'pending' ? ' הטיוטה נשמרה רק בדפדפן הזה ותוצג לגולשים רק אחרי אישור.' : ''}</p>
    <div class="tv-actions"><button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה לנכס</button><button class="btn btn-line" data-tour-edit="${escH(l.id)}"><i class="ti ti-pencil"></i>עריכה</button></div>`;
  openDlg('html', { wide: true, kind: 'tour', html, after: () => mountPlan3d($('#planHost'), view, {}) });
}
function initPlan() {
  planEditorEvents($('#dlgBody'));
  dlg.addEventListener('close', () => { if (PLAN_VIEW) PLAN_VIEW.dispose(); PE.img = null; });
}
