/* =====================================================================
   סיור וירטואלי — עיצוב לכל חדר (שלב 3)
   החדרים מזוהים אוטומטית מהקירות: התוכנית מצוירת לרשת של 10 ס״מ, הקירות (כולל דלתות וחלונות,
   שנחשבים גבול בין חדרים) מסומנים, וכל שטח סגור שלא מחובר לחוץ הוא חדר.
   לכל חדר רצפה משלו, ולכל קיר צבע נפרד בכל צד — לפי החדר שבאותו צד.
   הבחירות נשמרות בגרסת העיצוב: design.roomStyles = [{ x, y, floor, wall }] —
   נקודה בפיקסלים של התוכנית שמזהה את החדר, כך שהבחירה נשמרת גם אם החדרים מזוהים מחדש.
   לא מציגים שטח חדר: החישוב מהרשת מקטין את השטח בגלל עובי הקירות, ושטח שגוי מטעה בנדל״ן.
   ===================================================================== */
const ROOM_CELL = .1, ROOM_MIN_AREA = .8;

function detectRooms(G) {
  const c = ROOM_CELL, x0 = -G.w / 2 - .6, z0 = -G.d / 2 - .6, nx = Math.ceil((G.w + 1.2) / c), nz = Math.ceil((G.d + 1.2) / c);
  const grid = new Int32Array(nx * nz), at = (x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); return i >= 0 && j >= 0 && i < nx && j < nz ? j * nx + i : -1; };
  for (const w of G.walls) {        // סימון קירות (עם הארכה בפינות כדי שלא יישארו חורים)
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz); if (L < .05) continue;
    const ux = dx / L, uz = dz / L, nxv = -uz, nzv = ux;
    for (let t = -PL_T / 2 - .05; t <= L + PL_T / 2 + .05; t += .03) for (let o = -PL_T / 2 - .03; o <= PL_T / 2 + .03; o += .03) { const k = at(w.a[0] + ux * t + nxv * o, w.a[1] + uz * t + nzv * o); if (k >= 0) grid[k] = -1; }
  }
  const stack = [];                  // הצפה מבחוץ: כל מה שמחובר לשוליים הוא חוץ
  for (let i = 0; i < nx; i++) stack.push(i, (nz - 1) * nx + i); for (let j = 0; j < nz; j++) stack.push(j * nx, j * nx + nx - 1);
  while (stack.length) { const k = stack.pop(); if (grid[k] !== 0) continue; grid[k] = -2; const i = k % nx, j = (k - i) / nx; if (i > 0) stack.push(k - 1); if (i < nx - 1) stack.push(k + 1); if (j > 0) stack.push(k - nx); if (j < nz - 1) stack.push(k + nx); }
  const rooms = []; let id = 0;
  for (let k = 0; k < grid.length; k++) {
    if (grid[k] !== 0) continue; id++; const cells = []; stack.push(k);
    while (stack.length) { const q = stack.pop(); if (grid[q] !== 0) continue; grid[q] = id; cells.push(q); const i = q % nx, j = (q - i) / nx; if (i > 0) stack.push(q - 1); if (i < nx - 1) stack.push(q + 1); if (j > 0) stack.push(q - nx); if (j < nz - 1) stack.push(q + nx); }
    const area = cells.length * c * c;
    if (area < ROOM_MIN_AREA) { cells.forEach(q => { grid[q] = -3; }); continue; }
    let sx = 0, sz = 0; cells.forEach(q => { sx += q % nx; sz += Math.floor(q / nx); }); sx /= cells.length; sz /= cells.length;
    let rep = cells[0], best = 1e9; cells.forEach(q => { const d = (q % nx - sx) ** 2 + (Math.floor(q / nx) - sz) ** 2; if (d < best) { best = d; rep = q; } });   // תא מייצג קרוב למרכז
    rooms.push({ gid: id, cells, area, rep: [x0 + (rep % nx + .5) * c, z0 + (Math.floor(rep / nx) + .5) * c] });
  }
  rooms.sort((a, b) => b.area - a.area).forEach((r, i) => { r.n = i + 1; });
  return { x0, z0, nx, nz, grid, rooms, at };
}
function roomAtM(v, x, z) { const R = v.R; if (!R) return null; const k = R.at(x, z); if (k < 0) return null; const g = R.grid[k]; return g > 0 ? R.rooms.find(r => r.gid === g) || null : null; }

