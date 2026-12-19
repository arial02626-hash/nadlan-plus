/* ===========================================================
   שיפורי מפה (אריאל, 10.12.2026)
   1. מיקום מדויק במודעת נכס: חיפוש כתובת (Nominatim של OpenStreetMap, רק בלחיצה) + סיכה שגוררים.
      "רק אזור משוער" = שומרים נקודה מעוגלת (~300 מ׳), כך שהמיקום המדויק לא נשמר בכלל.
   2. "מה יש בסביבה" בחלון הנכס: מקומות אמיתיים מ-OpenStreetMap (Overpass), עם זמן הליכה משוער.
      נשמר בדפדפן 7 ימים כדי לא להעמיס על השירות החינמי.
   3. רשימת המפה מתעדכנת כשמזיזים את המפה (MAP.follow / MAP.view ב-app2).
   =========================================================== */
const LOC = { lat: null, lng: null, set: false, map: null, mk: null, tok: 0, deb: 0, lastQ: '' };
const LOC_ROUND = .003;   // ~300 מ׳
const locRound = v => Math.round(v / LOC_ROUND) * LOC_ROUND;

function locFieldHTML(l) {
  const exact = l ? l.loc_exact !== false && l.lat != null : true;
  return `<div class="loc-pick">
    <div class="loc-bar"><button type="button" class="btn btn-line" data-loc-find><i class="ti ti-map-search"></i>מציאת הכתובת במפה</button><span class="sm loc-msg" aria-live="polite">${l && l.lat != null ? 'המיקום שמור. אפשר לגרור את הסיכה לתיקון.' : 'אחרי שממלאים עיר ורחוב — לוחצים כאן, או מקישים על המפה.'}</span></div>
    <div id="locMap" class="loc-map" aria-label="מיקום הנכס: אפשר להקיש על המפה או לגרור את הסיכה"></div>
    <div class="seg loc-seg"><label class="chk"><input type="radio" name="loc_exact" value="1"${exact ? ' checked' : ''}><span>להציג מיקום מדויק</span></label><label class="chk"><input type="radio" name="loc_exact" value="0"${exact ? '' : ' checked'}><span>רק אזור משוער (כ-300 מ׳)</span></label></div>
  </div>`;
}
function locSetPin(lat, lng, msg) {
  LOC.lat = lat; LOC.lng = lng; LOC.set = true;
  if (LOC.mk) LOC.mk.setLatLng([lat, lng]);
  if (msg) { const m = $('.loc-msg'); if (m) m.textContent = msg; }
}
const locCoords = (lat, lng) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
async function reverseGeocode(lat, lng) {   // נקודה → רחוב ומספר (OpenStreetMap; רק אחרי גרירה/הקשה של המשתמש)
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=he&lat=${lat}&lon=${lng}`, { signal: ctl.signal });
    clearTimeout(t); if (!r.ok) return null;
    const a = ((await r.json()) || {}).address || {}; const road = a.road || a.pedestrian || a.footway;
    return road ? (road + (a.house_number ? ' ' + a.house_number : '')) : null;
  } catch (e) { return null; }
}
function initLocPicker(f, l) {
  const el = $('#locMap', f); if (!el) return;
  if (LOC.map) { LOC.map.remove(); LOC.map = null; }
  const has = l && l.lat != null, city = () => f.citySel.value === '__other' ? f.cityOther.value.trim() : f.citySel.value;
  const c = has ? [l.lat, l.lng] : (CITY_CENTER[city()] || [32.0853, 34.7818]);
  LOC.lat = has ? l.lat : null; LOC.lng = has ? l.lng : null; LOC.set = !!has;
  if (!window.L) { el.innerHTML = '<div class="map-fallback">המפה לא נטענה. המיקום יחושב מהכתובת.</div>'; }
  else {
    const m = LOC.map = L.map(el, { center: c, zoom: has ? 16 : 13, scrollWheelZoom: false });
    addBaseMap(m);
    LOC.mk = L.marker(c, { draggable: true, keyboard: true, title: 'מיקום הנכס', icon: L.divIcon({ className: '', html: '<div class="loc-pin"><i class="ti ti-map-pin-filled"></i></div>', iconSize: [34, 34], iconAnchor: [17, 32] }) }).addTo(m);
    LOC.mk.on('dragend', () => { const p = LOC.mk.getLatLng(); pinMoved(p.lat, p.lng); });
    m.on('click', e => pinMoved(e.latlng.lat, e.latlng.lng));
    setTimeout(() => m.invalidateSize(), 120);
  }
  const msg = $('.loc-msg', f);
  // גרירה/הקשה: המיקום נשמר, הקואורדינטות מוצגות, והרחוב מתעדכן לפי המפה
  async function pinMoved(lat, lng) {
    const tok = ++LOC.tok; locSetPin(lat, lng, `המיקום עודכן (${locCoords(lat, lng)}). מחפשים את הכתובת…`);
    const st = await reverseGeocode(lat, lng); if (tok !== LOC.tok) return;
    if (st) { f.street.value = st; LOC.lastQ = [st, city()].join(', '); }
    msg.textContent = st ? `המיקום עודכן: ${st} (${locCoords(lat, lng)}).` : `המיקום עודכן (${locCoords(lat, lng)}). הכתובת לא זוהתה — אפשר לכתוב אותה ידנית.`;
  }
  // כתובת → מיקום: כשמקלידים רחוב (אחרי הפסקה קצרה) או מחליפים עיר
  async function findAddress(manual) {
    const st = f.street.value.trim(), c = city();
    if (!st) { if (manual) { msg.textContent = 'קודם כותבים רחוב ומספר.'; f.street.focus(); } else if (c && CITY_CENTER[c] && !LOC.set && LOC.map) { LOC.map.setView(CITY_CENTER[c], 13); LOC.mk.setLatLng(CITY_CENTER[c]); } return; }
    const q = [st, c].filter(Boolean).join(', '); if (!manual && q === LOC.lastQ) return;
    LOC.lastQ = q; const tok = ++LOC.tok; msg.textContent = 'מחפשים את הכתובת במפה…';
    const p = await geocodeAddress(q); if (tok !== LOC.tok) return;
    if (!p) { msg.textContent = 'לא מצאנו את הכתובת. אפשר להקיש על המפה במקום הנכון או לגרור את הסיכה.'; if (!LOC.set && c && CITY_CENTER[c] && LOC.map) { LOC.map.setView(CITY_CENTER[c], 13); LOC.mk.setLatLng(CITY_CENTER[c]); } return; }
    locSetPin(p[0], p[1], `נמצא (${locCoords(p[0], p[1])}). אם הסיכה לא בדיוק במקום — גררו אותה.`);
    if (LOC.map) LOC.map.setView(p, 17, { animate: !reduce });
  }
  LOC.lastQ = has ? [f.street.value.trim(), city()].join(', ') : '';
  f.citySel.addEventListener('change', () => findAddress(false));
  if (f.cityOther) f.cityOther.addEventListener('change', () => findAddress(false));
  f.street.addEventListener('input', () => { clearTimeout(LOC.deb); if (/\d/.test(f.street.value)) LOC.deb = setTimeout(() => findAddress(false), 1200); });
  f.street.addEventListener('change', () => { clearTimeout(LOC.deb); findAddress(false); });
  $('[data-loc-find]', f).addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; await findAddress(true); b.disabled = false; });
}
async function geocodeAddress(q) {   // כתובת → [lat, lng] (OpenStreetMap; רק בלחיצה של המשתמש, בקשה אחת)
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=il&accept-language=he&q=' + encodeURIComponent(q), { signal: ctl.signal });
    clearTimeout(t); if (!r.ok) return null;
    const d = await r.json(); return d && d[0] ? [+d[0].lat, +d[0].lon] : null;
  } catch (e) { return null; }
}
/** שדות המיקום לשמירה (מעוגל כשבחרו "אזור משוער") */
async function locRow(f) {
  if (!LOC.set) {   // לא סימנו — מנסים פעם אחת מהכתובת, ואם לא — בלי מיקום (יוצג משוער לפי העיר)
    const city = f.citySel.value === '__other' ? f.cityOther.value.trim() : f.citySel.value;
    const p = f.street.value.trim() ? await geocodeAddress(f.street.value.trim() + ', ' + city) : null;
    if (p) { LOC.lat = p[0]; LOC.lng = p[1]; LOC.set = true; }
  }
  if (!LOC.set || !(LOC.lat > 29 && LOC.lat < 34 && LOC.lng > 34 && LOC.lng < 36.5)) return { lat: null, lng: null, loc_exact: false };
  const exact = f.loc_exact && f.loc_exact.value === '1';
  return exact ? { lat: +LOC.lat.toFixed(6), lng: +LOC.lng.toFixed(6), loc_exact: true } : { lat: +locRound(LOC.lat).toFixed(4), lng: +locRound(LOC.lng).toFixed(4), loc_exact: false };
}

/* ---------- מה יש בסביבה ---------- */
const NEAR_CATS = [
  { k: 'school', t: 'בתי ספר', i: 'ti-school', test: g => g.amenity === 'school' },
  { k: 'kg', t: 'גני ילדים', i: 'ti-horse-toy', test: g => g.amenity === 'kindergarten' },
  { k: 'train', t: 'רכבת / רכבת קלה', i: 'ti-train', test: g => /^(station|halt|tram_stop)$/.test(g.railway || '') || g.public_transport === 'station' },
  { k: 'bus', t: 'תחנות אוטובוס', i: 'ti-bus', test: g => g.highway === 'bus_stop' },
  { k: 'park', t: 'פארקים וגינות', i: 'ti-trees', test: g => g.leisure === 'park' || g.leisure === 'playground' },
  { k: 'food', t: 'סופרמרקטים', i: 'ti-shopping-cart', test: g => g.shop === 'supermarket' },
  { k: 'health', t: 'קופות חולים ובתי מרקחת', i: 'ti-first-aid-kit', test: g => /^(clinic|doctors|hospital|pharmacy)$/.test(g.amenity || '') || g.healthcare === 'clinic' }
];
const NEAR_TTL = 7 * 864e5;
const OVERPASS = [['https://overpass-api.de/api/interpreter', 12000], ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 20000], ['https://overpass.private.coffee/api/interpreter', 15000]];   // שרתי Overpass ציבוריים וחינמיים
function walkMin(m) { return Math.max(1, Math.round(m * 1.25 / 80)); }   // מרחק אווירי × 1.25 ≈ מסלול, 80 מ׳ לדקה
function distM(a, b, c, d) { const R = 6371e3, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; }
async function fetchNearby(lat, lng) {
  const key = 'nadlanplus_near_' + (LANG === 'he' ? '' : LANG + '_') + lat.toFixed(3) + ',' + lng.toFixed(3);
  try { const c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < NEAR_TTL) return c.d; } catch (e) {}
  const a = (r) => `(around:${r},${lat},${lng})`;
  const q = `[out:json][timeout:20];(nwr${a(1200)}[amenity~"^(school|kindergarten|clinic|doctors|hospital|pharmacy)$"];nwr${a(1500)}[railway~"^(station|halt|tram_stop)$"];node${a(500)}[highway=bus_stop];nwr${a(1000)}[leisure~"^(park|playground)$"];nwr${a(1200)}[shop=supermarket];);out center tags;`;
  let els = null;
  for (const [url, ms] of OVERPASS) {   // השרת הראשי עמוס לפעמים — עוברים לשרת גיבוי
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
      const j = r.ok ? await r.json() : null; clearTimeout(t);
      if (j && j.elements) { els = j.elements; break; }
    } catch (e) {}
  }
  if (!els) throw new Error('overpass unavailable');
  const d = NEAR_CATS.map(c => {
    const items = els.filter(e => c.test(e.tags || {})).map(e => { const p = e.center || e; const tg = e.tags || {}; return { n: tg['name:' + LANG] || (LANG === 'ar' ? tg.name || tg['name:he'] : tg['name:he'] || tg.name) || '', m: distM(lat, lng, p.lat, p.lon) }; }).sort((x, y) => x.m - y.m);
    return { k: c.k, n: items.length, near: items[0] ? { n: items[0].n, m: Math.round(items[0].m) } : null };
  });
  try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
  return d;
}
let NEAR_LAST = null;
document.addEventListener('click', e => { if (e.target.closest('[data-near-retry]') && NEAR_LAST) loadNearby(NEAR_LAST); });
async function loadNearby(l) {
  const box = $('#nearby'); if (!box || l.lat == null) return;
  box.innerHTML = '<h4><i class="ti ti-map-2"></i>מה יש בסביבה</h4><p class="sm near-wait"><span class="tv-spin sm"></span>בודקים מה יש בסביבה…</p>';
  let d; try { d = await fetchNearby(l.lat, l.lng); } catch (e) { if ($('#nearby') === box) box.innerHTML = '<h4><i class="ti ti-map-2"></i>מה יש בסביבה</h4><p class="sm">השירות החינמי לא ענה כרגע. <button type="button" class="lnk" data-near-retry>לנסות שוב</button></p>'; NEAR_LAST = l; return; }
  if ($('#nearby') !== box) return;   // החלון נסגר בינתיים
  const rows = d.filter(x => x.n).map(x => { const c = NEAR_CATS.find(c => c.k === x.k); return `<li><i class="ti ${c.i}" aria-hidden="true"></i><span><b>${c.t}</b> <small>${x.n} בסביבה</small>${x.near ? `<small class="near-1">הקרוב: ${x.near.n ? escH(x.near.n) + ' · ' : ''}${walkMin(x.near.m)} דק׳ הליכה</small>` : ''}</span></li>`; }).join('');
  box.innerHTML = `<h4><i class="ti ti-map-2"></i>מה יש בסביבה</h4>${rows ? `<ul class="near-list">${rows}</ul>` : '<p class="sm">לא נמצאו מקומות במאגר באזור הזה.</p>'}
    <p class="sm near-src">${l.approx ? 'לפי מיקום משוער של הנכס. ' : ''}זמני הליכה משוערים. מקור: © תורמי OpenStreetMap — ייתכנו חוסרים.</p>`;
}

/* ---------- רשימת המפה לפי תחום המפה ---------- */
document.addEventListener('change', e => { if (e.target.id === 'mapFollow') { MAP.follow = e.target.checked; renderMapList(); } });
document.addEventListener('click', e => { if (e.target.closest('[data-map-all]')) { fitMap(); renderMapList(); } });

/* ---------- תצוגת תלת־ממד (אריאל, 10.12.2026: "Liberty + 3D") ----------
   כפתור "תלת־ממד" פותח מעל המפה מפת MapLibre מוטה עם בנייני Liberty בגובה, ועליה סימוני המחיר
   (אותו pinHTML, לפי השכבה והסינון). ביציאה המפה הרגילה חוזרת לאותו מקום. Leaflet זום = MapLibre זום + 1. */
const M3 = { on: false, gl: null, el: null, mk: [] };
function m3Pins() {
  if (!M3.gl) return;
  M3.mk.forEach(m => m.remove()); M3.mk = [];
  filtered().forEach(l => {
    const w = document.createElement('div'); w.className = 'm3-pin'; w.innerHTML = pinHTML(l);
    w.addEventListener('click', e => { e.stopPropagation(); openListing(l.id); });
    w.addEventListener('mouseenter', () => highlight(l.id, true)); w.addEventListener('mouseleave', () => highlight(l.id, false));
    M3.mk.push(new maplibregl.Marker({ element: w, anchor: 'top-left' }).setLngLat([l.lng, l.lat]).addTo(M3.gl));
  });
}
function m3Bounds() { const b = M3.gl.getBounds(); return L.latLngBounds([b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]); }
async function toggle3D() {
  const btn = $('#map3dBtn'), lm = MAP.map; if (!lm) return;
  if (M3.on) {   // יציאה: המפה הרגילה חוזרת לאותו מקום
    const c = M3.gl.getCenter(); M3.on = MAP.m3 = false;
    M3.mk.forEach(m => m.remove()); M3.mk = []; M3.gl.remove(); M3.gl = null; M3.el.remove(); M3.el = null;
    $('#map').style.visibility = ''; $('#drawBtn').hidden = false; $('.map-note') && ($('.map-note').hidden = false);
    btn.setAttribute('aria-pressed', 'false'); $('span', btn).textContent = 'תלת־ממד';
    lm.invalidateSize(); MAP.auto = 0; lm.setView([c.lat, c.lng], Math.min(18, Math.round(M3.z + 1)), { animate: false }); renderPins();
    return;
  }
  try { await loadVectorLibs(); } catch (e) { toast('תצוגת תלת־ממד לא נתמכת בדפדפן הזה'); return; }
  if (S.area || MAP.rect) { resetAreaUI(); S.area = null; }
  const box = $('#map').parentElement, el = M3.el = document.createElement('div'); el.id = 'map3d'; el.setAttribute('aria-label', 'מפת נכסים בתלת־ממד');
  box.append(el); M3.on = MAP.m3 = true;
  let c = lm.getCenter(); const z = Math.max(15.2, lm.getZoom() - 1);
  if (lm.getZoom() < 15) {   // מרחוק אין בניינים בתלת־ממד — מתקרבים לנכס הקרוב למרכז מה שרואים
    const vis = filtered().filter(l => lm.getBounds().contains([l.lat, l.lng])), pool = vis.length ? vis : filtered();
    const near = pool.sort((a, b) => c.distanceTo([a.lat, a.lng]) - c.distanceTo([b.lat, b.lng]))[0];
    if (near) c = L.latLng(near.lat, near.lng);
  }
  const gl = M3.gl = new maplibregl.Map({ container: el, style: VMAP.style, center: [c.lng, c.lat], zoom: z, pitch: reduce ? 55 : 0, bearing: 0, maxPitch: 70, scrollZoom: false, attributionControl: { compact: true } });
  gl.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
  gl.once('styledata', () => tuneStyle(gl));
  gl.on('load', () => { if (!reduce) gl.easeTo({ pitch: 58, bearing: -18, zoom: Math.max(z, 15.6), duration: 1400 }); });
  gl.on('click', () => gl.scrollZoom.enable()); el.addEventListener('mouseleave', () => gl.scrollZoom.disable());
  gl.on('moveend', () => { M3.z = gl.getZoom(); MAP.view = m3Bounds(); if (MAP.follow) renderMapList(); });
  M3.z = z; $('#map').style.visibility = 'hidden'; $('#drawBtn').hidden = true; $('.map-note') && ($('.map-note').hidden = true);   // הקרדיט מגיע מהמפה עצמה
  btn.setAttribute('aria-pressed', 'true'); $('span', btn).textContent = 'מפה רגילה';
  m3Pins(); toast(matchMedia('(pointer:coarse)').matches ? 'שתי אצבעות: סיבוב והטיה' : 'גרירה עם הכפתור הימני (או Ctrl): סיבוב והטיה');
}
document.addEventListener('click', e => { if (e.target.closest('#map3dBtn')) toggle3D(); });
(function m3Init() { const b = $('#map3dBtn'); if (b && window.L && hasWebGL()) b.hidden = false; })();
