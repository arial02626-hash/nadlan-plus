/* =====================================================================
   סיור וירטואלי — שלב 1 (docs/סיור_וירטואלי_תלת_מימד.md)
   A. הטמעת סיור קיים מקישור (רשימת שירותים מותרים בלבד)
   B. סיור תמונות 360° עם מעבר בין חדרים, בצופה three.js (כבר בשימוש באתר — בלי תלות חדשה)
   אחסון: עד שיחובר שרת (משימה 4 / Supabase) הסיורים נשמרים רק בדפדפן (IndexedDB)
   ומסומנים "ממתין לאישור". כדי לחבר שרת מחליפים רק את TourStore.
   ===================================================================== */
const TOUR_HOSTS = {          // דומיינים מותרים להטמעה. להוספת שירות: להוסיף כאן
  'my.matterport.com': 'Matterport', 'poly.cam': 'Polycam', 'lumalabs.ai': 'Luma',
  'kuula.co': 'Kuula', 'momento360.com': 'Momento360'
};
const TOUR_MAX_ROOMS = 12;
const deg = Math.PI / 180;

/* ----- סיור לדוגמה: חדרים מצוירים בקוד (הדמיה, לא צילום) ----- */
const DEMO_ROOMS = {
  living:  { name: 'סלון', hx: 2.6, hz: 2.0, wall: [236, 228, 218], tile: [222, 214, 204], rug: { x: 0, z: .2, w: 1.1, d: .8, c: [150, 110, 100] },
    win: [{ wall: '-z', at: 0, w: 2 }], doors: [{ wall: '+x', at: .5, to: 'kitchen' }, { wall: '-x', at: -.8, to: 'bed' }] },
  kitchen: { name: 'מטבח', hx: 1.7, hz: 1.5, wall: [240, 238, 232], tile: [205, 200, 195],
    win: [{ wall: '+z', at: -.4, w: 1 }], doors: [{ wall: '-x', at: 0, to: 'living' }],
    bands: [{ wall: '+x', from: -1.4, to: 1.4, y0: -1.5, y1: -.6, c: [92, 84, 80] }, { wall: '+x', from: -1.4, to: 1.4, y0: .1, y1: .9, c: [214, 206, 196] }] },
  bed:     { name: 'חדר שינה', hx: 1.8, hz: 1.7, wall: [226, 230, 236], tile: [190, 160, 130], wood: 1, rug: { x: .4, z: 0, w: .9, d: 1, c: [236, 236, 240] },
    win: [{ wall: '-z', at: .2, w: 1.4 }], doors: [{ wall: '+x', at: -.3, to: 'living' }] }
};
const DEMO_TOURS = { b1: ['living', 'kitchen', 'bed'], r1: ['living', 'bed'] };
const FLOOR = -1.5, CEIL = 1.2;     // גובה עין 1.5 מ׳, תקרה 2.7 מ׳