function roomFloorGeo(T, R, room) {     // רצפת חדר מרצועות של תאים; UV במטרים/2 (אריח מרקם = 2 מ׳)
  const pos = [], uv = [], idx = [], c = ROOM_CELL, set = new Set(room.cells);
  for (let j = 0; j < R.nz; j++) {
    let i = 0;
    while (i < R.nx) {
      if (!set.has(j * R.nx + i)) { i++; continue; }
      let e = i; while (e + 1 < R.nx && set.has(j * R.nx + e + 1)) e++;
      const xa = R.x0 + i * c - .08, xb = R.x0 + (e + 1) * c + .08, za = R.z0 + j * c - .08, zb = R.z0 + (j + 1) * c + .08, b = pos.length / 3;   // חפיפה קלה מתחת לקירות
      pos.push(xa, 0, za, xb, 0, za, xb, 0, zb, xa, 0, zb); uv.push(xa / 2, -za / 2, xb / 2, -za / 2, xb / 2, -zb / 2, xa / 2, -zb / 2);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2); i = e + 1;
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function roomsInit(v) {                 // נקרא ב-build לפני בניית הקירות
  const T = v.T; v.R = detectRooms(v.G); v.roomSel = null;
  v.R.rooms.forEach(r => {
    r.floorMat = new T.MeshStandardMaterial({ roughness: .75 }); r.wallMat = new T.MeshStandardMaterial({ roughness: .92 });
    r.mesh = new T.Mesh(roomFloorGeo(T, v.R, r), r.floorMat); r.mesh.position.y = .002; r.mesh.receiveShadow = true; r.mesh.userData.room = r; v.group.add(r.mesh);
  });
}
function roomWallMats(v, cx, cz, nx, nz) {   // [צד +z, צד -z] לפי החדר שבכל צד של קטע הקיר
  // דוגמים מעבר לשוליים שסומנו כקיר ברשת (עד ~0.2 מ׳ ממרכז הקיר), ואם צריך — עוד קצת רחוק
  const side = s => { for (const off of [.3, .45, .65]) { const r = roomAtM(v, cx + nx * off * s, cz + nz * off * s); if (r) return r.wallMat; } return v.mats.wall; };
  return [side(1), side(-1)];
}
const roomPx = (v, r) => ({ x: Math.round(r.rep[0] / v.G.s + v.G.cx), y: Math.round(r.rep[1] / v.G.s + v.G.cy) });
function roomStyleOf(v, d, r) {        // הבחירה שנשמרה לחדר (לפי נקודה שבתוכו), אחרת ברירת המחדל של הדירה
  for (const st of d.roomStyles || []) { const hit = roomAtM(v, (st.x - v.G.cx) * v.G.s, (st.y - v.G.cy) * v.G.s); if (hit === r) return st; }
  return null;
}
function roomsApply(v, d) {
  if (!v.R) return;
  v.R.rooms.forEach(r => {
    const st = roomStyleOf(v, d, r), fl = (st && st.floor) || d.floor, wl = (st && st.wall) || d.wall;
    r.floorMat.map = v.tex(fl); r.floorMat.needsUpdate = true; r.wallMat.color.set(WALLS[wl][1]);
    r.floorMat.emissive.set(v.roomSel === r ? cssVar('--brand') : '#000000'); r.floorMat.emissiveIntensity = v.roomSel === r ? .18 : 0;
  });
}
function roomsDispose(v) { if (v.R) v.R.rooms.forEach(r => { r.floorMat.dispose(); r.wallMat.dispose(); }); }

/* ----- בחירת חדר: רשימה + לחיצה על הרצפה ----- */
function roomsRowHTML(v, plan) {
  if (!v.R || v.R.rooms.length < 2) return '';
  const d = plan.designs[plan.cur || 0];
  return `<div class="pv-row"><b>עיצוב לחדר</b><div class="pv-chips"><button type="button" data-pv-room="all" aria-pressed="${v.roomSel == null}"><i class="ti ti-home"></i>כל הדירה</button>${v.R.rooms.map(r => `<button type="button" data-pv-room="${r.n}" aria-pressed="${v.roomSel === r}">חדר ${r.n}${roomStyleOf(v, d, r) ? ' <i class="ti ti-palette" aria-label="עוצב בנפרד"></i>' : ''}</button>`).join('')}</div></div>
    ${v.roomSel ? `<p class="tv-hint pv-roomhint">בחירת ריצוף וצבע קירות תחול רק על חדר ${v.roomSel.n}. ${roomStyleOf(v, d, v.roomSel) ? '<button type="button" class="lnk" data-pv-room-reset>החזרת החדר לעיצוב של כל הדירה</button>' : ''}</p>` : ''}`;
}
function roomsRefresh(v, plan, host) {
  const box = $('.pv-rooms-host', host); if (box) box.innerHTML = roomsRowHTML(v, plan);
  const d = plan.designs[plan.cur || 0], st = v.roomSel && roomStyleOf(v, d, v.roomSel), fl = (st && st.floor) || d.floor, wl = (st && st.wall) || d.wall;
  $$('[data-pv-floor]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvFloor === fl));
  $$('[data-pv-wall]', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.pvWall === wl));
  roomsApply(v, d);
}
function roomSelect(v, plan, host, r) { v.roomSel = r || null; roomsRefresh(v, plan, host); }
function roomsBind(v, host, plan) {
  if (!v.R) return;
  roomsRefresh(v, plan, host);
  const st = v.stage; let down = null;
  st.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  st.addEventListener('pointerup', e => {     // לחיצה (בלי גרירה) על רצפת חדר בוחרת אותו
    if (!down || v.mode !== 'doll' || v.fPlace || e.target.closest('button')) return;
    if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) return;
    const T = v.T, rc = v.renderer.domElement.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), v.camera);
    if (v.fGroup && v.fGroup.visible && ray.intersectObjects(v.fGroup.children, true).length) return;   // לחיצה על רהיט — לא בוחרים חדר
    const hit = ray.intersectObjects(v.R.rooms.map(r => r.mesh), false)[0];
    roomSelect(v, plan, host, hit ? hit.object.userData.room : null);
  });
}
/* קליקים בפאנל. מחזיר true אם טופל */
function roomClick(e, v, plan, host) {
  if (!v.R) return false;
  const d = plan.designs[plan.cur || 0];
  const rb = e.target.closest('[data-pv-room]'); if (rb) { roomSelect(v, plan, host, rb.dataset.pvRoom === 'all' ? null : v.R.rooms.find(r => String(r.n) === rb.dataset.pvRoom)); return true; }
  if (e.target.closest('[data-pv-room-reset]')) { const cur = roomStyleOf(v, d, v.roomSel); d.roomStyles = (d.roomStyles || []).filter(s => s !== cur); roomsRefresh(v, plan, host); return true; }
  if (!v.roomSel) return false;            // בלי חדר נבחר: הבחירה חלה על כל הדירה (הטיפול הרגיל)
  const fl = e.target.closest('[data-pv-floor]'), wl = e.target.closest('[data-pv-wall]'); if (!fl && !wl) return false;
  d.roomStyles = d.roomStyles || []; let st = roomStyleOf(v, d, v.roomSel);
  if (!st) { st = { ...roomPx(v, v.roomSel) }; d.roomStyles.push(st); }
  if (fl) st.floor = fl.dataset.pvFloor; if (wl) st.wall = wl.dataset.pvWall;
  roomsRefresh(v, plan, host); return true;
}
