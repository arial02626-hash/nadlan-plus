/* =====================================================================
   סיור וירטואלי — רהיטים בהדמיה (שלב 3)
   קטלוג רהיטים שנבנה בקוד מצורות פשוטות: בלי קבצים חיצוניים, בלי רישיונות, בלי משקל נוסף.
   הרהיטים שייכים לגרסת העיצוב (design.furniture), במיקום של פיקסלים בתוכנית — כך הם נשארים
   במקום גם אם עורכים קירות. בעריכה: בוחרים רהיט ולוחצים על הרצפה, גוררים להזזה, מסובבים ומוחקים.
   גולשים יכולים להציג או להסתיר רהיטים. בהליכה אי אפשר לעבור דרך רהיט גבוה.
   ===================================================================== */
const FABRICS = { sand: ['חול', '#CDBBA4'], grey: ['אפור', '#8E9196'], olive: ['זית', '#7E8463'], navy: ['כחול', '#3E4F6B'], rose: ['ורוד עתיק', '#B48A8C'] };
// w = רוחב (ציר x), d = עומק (ציר z), חזית הרהיט פונה ל-+z. low = לא חוסם הליכה
const FURN = {
  sofa:     { n: 'ספה', ic: 'ti-sofa', w: 2.1, d: .92 },
  armchair: { n: 'כורסה', ic: 'ti-armchair', w: .85, d: .85 },
  coffee:   { n: 'שולחן סלון', ic: 'ti-table', w: 1.1, d: .6, low: 1 },
  tv:       { n: 'מזנון וטלוויזיה', ic: 'ti-device-tv', w: 1.8, d: .42 },
  dining:   { n: 'פינת אוכל', ic: 'ti-tools-kitchen-2', w: 1.6, d: 1.6 },
  kitchen:  { n: 'מטבח', ic: 'ti-chef-hat', w: 2.6, d: .62 },
  fridge:   { n: 'מקרר', ic: 'ti-fridge', w: .75, d: .72 },
  bed2:     { n: 'מיטה זוגית', ic: 'ti-bed', w: 1.7, d: 2.1 },
  bed1:     { n: 'מיטת יחיד', ic: 'ti-bed-flat', w: 1, d: 2.05 },
  wardrobe: { n: 'ארון', ic: 'ti-door', w: 1.8, d: .62 },
  desk:     { n: 'שולחן עבודה', ic: 'ti-device-desktop', w: 1.3, d: 1.1 },
  bath:     { n: 'אמבטיה', ic: 'ti-bath', w: 1.7, d: .75 },
  vanity:   { n: 'כיור', ic: 'ti-droplet', w: .9, d: .5 },
  plant:    { n: 'עציץ', ic: 'ti-plant-2', w: .5, d: .5 },
  rug:      { n: 'שטיח', ic: 'ti-square', w: 2, d: 1.4, low: 1 }
};