function wallAlong(w, p) { return w[1] === 'x' ? p[2] : p[0]; }
function doorDir(R, d) {            // כיוון (yaw/pitch) לאמצע הדלת — שם יושבת נקודת המעבר
  const s = d.wall[0] === '+' ? 1 : -1, x = d.wall[1] === 'x' ? s * R.hx : d.at, z = d.wall[1] === 'z' ? s * R.hz : d.at, y = FLOOR + 1;
  return { yaw: Math.atan2(z, x) / deg, pitch: Math.atan2(y, Math.hypot(x, z)) / deg };
}
function demoPano(R, W = 2048) {    // מרנדר חדר-קופסה לתמונת equirectangular
  const H = W / 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), px = im.data;
  const wallOf = (ax, s) => (s > 0 ? '+' : '-') + ax;
  for (let j = 0; j < H; j++) {
    const lat = (.5 - (j + .5) / H) * Math.PI, sl = Math.sin(lat), cl = Math.cos(lat);
    for (let i = 0; i < W; i++) {
      const lon = 2 * Math.PI * (i + .5) / W, d = [cl * Math.cos(lon), sl, cl * Math.sin(lon)];
      const tx = d[0] ? R.hx / Math.abs(d[0]) : 1e9, tz = d[2] ? R.hz / Math.abs(d[2]) : 1e9, ty = d[1] > 0 ? CEIL / d[1] : d[1] < 0 ? FLOOR / d[1] : 1e9;
      const t = Math.min(tx, ty, tz), p = [d[0] * t, d[1] * t, d[2] * t];
      let c, edge;
      if (t === ty) {
        edge = Math.min(R.hx - Math.abs(p[0]), R.hz - Math.abs(p[2]));
        if (d[1] > 0) { const r = Math.hypot(p[0], p[2]); c = r < .22 ? [255, 250, 236] : [246, 244, 240]; }
        else {
          const g = R.wood ? .18 : .6, gx = (p[0] + 50) / (R.wood ? 1.2 : g), gz = (p[2] + 50) / g, fx = gx % 1, fz = gz % 1;
          const k = ((Math.floor(gx) + Math.floor(gz)) & 1) ? 1 : .955;
          c = (fx < .025 || fz < (R.wood ? .06 : .025)) ? R.tile.map(v => v * .8) : R.tile.map(v => v * k);
          const rg = R.rug; if (rg && Math.abs(p[0] - rg.x) < rg.w && Math.abs(p[2] - rg.z) < rg.d) c = rg.c;
        }
      } else {
        const ax = t === tx ? 'x' : 'z', w = wallOf(ax, ax === 'x' ? p[0] : p[2]), a = wallAlong(w, p), half = ax === 'x' ? R.hz : R.hx;
        edge = Math.min(half - Math.abs(a), p[1] - FLOOR, CEIL - p[1]);
        c = R.wall; if (p[1] < FLOOR + .1) c = R.wall.map(v => v * .82);
        for (const b of R.bands || []) if (b.wall === w && a > b.from && a < b.to && p[1] > b.y0 && p[1] < b.y1) c = b.c;
        for (const wi of R.win || []) if (wi.wall === w && Math.abs(a - wi.at) < wi.w / 2 && p[1] > -.4 && p[1] < .9) {
          const fr = Math.abs(a - wi.at) > wi.w / 2 - .05 || p[1] < -.35 || p[1] > .85 || Math.abs(a - wi.at) < .025;
          c = fr ? [250, 250, 250] : [150 + (p[1] + .4) * 50, 196 + (p[1] + .4) * 30, 236];
        }
        for (const dr of R.doors) if (dr.wall === w && Math.abs(a - dr.at) < .45 && p[1] < FLOOR + 2.1) {
          const fr = Math.abs(a - dr.at) > .4 || p[1] > FLOOR + 2.05; c = fr ? [250, 248, 244] : [176, 136, 98];
          if (!fr && Math.abs(a - dr.at - (dr.at > 0 ? -.3 : .3)) < .03 && Math.abs(p[1] - (FLOOR + 1)) < .03) c = [80, 80, 80];
        }
      }
      const sh = (1 - Math.min(.3, t * .035)) * (1 - .22 * Math.exp(-edge * 7)), o = (j * W + i) * 4;
      px[o] = c[0] * sh; px[o + 1] = c[1] * sh; px[o + 2] = c[2] * sh; px[o + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0); return cv;
}
function demoTour(id) {
  const keys = DEMO_TOURS[id]; if (!keys) return null;
  return { kind: '360', demo: true, start: keys[0], rooms: keys.map(k => {
    const R = DEMO_ROOMS[k];
    return { id: k, name: R.name, make: () => demoPano(R), links: R.doors.filter(d => keys.includes(d.to)).map(d => ({ ...doorDir(R, d), to: d.to })) };
  }) };
}

/* ----- אחסון: IndexedDB בדפדפן. להחלפה בשרת — לממש אותן 3 פונקציות ----- */
const TourStore = {
  db: null,
  open() {
    if (this.db) return this.db;
    return this.db = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no idb'));
      const r = indexedDB.open('nadlanplus_tours', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('tours');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('tours', mode), q = fn(t.objectStore('tours')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
  get(id) { return this.tx('readonly', s => s.get(id)).catch(() => null); },
  put(id, tour) { return this.tx('readwrite', s => s.put(tour, id)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); }
};
const TOUR_KNOWN = new Set();     // נכסים שיש להם טיוטה בדפדפן הזה
async function tourFor(id) {
  const own = await TourStore.get(id);
  if (own) { TOUR_KNOWN.add(id); return own; }
  return demoTour(id);
}

/* ----- דחיסה בצד הלקוח: WebP (או JPEG אם אין תמיכה), שתי רזולוציות, בלי נתוני EXIF/מיקום ----- */
async function toBitmap(file) {
  if (window.createImageBitmap) { try { return await createImageBitmap(file); } catch (e) { /* ננסה בדרך השנייה */ } }
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
}
function encode(src, w, jpg) {   // jpg: תמיד JPEG
  const sw = src.width, sh = src.height, W = Math.min(w, sw), H = Math.round(W * sh / sw);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); if (jpg) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); } x.drawImage(src, 0, 0, W, H);   // ב-JPEG אין שקיפות: רקע לבן ולא שחור
  if (jpg) return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('jpeg')), 'image/jpeg', .8));
  return new Promise(res => cv.toBlob(b => {
    if (b && b.type === 'image/webp') return res(b);
    cv.toBlob(res, 'image/jpeg', .85);
  }, 'image/webp', .85));
}
async function compressPano(file) {
  const bm = await toBitmap(file), w = bm.width, h = bm.height;
  const [big, small] = await Promise.all([encode(bm, 4096), encode(bm, 2048)]);
  if (bm.close) bm.close();
  return { big, small, ratio: w / h, w, h };
}

/* ----- הצופה ----- */
const lowEnd = () => innerWidth < 768 || (navigator.deviceMemory && navigator.deviceMemory < 4);
let TOUR_VIEW = null;
class TourViewer {
  constructor(host, tour, o = {}) {
    this.host = host; this.tour = tour; this.o = o; this.lon = 0; this.lat = 0; this.fov = 75; this.cache = new Map(); this.urls = [];
    this.stage = $('.tv-stage', host); this.hsLayer = $('.tv-hs', host); this.loading = $('.tv-load', host);
    this.vel = 0; this.dirty = true; this.alive = true; this.ptrs = new Map();
    const T = this.T = THREE_NS;
    this.renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
    this.renderer.outputColorSpace = T.LinearSRGBColorSpace;      // מעבר ישיר של צבעי התמונה
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.stage.prepend(this.renderer.domElement);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(this.fov, 1, 1, 1100);
    const g = new T.SphereGeometry(500, 64, 32); g.scale(-1, 1, 1);
    this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff })); this.scene.add(this.mesh);
    this.maxTex = this.renderer.capabilities.maxTextureSize;
    this.bind(); this.resize();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  roomById(id) { return this.tour.rooms.find(r => r.id === id); }
  async texture(room) {
    if (this.cache.has(room.id)) return this.cache.get(room.id);
    const p = (async () => {
      let src;
      if (room.make) src = room.make();
      else {
        const blob = lowEnd() || this.maxTex < 4096 ? (room.small || room.big) : (room.big || room.small);
        const url = URL.createObjectURL(blob); this.urls.push(url);
        src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
      }
      if (src.width > this.maxTex) { const c = document.createElement('canvas'); c.width = this.maxTex; c.height = this.maxTex / 2; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src = c; }
      const tex = new this.T.Texture(src); tex.needsUpdate = true; tex.generateMipmaps = false; tex.minFilter = this.T.LinearFilter;
      return tex;
    })();
    this.cache.set(room.id, p); return p;
  }
  async go(id, keepView) {
    const room = this.roomById(id); if (!room) return;
    this.cur = room; this.loading.hidden = false;
    if (!reduce && this.mesh.material.map) this.host.classList.add('tv-fade');
    try {
      const tex = await this.texture(room);
      if (!this.alive || this.cur !== room) return;
      this.mesh.material.map = tex; this.mesh.material.needsUpdate = true;
      if (!keepView) { this.lat = 0; this.fov = 75; }
    } catch (e) { toast('התמונה של החדר לא נטענה'); }
    this.loading.hidden = true; this.dirty = true; this.drawHotspots();
    setTimeout(() => this.host.classList.remove('tv-fade'), 60);
    $$('[data-room]', this.host).forEach(b => b.setAttribute('aria-current', b.dataset.room === id));
    const lab = $('.tv-room', this.host); if (lab) lab.textContent = room.name;
    if (this.o.onRoom) this.o.onRoom(room);
    // טעינה מראש של החדרים השכנים, בזמן שקט
    const pre = () => room.links.forEach(l => { const r = this.roomById(l.to); if (r) this.texture(r); });
    if (window.requestIdleCallback) requestIdleCallback(pre, { timeout: 1500 }); else setTimeout(pre, 400);
  }
  drawHotspots() {
    const r = this.cur; if (!r) return;
    this.hsLayer.innerHTML = r.links.map((l, i) => {
      const to = this.roomById(l.to); if (!to) return '';
      return `<button class="tv-spot" data-i="${i}" data-to="${escH(l.to)}" aria-label="מעבר אל ${escH(to.name)}"><i class="ti ti-arrow-big-up-lines"></i><span>${escH(to.name)}</span>${this.o.edit ? `<b class="tv-del" data-del="${i}" role="button" aria-label="מחיקת המעבר"><i class="ti ti-x"></i></b>` : ''}</button>`;
    }).join('');
    this.placeSpots();
  }
  dir(yaw, pitch) { const T = this.T, la = pitch * deg, lo = yaw * deg; return new T.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)); }
  placeSpots() {
    const r = this.cur; if (!r) return;
    const W = this.stage.clientWidth, H = this.stage.clientHeight, fwd = this.dir(this.lon, this.lat);
    $$('.tv-spot', this.hsLayer).forEach(b => {
      const l = r.links[+b.dataset.i], v = this.dir(l.yaw, l.pitch);
      if (v.dot(fwd) < .15) { b.style.visibility = 'hidden'; return; }
      v.multiplyScalar(400).project(this.camera);
      b.style.visibility = ''; b.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`;
    });
  }
  pick(cx, cy) {         // נקודה על המסך -> yaw/pitch
    const rc = this.stage.getBoundingClientRect(), v = new this.T.Vector3((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1, .5).unproject(this.camera).normalize();
    return { yaw: Math.round(Math.atan2(v.z, v.x) / deg * 10) / 10, pitch: Math.round(Math.asin(v.y) / deg * 10) / 10 };
  }
  bind() {
    const st = this.stage;
    st.addEventListener('pointerdown', e => {
      if (e.target.closest('.tv-spot')) return;
      st.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.drag = { x: e.clientX, y: e.clientY, lon: this.lon, lat: this.lat, moved: 0, t: performance.now() }; this.vel = 0;
      if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: this.fov }; }
    });
    st.addEventListener('pointermove', e => {
      if (!this.ptrs.has(e.pointerId)) return;
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinch && this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.setFov(this.pinch.fov * this.pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))); return; }
      const d = this.drag; if (!d) return;
      const k = this.fov / st.clientHeight, nl = d.lon - (e.clientX - d.x) * k;
      this.vel = (nl - this.lon); this.lon = nl;
      this.lat = clamp(d.lat + (e.clientY - d.y) * k, -85, 85);
      d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y)); this.dirty = true;
    });
    const up = e => {
      if (!this.ptrs.has(e.pointerId)) return;
      this.ptrs.delete(e.pointerId); if (this.ptrs.size < 2) this.pinch = null;
      const d = this.drag; this.drag = null;
      if (reduce) this.vel = 0;
      if (d && d.moved < 6 && this.o.onPick && e.type === 'pointerup') { this.vel = 0; this.o.onPick(this.pick(e.clientX, e.clientY)); }
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', e => { e.preventDefault(); this.setFov(this.fov + e.deltaY * .05); }, { passive: false });
    st.addEventListener('keydown', e => {
      const m = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
      if (m) { e.preventDefault(); this.lon += m[0]; this.lat = clamp(this.lat + m[1], -85, 85); this.dirty = true; }
      else if (e.key === '+' || e.key === '=') this.setFov(this.fov - 5);
      else if (e.key === '-') this.setFov(this.fov + 5);
    });
    this.hsLayer.addEventListener('click', e => {
      const del = e.target.closest('[data-del]');
      if (del && this.o.onDelete) { e.stopPropagation(); this.o.onDelete(+del.dataset.del); return; }
      const b = e.target.closest('.tv-spot'); if (b && !this.o.edit) this.go(b.dataset.to);
    });
  }
  setFov(f) { this.fov = clamp(f, 35, 95); this.dirty = true; }
  resize() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true; }
  loop() {
    if (!this.alive) return;
    if (!this.host.isConnected) { this.dispose(); return; }
    if (!this.drag && Math.abs(this.vel) > .01) { this.lon += this.vel; this.vel *= .92; this.dirty = true; }
    if (this.dirty) {
      this.dirty = false;
      if (this.camera.fov !== this.fov) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
      this.camera.lookAt(this.dir(this.lon, this.lat));
      this.renderer.render(this.scene, this.camera); this.placeSpots();
    }
    requestAnimationFrame(this.loop);
  }
  dispose() {
    if (!this.alive) return; this.alive = false; this.ro.disconnect();
    this.cache.forEach(p => p.then(t => t.dispose()).catch(() => {}));
    this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.renderer.dispose();
    if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
    this.urls.forEach(u => URL.revokeObjectURL(u));
    if (TOUR_VIEW === this) TOUR_VIEW = null;
  }
}
function viewerShell(tour, extra = '') {
  return `<div class="tv" dir="${DIR}">
    <div class="tv-stage" tabindex="0" aria-label="תצוגת 360 מעלות. גוררים או משתמשים בחצים כדי להסתובב, + ו- לזום"><div class="tv-hs"></div>
      <div class="tv-load" role="status"><span class="tv-spin"></span>טוען חדר…</div>
      <div class="tv-top"><span class="tv-room"></span>${tour.demo ? '<span class="tv-badge">הדמיה לדוגמה</span>' : ''}${tour.status === 'pending' ? '<span class="tv-badge warn">טיוטה — ממתין לאישור</span>' : ''}</div>
      <button class="tv-fs" type="button" aria-label="מסך מלא"><i class="ti ti-maximize"></i></button>
      ${extra}</div>
    <div class="tv-rooms" role="group" aria-label="חדרים">${tour.rooms.map(r => `<button type="button" data-room="${escH(r.id)}">${escH(r.name)}</button>`).join('')}</div></div>`;
}
function loadThree() { return THREE_NS ? Promise.resolve(THREE_NS) : import(THREE_SRC).then(ns => (THREE_NS = ns)); }
async function mountViewer(host, tour, o) {
  if (TOUR_VIEW) TOUR_VIEW.dispose();
  try { await loadThree(); } catch (e) { $('.tv-load', host).textContent = 'הצופה לא נטען. בדקו חיבור לאינטרנט ונסו שוב.'; return null; }
  let v;
  try { v = new TourViewer(host, tour, o); } catch (e) { $('.tv-load', host).textContent = 'הדפדפן הזה לא תומך בתצוגת 360 (WebGL).'; return null; }
  TOUR_VIEW = v;
  host.onclick = e => {
    const r = e.target.closest('[data-room]'); if (r) { v.go(r.dataset.room); return; }
    if (e.target.closest('.tv-fs')) { const el = $('.tv', host) || host; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
  };
  await v.go(o.start || tour.start || tour.rooms[0].id);
  return v;
}

/* ----- סיור מקישור חיצוני ----- */
function parseTourUrl(s) {
  let u; try { u = new URL(String(s).trim()); } catch (e) { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\./, '');
  const name = TOUR_HOSTS[host] || Object.entries(TOUR_HOSTS).find(([h]) => host.endsWith('.' + h))?.[1];
  return name ? { url: u.href, name } : null;
}
const embedHTML = t => `<div class="tv-embed"><iframe src="${escH(t.url)}" title="סיור וירטואלי (${escH(t.name)})" loading="lazy" allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"></iframe></div>`;

/* ----- חלון צפייה בסיור ----- */
async function openTour(id) {
  const l = LISTINGS.find(x => x.id === id), tour = await tourFor(id);
  if (!l || !tour) { toast('אין עדיין סיור לנכס הזה'); return; }
  const head = `<h3 id="dlgTitle">סיור וירטואלי — ${escH(l.street)}</h3>`;
  const notes = [];
  if (tour.demo) notes.push('זו הדמיה שצוירה במחשב להמחשת היכולת, ולא צילום של הנכס.');
  if (tour.status === 'pending') notes.push('הטיוטה נשמרה רק בדפדפן הזה. היא תוצג לגולשים רק אחרי אישור, כשיחובר השרת.');
  const foot = `${notes.length ? `<p class="tv-note">${notes.join(' ')}</p>` : ''}<div class="tv-actions"><button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה לנכס</button>${tour.demo ? '' : `<button class="btn btn-line" data-tour-edit="${escH(id)}"><i class="ti ti-pencil"></i>עריכת הסיור</button>`}</div>`;
  if (tour.kind === 'splat') { openSplatTour(l, tour); return; }
  if (tour.kind === 'plan' || tour.kind === 'model') { openPlanTour(l, tour); return; }
  if (tour.kind === 'link') { openDlg('html', { wide: true, kind: 'tour', html: head + embedHTML(tour) + foot }); return; }
  openDlg('html', { wide: true, kind: 'tour', html: head + `<div id="tourHost">${viewerShell(tour)}</div>` + foot, after: () => mountViewer($('#tourHost'), tour, {}) });
}

/* ----- עורך: הוספת סיור לנכס (לבעלי הנכס) ----- */
let ED = null;
async function openTourEditor(id) {
  const l = LISTINGS.find(x => x.id === id); if (!l) return;
  const saved = await TourStore.get(id);
  const isPlan = saved && (saved.kind === 'plan' || saved.kind === 'model');
  ED = { id, mode: saved && saved.kind === 'link' ? 'link' : saved && saved.kind === 'splat' ? '3d' : isPlan ? 'plan' : '360', plan: isPlan ? JSON.parse(JSON.stringify({ ...saved, img: null, file: null })) : newPlan(), splat: saved && saved.kind === 'splat' ? { file: saved.file, fileName: saved.fileName, size: saved.size, flip: saved.flip } : null, link: saved && saved.kind === 'link' ? saved.url : '', rooms: saved && saved.kind === '360' ? saved.rooms.map(r => ({ ...r, links: r.links.map(x => ({ ...x })) })) : [], start: saved && saved.start, sel: null, placing: null, thumbs: new Map(), saved: !!saved };
  ED.sel = ED.rooms[0] && ED.rooms[0].id;
  if (isPlan) { ED.plan.img = saved.img || null; ED.plan.file = saved.file || null; ED.plan.built = saved.kind === 'plan'; }
  const html = `<h3 id="dlgTitle">הוספת סיור וירטואלי</h3><p class="tv-sub">${escH(l.street)}, ${escH(l.city)}. הסיור יוצג בדף הנכס רק אחרי אישור.</p>
    <div class="cat-tabs tv-modes" role="tablist" aria-label="סוג הסיור">
      <button class="ct" role="tab" data-ed-mode="360" aria-selected="${ED.mode === '360'}"><i class="ti ti-360-view"></i>תמונות 360°</button>
      <button class="ct" role="tab" data-ed-mode="3d" aria-selected="${ED.mode === '3d'}"><i class="ti ti-cube-3d-sphere"></i>סיור תלת־ממדי</button>
      <button class="ct" role="tab" data-ed-mode="plan" aria-selected="${ED.mode === 'plan'}"><i class="ti ti-building-community"></i>נכס שלא נבנה</button>
      <button class="ct" role="tab" data-ed-mode="link" aria-selected="${ED.mode === 'link'}"><i class="ti ti-link"></i>קישור לסיור</button></div>
    <div id="edBody"></div>
    <div class="tv-actions"><button class="btn btn-primary" id="edSave"><i class="ti ti-send"></i>שליחה לאישור</button>${saved ? '<button class="btn btn-line" id="edDel"><i class="ti ti-trash"></i>מחיקת הטיוטה</button>' : ''}<button class="btn btn-line" data-back>ביטול</button></div>
    <p class="tv-note">גרסת הדגמה: הסיור נשמר רק בדפדפן הזה ועדיין לא נשלח אלינו.</p>`;
  openDlg('html', { wide: true, kind: 'tour-edit', html, after: () => bindEditor() });
}
function edRender() {
  const b = $('#edBody'); if (!b) return;
  $$('[data-ed-mode]').forEach(t => t.setAttribute('aria-selected', t.dataset.edMode === ED.mode));
  if (TOUR_VIEW) TOUR_VIEW.dispose();
  if (typeof SPLAT_VIEW !== 'undefined' && SPLAT_VIEW) SPLAT_VIEW.dispose();
  if (ED.mode === '3d') { b.innerHTML = splatEditorHTML(); splatEditorMount(); return; }
  if (ED.mode === 'plan') { b.innerHTML = planEditorHTML(); planEditorMount(); return; }
  if (ED.mode === 'link') {
    const ok = parseTourUrl(ED.link);
    b.innerHTML = `<label class="tv-field">קישור לסיור<input type="url" id="edLink" dir="ltr" inputmode="url" placeholder="https://my.matterport.com/show/?m=…" value="${escH(ED.link)}"></label>
      <p class="tv-hint">שירותים נתמכים: ${Object.values(TOUR_HOSTS).join(', ')}. מדביקים את קישור השיתוף של הסיור.</p>
      <div id="edPrev">${ok ? embedHTML(ok) : ED.link ? '<p class="tv-err" role="alert">הקישור לא מוכר. צריך קישור https מאחד השירותים שברשימה.</p>' : ''}</div>`;
    return;
  }
  const rooms = ED.rooms.map(r => `<li class="ed-room${r.id === ED.sel ? ' on' : ''}" data-ed-room="${escH(r.id)}">
      <img alt="" src="${ED.thumbs.get(r.id) || ''}"><div class="ed-meta"><input aria-label="שם החדר" data-ed-name="${escH(r.id)}" value="${escH(r.name)}" maxlength="30">
      <small>${r.links.length} מעברים${r.warn ? ' · <span class="tv-err">' + escH(r.warn) + '</span>' : ''}</small>
      <label class="ed-start"><input type="radio" name="edStart" value="${escH(r.id)}" ${ED.start === r.id ? 'checked' : ''}>חדר פתיחה</label></div>
      <button class="ed-x" data-ed-rm="${escH(r.id)}" aria-label="הסרת ${escH(r.name)}"><i class="ti ti-trash"></i></button></li>`).join('');
  const cur = ED.rooms.find(r => r.id === ED.sel);
  b.innerHTML = `<div class="ed-grid"><div>
      <label class="ed-drop"><input type="file" id="edFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-upload"></i><b>העלאת תמונות 360°</b><span>תמונות פנורמה מלאות (יחס 2:1) מהטלפון או ממצלמת 360. התמונות נדחסות במכשיר שלכם לפני השמירה.</span></label>
      <ol class="ed-rooms">${rooms}</ol>
      <p class="tv-hint">לפני העלאה: לוודא שאין בתמונות אנשים, מסמכים או פרטים מזהים. נתוני המיקום מהטלפון נמחקים אוטומטית.</p></div>
    <div>${cur ? `<div id="edView"></div>
      <div class="ed-link">${ED.rooms.length > 1 ? `<label>מעבר אל <select id="edTo">${ED.rooms.filter(r => r.id !== cur.id).map(r => `<option value="${escH(r.id)}">${escH(r.name)}</option>`).join('')}</select></label>
        <button class="btn btn-line" id="edPlace" aria-pressed="${!!ED.placing}"><i class="ti ti-map-pin-plus"></i>${ED.placing ? 'לחצו בתמונה על המקום' : 'הוספת נקודת מעבר'}</button>` : '<p class="tv-hint">כדי לחבר חדרים, העלו עוד תמונה.</p>'}</div>
      <p class="tv-hint">גוררים כדי להסתובב. "הוספת נקודת מעבר" ואז לחיצה על הדלת בתמונה. ✕ על נקודה מוחק אותה.</p>`
      : '<div class="ed-empty"><i class="ti ti-360-view"></i><p>כאן תופיע תצוגה של החדר שנבחר.</p></div>'}</div></div>`;
  if (cur) {
    const tour = { kind: '360', rooms: ED.rooms, start: cur.id };
    $('#edView').innerHTML = viewerShell(tour).replace('class="tv-rooms"', 'class="tv-rooms" hidden');
    mountViewer($('#edView'), tour, { edit: true, start: cur.id,
      onPick: p => { if (!ED.placing) return; const to = $('#edTo') && $('#edTo').value; if (!to) return; cur.links.push({ ...p, to }); ED.placing = null; TOUR_VIEW.drawHotspots(); edSyncPlace(); edCount(cur); },
      onDelete: i => { cur.links.splice(i, 1); TOUR_VIEW.drawHotspots(); edCount(cur); } });
  }
}
function edCount(r) { const s = $(`[data-ed-room="${CSS.escape(r.id)}"] small`); if (s) s.firstChild.textContent = r.links.length + ' מעברים'; }
function edSyncPlace() { const b = $('#edPlace'); if (!b) return; b.setAttribute('aria-pressed', !!ED.placing); b.lastChild.textContent = ED.placing ? 'לחצו בתמונה על המקום' : 'הוספת נקודת מעבר'; $('#edView .tv-stage')?.classList.toggle('placing', !!ED.placing); }
async function edAddFiles(files) {
  const list = [...files].slice(0, TOUR_MAX_ROOMS - ED.rooms.length);
  if (files.length > list.length) toast(`אפשר עד ${TOUR_MAX_ROOMS} חדרים בסיור`);
  for (const f of list) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast(`${f.name}: סוג קובץ לא נתמך`); continue; }
    toast(`מעבד את ${f.name}…`);
    try {
      const c = await compressPano(f), id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const room = { id, name: 'חדר ' + (ED.rooms.length + 1), big: c.big, small: c.small, links: [] };
      if (Math.abs(c.ratio - 2) > .08) room.warn = 'התמונה אינה ביחס 2:1 ותיראה מעוותת';
      else if (c.w < 3000) room.warn = 'רזולוציה נמוכה — התמונה תיראה מטושטשת';
      ED.rooms.push(room); if (!ED.start) ED.start = id; ED.sel = id;
    } catch (e) { toast(`${f.name}: לא הצלחנו לקרוא את התמונה`); }
  }
  edThumbs(); edRender();
}
function edThumbs() {         // תמונות ממוזערות לרשימה (נוצרות מהגרסה הקטנה)
  ED.rooms.forEach(r => { if (!ED.thumbs.has(r.id) && r.small) ED.thumbs.set(r.id, URL.createObjectURL(r.small)); });
}
function bindEditor() {
  const root = $('#dlgBody');
  if (root._edBound) { edThumbs(); edRender(); return; }   // #dlgBody קבוע — מחברים אירועים פעם אחת בלבד
  root._edBound = true;
  root.addEventListener('click', e => {
    if (!ED) return;
    const m = e.target.closest('[data-ed-mode]'); if (m) { ED.mode = m.dataset.edMode; edRender(); return; }
    const rm = e.target.closest('[data-ed-rm]');
    if (rm) { const id = rm.dataset.edRm; ED.rooms = ED.rooms.filter(r => r.id !== id); ED.rooms.forEach(r => { r.links = r.links.filter(x => x.to !== id); }); if (ED.start === id) ED.start = ED.rooms[0] && ED.rooms[0].id; if (ED.sel === id) ED.sel = ED.rooms[0] && ED.rooms[0].id; edThumbs(); edRender(); return; }
    if (e.target.closest('#edPlace')) { ED.placing = !ED.placing; edSyncPlace(); return; }
    const rr = e.target.closest('[data-ed-room]');
    if (rr && !e.target.closest('input,button') && rr.dataset.edRoom !== ED.sel) { ED.sel = rr.dataset.edRoom; ED.placing = null; edRender(); return; }
    if (e.target.closest('#edDel')) { TourStore.del(ED.id).then(() => { TOUR_KNOWN.delete(ED.id); toast('הטיוטה נמחקה'); openListing(ED.id); }); return; }
    if (e.target.closest('#edSave')) edSave();
  });
  root.addEventListener('input', e => {
    if (!ED) return;
    const n = e.target.closest('[data-ed-name]'); if (n) { const r = ED.rooms.find(x => x.id === n.dataset.edName); if (r) r.name = n.value.trim() || r.name; return; }
    if (e.target.id === 'edLink') { ED.link = e.target.value; clearTimeout(ED.lt); ED.lt = setTimeout(() => { const ok = parseTourUrl(ED.link), p = $('#edPrev'); if (p) p.innerHTML = ok ? embedHTML(ok) : ED.link ? '<p class="tv-err" role="alert">הקישור לא מוכר. צריך קישור https מאחד השירותים שברשימה.</p>' : ''; }, 500); }
  });
  root.addEventListener('change', e => {
    if (!ED) return;
    if (e.target.id === 'edFiles') edAddFiles(e.target.files);
    if (e.target.id === 'edSplat') splatPick(e.target.files[0]);
    if (e.target.name === 'edStart') ED.start = e.target.value;
  });
  edThumbs(); edRender();
}
async function edSave() {
  let tour;
  if (ED.mode === 'link') {
    const ok = parseTourUrl(ED.link); if (!ok) { toast('צריך קישור תקין מאחד השירותים הנתמכים'); return; }
    tour = { kind: 'link', url: ok.url, name: ok.name };
  } else if (ED.mode === 'plan') {
    const p = ED.plan;
    if (p.kind === 'model') { if (!p.file) { toast('צריך לבחור קובץ מודל'); return; } tour = { kind: 'model', file: p.file, fileName: p.fileName, size: p.size, sun: p.sun }; }
    else {
      if (!p.img || !p.scale || !p.walls.length) { toast('צריך תוכנית עם קנה מידה וקירות מסומנים'); return; }
      tour = { kind: 'plan', img: p.img, walls: p.walls, scale: p.scale, height: p.height, designs: p.designs, cur: p.cur || 0, sun: p.sun };
    }
  } else if (ED.mode === '3d') {
    if (!ED.splat) { toast('צריך להעלות קובץ סיור תלת־ממדי'); return; }
    const { file, fileName, size, flip } = ED.splat; tour = { kind: 'splat', file, fileName, size, flip };
  } else {
    if (!ED.rooms.length) { toast('צריך להעלות לפחות תמונת 360 אחת'); return; }
    const lonely = ED.rooms.length > 1 && ED.rooms.filter(r => !r.links.length && !ED.rooms.some(o => o.links.some(x => x.to === r.id)));
    if (lonely && lonely.length) toast(`שימו לב: אין מעבר אל ${lonely.map(r => r.name).join(', ')}. אפשר לעבור אליו גם מרשימת החדרים.`);
    tour = { kind: '360', start: ED.start || ED.rooms[0].id, rooms: ED.rooms.map(({ id, name, big, small, links }) => ({ id, name, big, small, links })) };
  }
  Object.assign(tour, { status: 'pending', listingId: ED.id, createdAt: new Date().toISOString() });
  try { await TourStore.put(ED.id, tour); TOUR_KNOWN.add(ED.id); }
  catch (e) { toast(e && e.name === 'QuotaExceededError' ? 'אין מספיק מקום בדפדפן. נסו פחות תמונות.' : 'השמירה נכשלה. נסו שוב.'); return; }
  const id = ED.id; ED.thumbs.forEach(u => URL.revokeObjectURL(u)); ED = null;
  toast('הסיור נשמר וממתין לאישור'); openTour(id);
}

/* ----- חיבור לדף הנכס ----- */
function tourButtons(l) {     // נקרא מתוך listingHTML
  const has = DEMO_TOURS[l.id] || TOUR_KNOWN.has(l.id);
  return {
    photo: has ? `<button class="tv-open" data-tour="${l.id}"><i class="ti ti-360-view"></i>סיור וירטואלי</button>` : '',
    tool: `<button class="tl" data-tour-edit="${l.id}"><i class="ti ti-360-view"></i>${TOUR_KNOWN.has(l.id) ? 'עריכת הסיור' : 'הוספת סיור'}</button>`
  };
}
function initTour() {
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tour]'); if (t) { e.preventDefault(); openTour(t.dataset.tour); return; }
    const ed = e.target.closest('[data-tour-edit]'); if (ed) { e.preventDefault(); openTourEditor(ed.dataset.tourEdit); }
  });
  dlg.addEventListener('close', () => { if (TOUR_VIEW) TOUR_VIEW.dispose(); if (ED) { ED.thumbs.forEach(u => URL.revokeObjectURL(u)); ED = null; } });
  // אילו נכסים כבר יש להם טיוטה בדפדפן הזה (כדי להציג את הכפתור בדף הנכס)
  TourStore.open().then(db => { const r = db.transaction('tours').objectStore('tours').getAllKeys(); r.onsuccess = () => r.result.forEach(k => TOUR_KNOWN.add(k)); }).catch(() => {});
}