// ריהוט לדוגמה לתוכנית הדוגמה (פיקסלים בתוכנית, 100 = 1 מ׳; r במעלות)
const SAMPLE_FURN = [
  { t: 'rug', x: 300, y: 625, r: 0 }, { t: 'sofa', x: 300, y: 746, r: 180 }, { t: 'coffee', x: 300, y: 625, r: 0 }, { t: 'tv', x: 280, y: 479, r: 0 },
  { t: 'dining', x: 505, y: 600, r: 0 }, { t: 'kitchen', x: 139, y: 640, r: 270 }, { t: 'plant', x: 562, y: 490, r: 0 },
  { t: 'bed2', x: 350, y: 213, r: 0 }, { t: 'wardrobe', x: 139, y: 300, r: 270 },
  { t: 'bed1', x: 1000, y: 211, r: 0 }, { t: 'desk', x: 850, y: 387, r: 180 },
  { t: 'bath', x: 1055, y: 560, r: 90 }, { t: 'vanity', x: 850, y: 482, r: 0 }
];
function furnMats(v) {
  if (v.fMats) return v.fMats;
  const T = v.T, M = (c, r = .8, extra = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...extra });
  return v.fMats = { fabric: M('#CDBBA4', .95), wood: M('#B08A64', .7), woodD: M('#6E5340', .7), white: M('#F4F3F0', .55), counter: M('#E8E4DE', .35), metal: M('#B9BCC0', .3, { metalness: .6 }), black: M('#1E1F22', .4), screen: M('#0E1116', .15), green: M('#5F7F4B', .9), pot: M('#C9A58A', .9), mattress: M('#F6F4EF', .95), pillow: M('#FFFFFF', .95), rug: M('#D9CFC2', 1), water: M('#D6E6EE', .15) };
}
function furnObject(v, type) {   // בונה רהיט מקופסאות וגלילים; מרכז על הרצפה
  const T = v.T, m = furnMats(v), g = new T.Group(), F = FURN[type];
  const box = (w, h, d, x, y, z, mat) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const cyl = (r, h, x, y, z, mat, seg = 20, r2) => { const o = new T.Mesh(new T.CylinderGeometry(r, r2 == null ? r : r2, h, seg), mat); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const legs = (w, d, h, mat, r = .025, inset = .06) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(r, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), mat, 10); };
  const W = F.w, D = F.d;
  switch (type) {
    case 'sofa': box(W, .22, D, 0, .1, 0, m.fabric); box(W - .3, .16, D - .25, 0, .32, .1, m.fabric); box(W, .48, .22, 0, .32, -D / 2 + .11, m.fabric); box(.18, .3, D, -W / 2 + .09, .32, 0, m.fabric); box(.18, .3, D, W / 2 - .09, .32, 0, m.fabric); legs(W, D, .1, m.woodD, .02); break;
    case 'armchair': box(W, .2, D, 0, .12, 0, m.fabric); box(W - .3, .14, D - .25, 0, .32, .08, m.fabric); box(W, .5, .18, 0, .32, -D / 2 + .09, m.fabric); box(.15, .28, D, -W / 2 + .075, .32, 0, m.fabric); box(.15, .28, D, W / 2 - .075, .32, 0, m.fabric); legs(W, D, .12, m.woodD, .02); break;
    case 'coffee': box(W, .04, D, 0, .36, 0, m.wood); legs(W, D, .36, m.woodD, .02); break;
    case 'tv': box(W, .45, D, 0, .05, 0, m.white); box(W - .02, .02, D - .02, 0, .5, 0, m.wood); box(1.25, .72, .04, 0, .62, -.05, m.black); box(1.2, .67, .01, 0, .645, -.025, m.screen); legs(W, D, .05, m.metal, .015); break;
    case 'dining': {
      box(1.6, .04, .9, 0, .72, 0, m.wood); legs(1.6, .9, .72, m.woodD, .03, .1);
      for (const [x, z, r] of [[-.4, .62, Math.PI], [.4, .62, Math.PI], [-.4, -.62, 0], [.4, -.62, 0]]) { const c = new T.Group(); const s = (w, h, d, y, zz, mat) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat); o.position.set(0, y + h / 2, zz); o.castShadow = true; c.add(o); }; s(.44, .05, .44, .44, 0, m.fabric); s(.44, .42, .04, .49, -.2, m.wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) s(.03, .44, .03, 0, sz * .19, m.woodD), c.children[c.children.length - 1].position.x = sx * .19; c.position.set(x, 0, z); c.rotation.y = r; g.add(c); }
      break;
    }
    case 'kitchen': box(W, .86, D, 0, 0, 0, m.white); box(W + .02, .04, D + .02, 0, .86, 0, m.counter); box(.5, .02, .38, .55, .9, .02, m.metal); cyl(.015, .3, .55, .9, -.2, m.metal, 8); box(.6, .02, .5, -.7, .9, 0, m.black); box(W, .7, .35, 0, 1.45, -D / 2 + .175, m.white); for (let i = -1; i <= 1; i++) box(.02, .7, .01, i * W / 3, 1.45, -D / 2 + .355, m.counter); break;
    case 'fridge': box(W, 1.85, D, 0, 0, 0, m.metal); box(.02, .5, .03, -W / 2 + .1, 1.1, D / 2 + .015, m.black); box(W - .02, .01, .01, 0, 1.25, D / 2 + .005, m.black); break;
    case 'bed2': case 'bed1': box(W, .3, D, 0, 0, 0, m.wood); box(W - .06, .22, D - .1, 0, .3, .03, m.mattress); box(W, .7, .08, 0, .3, -D / 2 + .04, m.woodD); { const n = type === 'bed2' ? 2 : 1; for (let i = 0; i < n; i++) box(n === 2 ? .62 : .6, .12, .38, n === 2 ? (i ? .4 : -.4) : 0, .52, -D / 2 + .32, m.pillow); } box(W - .04, .06, D * .55, 0, .52, D * .2, m.fabric); break;
    case 'wardrobe': box(W, 2.2, D, 0, 0, 0, m.white); box(.01, 2.1, .01, 0, .05, D / 2 + .005, m.counter); for (const sx of [-1, 1]) box(.02, .4, .03, sx * .08, 1, D / 2 + .015, m.metal); break;
    case 'desk': box(1.3, .04, .65, 0, .72, -.22, m.wood); legs(1.3, .65, .72, m.metal, .02); g.children.slice(-4).forEach(o => { o.position.z -= .22; }); box(.46, .06, .46, 0, .45, .28, m.fabric); box(.46, .4, .05, 0, .52, .5, m.fabric); cyl(.03, .45, 0, 0, .28, m.metal, 10); break;
    case 'bath': box(W, .55, D, 0, 0, 0, m.white); box(W - .14, .02, D - .14, 0, .5, 0, m.water); cyl(.02, .25, W / 2 - .12, .55, 0, m.metal, 8); break;
    case 'vanity': box(W, .8, D, 0, 0, 0, m.wood); box(W, .04, D, 0, .8, 0, m.white); box(.4, .02, .3, 0, .845, .02, m.water); box(.6, .7, .02, 0, 1.15, -D / 2 + .01, m.metal); break;
    case 'plant': cyl(.18, .34, 0, 0, 0, m.pot, 18, .14); { const s = new T.Mesh(new T.IcosahedronGeometry(.3, 1), m.green); s.position.y = .72; s.scale.set(1, 1.25, 1); s.castShadow = true; g.add(s); } break;
    case 'rug': { const o = new T.Mesh(new T.BoxGeometry(W, .012, D), m.rug); o.position.y = .006; o.receiveShadow = true; g.add(o); } break;
  }
  g.userData.type = type; return g;
}

/* ----- חיבור לצופה (נקרא מ-PlanViewer) ----- */
const furnPos = (v, f) => [(f.x - v.G.cx) * v.G.s, (f.y - v.G.cy) * v.G.s];
function furnBuild(v, d) {
  if (!v.G || !d) return;
  const T = v.T; furnMats(v).fabric.color.set((FABRICS[d.fabric] || FABRICS.sand)[1]);
  if (v.fGroup) { v.group.remove(v.fGroup); v.fGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  v.fGroup = new T.Group(); v.fGroup.visible = v.fShow !== false; v.group.add(v.fGroup);
  (d.furniture || []).forEach((f, i) => { if (!FURN[f.t]) return; const o = furnObject(v, f.t), [x, z] = furnPos(v, f); o.position.set(x, 0, z); o.rotation.y = -(f.r || 0) * deg; o.userData.i = i; v.fGroup.add(o); });
  furnColliders(v, d); furnSelect(v, null);
}
function furnColliders(v, d) {   // קטעי התנגשות סביב רהיטים גבוהים
  v.fColliders = []; if (v.fShow === false) return;
  for (const f of d.furniture || []) {
    const F = FURN[f.t]; if (!F || F.low) continue;
    const [x, z] = furnPos(v, f), a = -(f.r || 0) * deg, c = Math.cos(a), s = Math.sin(a), hw = F.w / 2, hd = F.d / 2;
    const P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([px, pz]) => [x + px * c + pz * s, z - px * s + pz * c]);
    for (let k = 0; k < 4; k++) v.fColliders.push([P[k][0], P[k][1], P[(k + 1) % 4][0], P[(k + 1) % 4][1]]);
  }
  v.start = null;
}
function furnSelect(v, i) {
  v.fSel = i; if (v.fHelper) { v.scene.remove(v.fHelper); v.fHelper.dispose(); v.fHelper = null; }
  const o = i == null ? null : v.fGroup && v.fGroup.children.find(c => c.userData.i === i);
  if (o) { v.fHelper = new v.T.BoxHelper(o, cssVar('--brand')); v.scene.add(v.fHelper); }
  const bar = $('.pv-sel', v.host); if (bar) bar.hidden = !o;
}
function furnPick(v, e) {       // מה נמצא מתחת לעכבר: רהיט ונקודה על הרצפה
  const T = v.T, r = v.renderer.domElement.getBoundingClientRect(), ndc = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const rc = v.fRay || (v.fRay = new T.Raycaster()); rc.setFromCamera(ndc, v.camera);
  let item = null;
  if (v.fGroup && v.fGroup.visible) { const hit = rc.intersectObjects(v.fGroup.children, true)[0]; if (hit) { let o = hit.object; while (o.parent && o.parent !== v.fGroup) o = o.parent; item = o.userData.i; } }
  const pt = rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3());
  return { item, pt };
}
function furnBind(v, host, plan, o) {
  if (!o.edit || plan.kind === 'model') return;
  const st = v.stage, design = () => plan.designs[plan.cur || 0];
  const toPx = pt => ({ x: pt.x / v.G.s + v.G.cx, y: pt.z / v.G.s + v.G.cy });
  let drag = null;
  st.addEventListener('pointerdown', e => {      // שלב capture: לפני OrbitControls
    if (v.mode !== 'doll' || e.button > 0 || e.target.closest('button')) return;
    const { item, pt } = furnPick(v, e), d = design();
    if (v.fPlace && pt) {
      d.furniture = d.furniture || []; const p = toPx(pt); d.furniture.push({ t: v.fPlace, x: p.x, y: p.y, r: 0 });
      v.fPlace = null; furnArm(host, null); furnBuild(v, d); furnSelect(v, d.furniture.length - 1); e.stopPropagation(); return;
    }
    if (item != null) { furnSelect(v, item); drag = { i: item, id: e.pointerId }; v.controls.enabled = false; st.setPointerCapture(e.pointerId); e.stopPropagation(); }
    else furnSelect(v, null);
  }, true);
  st.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { pt } = furnPick(v, e); if (!pt) return; const f = design().furniture[drag.i], p = toPx(pt); f.x = p.x; f.y = p.y;
    const ob = v.fGroup.children.find(c => c.userData.i === drag.i); if (ob) { ob.position.set(pt.x, 0, pt.z); if (v.fHelper) v.fHelper.update(); }
  }, true);
  const end = () => { if (!drag) return; drag = null; v.controls.enabled = v.mode === 'doll'; furnColliders(v, design()); };
  st.addEventListener('pointerup', end, true); st.addEventListener('pointercancel', end, true);
  st.addEventListener('keydown', e => {
    if (v.fSel == null) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); furnAct(v, plan, 'del'); }
    else if (e.key.toLowerCase() === 'r') furnAct(v, plan, 'rot');
  });
}
function furnAct(v, plan, act) {
  const d = plan.designs[plan.cur || 0], f = d.furniture && d.furniture[v.fSel]; if (!f) return;
  if (act === 'del') { d.furniture.splice(v.fSel, 1); furnBuild(v, d); return; }
  if (act === 'rot') { f.r = ((f.r || 0) + 90) % 360; const i = v.fSel; furnBuild(v, d); furnSelect(v, i); }
}
function furnArm(host, type) {
  $$('[data-pv-furn]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvFurn === type));
  const h = $('.pv-fhint', host); if (h) h.hidden = !type;
  const st = $('.tv-stage', host); if (st) st.classList.toggle('placing', !!type);
}
/* קליקים בפאנל (נקרא מתוך host.onclick של הצופה) */
function furnClick(e, v, plan, host) {
  const d = plan.designs && plan.designs[plan.cur || 0]; if (!d) return false;
  const fb = e.target.closest('[data-pv-furn]');
  if (fb) { const t = fb.dataset.pvFurn; v.fPlace = v.fPlace === t ? null : t; furnArm(host, v.fPlace); if (v.fPlace && v.mode !== 'doll') v.setMode('doll'); furnSelect(v, null); return true; }
  const fa = e.target.closest('[data-pv-fact]'); if (fa) { furnAct(v, plan, fa.dataset.pvFact); return true; }
  const fc = e.target.closest('[data-pv-fabric]'); if (fc) { d.fabric = fc.dataset.pvFabric; furnMats(v).fabric.color.set(FABRICS[d.fabric][1]); $$('[data-pv-fabric]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvFabric === d.fabric)); return true; }
  const fs = e.target.closest('[data-pv-fshow]'); if (fs) { v.fShow = v.fShow === false; if (v.fGroup) v.fGroup.visible = v.fShow; furnColliders(v, d); if (!v.fShow) furnSelect(v, null); fs.setAttribute('aria-pressed', v.fShow); fs.lastChild.textContent = v.fShow ? 'רהיטים מוצגים' : 'רהיטים מוסתרים'; return true; }
  return false;
}
function furnPanelHTML(p, o) {
  if (p.kind === 'model' || !p.designs) return '';
  const d = p.designs[p.cur || 0], has = (d.furniture || []).length;
  return `${o.edit ? `<div class="pv-row"><b>רהיטים</b><div class="pv-chips">${Object.entries(FURN).map(([k, f]) => `<button type="button" data-pv-furn="${k}" aria-pressed="false"><i class="ti ${f.ic}"></i>${f.n}</button>`).join('')}</div></div>` : ''}
    ${o.edit || has ? `<div class="pv-row"><b>ריפוד</b><div class="pv-chips">${Object.entries(FABRICS).map(([k, [n, c]]) => `<button type="button" data-pv-fabric="${k}" aria-pressed="${(d.fabric || 'sand') === k}"><i class="pv-sw" style="background:${c}"></i>${n}</button>`).join('')}${has ? '<button type="button" data-pv-fshow aria-pressed="true"><i class="ti ti-eye"></i><span>רהיטים מוצגים</span></button>' : ''}</div></div>` : ''}`;
}
const FURN_STAGE = `<p class="pv-fhint" hidden>לחצו על הרצפה כדי להציב את הרהיט</p>
  <div class="pv-sel" hidden><button type="button" data-pv-fact="rot"><i class="ti ti-rotate-clockwise"></i>סיבוב</button><button type="button" data-pv-fact="del"><i class="ti ti-trash"></i>מחיקה</button></div>`;
