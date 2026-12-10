/* ===== מיקום על המפה במודעת רכב (אריאל, 10.12.2026) =====
   בטופס: מפה קטנה עם סיכה שגוררים/מקישים (מתחילה במרכז העיר שנכתבה). ברירת מחדל "אזור משוער" — נשמרת נקודה מעוגלת
   (~300 מ׳, כמו בנכסים); "מיקום מדויק" שומר את הנקודה עצמה. בלי סימון — לא נשמר מיקום.
   בחלון הרכב: מפה קטנה עם סיכה (מדויק) או עיגול (משוער). DB: car_listings.lat/lng/loc_exact (017_car_location.sql) */
const CLOC = { map: null, mk: null, set: false };
function carLocHTML(c) {
  const has = c && c.lat != null;
  return `<div class="loc-pick car-loc"><div class="loc-bar"><b><i class="ti ti-map-pin"></i> איפה אפשר לראות את הרכב? (לא חובה)</b></div>
    <p class="loc-msg sm">${has ? 'המיקום שמור. אפשר לגרור את הסיכה.' : 'מקישים על המפה או גוררים את הסיכה למקום שבו הרכב חונה בדרך כלל.'}</p>
    <div id="carLocMap" class="loc-map" aria-label="מפה לבחירת מיקום הרכב"></div>
    <div class="seg loc-seg"><label class="chk"><input type="radio" name="car_loc_exact" value="0"${c && c.loc_exact ? '' : ' checked'}><span>רק אזור משוער</span></label><label class="chk"><input type="radio" name="car_loc_exact" value="1"${c && c.loc_exact ? ' checked' : ''}><span>מיקום מדויק</span></label>${has ? '<button type="button" class="tl" data-car-loc-clear><i class="ti ti-x"></i>בלי מיקום</button>' : ''}</div></div>`;
}
function initCarLoc(f, c) {
  const el = $('#carLocMap'); if (!el || !window.L) return;
  CLOC.set = !!(c && c.lat != null);
  const cityPt = () => CITY_CENTER[f.city.value.trim()] || [32.08, 34.78];
  const start = CLOC.set ? [c.lat, c.lng] : cityPt();
  CLOC.map = L.map(el, { zoomControl: true, attributionControl: true }).setView(start, CLOC.set ? 15 : 12);
  addBaseMap(CLOC.map);
  CLOC.mk = L.marker(start, { draggable: true, icon: L.divIcon({ className: '', html: '<div class="loc-pin"><i class="ti ti-car"></i></div>', iconSize: [0, 0] }) }).addTo(CLOC.map);
  const mark = () => { CLOC.set = true; $('.loc-msg', f).textContent = 'המיקום סומן. אפשר לגרור כדי לדייק.'; };
  CLOC.mk.on('dragend', mark);
  CLOC.map.on('click', e => { CLOC.mk.setLatLng(e.latlng); mark(); });
  f.city.addEventListener('change', () => { if (!CLOC.set) { CLOC.map.setView(cityPt(), 12); CLOC.mk.setLatLng(cityPt()); } });
  f.addEventListener('click', e => { if (e.target.closest('[data-car-loc-clear]')) { CLOC.set = false; e.target.closest('[data-car-loc-clear]').remove(); $('.loc-msg', f).textContent = 'המיקום יימחק בשמירה. אפשר לסמן מחדש.'; } });
  setTimeout(() => CLOC.map.invalidateSize(), 200);
}
function carLocRow(f) {
  if (!CLOC.mk || !CLOC.set) return { lat: null, lng: null, loc_exact: false };
  const p = CLOC.mk.getLatLng(), exact = (new FormData(f)).get('car_loc_exact') === '1', r = v => Math.round(v / .003) * .003;
  const lat = exact ? p.lat : r(p.lat), lng = exact ? p.lng : r(p.lng);
  if (lat < 29 || lat > 34 || lng < 34 || lng > 36.5) return { lat: null, lng: null, loc_exact: false };   // מחוץ לישראל — לא שומרים
  return { lat: +lat.toFixed(6), lng: +lng.toFixed(6), loc_exact: exact };
}
function carMapHTML(c) { return c.lat != null ? `<div class="car-map-wrap"><b class="sm"><i class="ti ti-map-pin"></i> ${c.loc_exact ? 'מיקום הרכב' : 'אזור הרכב (משוער, כ-300 מ׳)'}</b><div id="carMiniMap" class="car-mini-map"></div></div>` : ''; }
function mountCarMap(c) {
  const el = $('#carMiniMap'); if (!el || !window.L || c.lat == null) return;
  const m = L.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: false }).setView([c.lat, c.lng], c.loc_exact ? 15 : 14);
  addBaseMap(m);
  if (c.loc_exact) L.marker([c.lat, c.lng], { icon: L.divIcon({ className: '', html: '<div class="loc-pin"><i class="ti ti-car"></i></div>', iconSize: [0, 0] }) }).addTo(m);
  else L.circle([c.lat, c.lng], { radius: 350, color: 'var(--brand)', weight: 2, fillOpacity: .12 }).addTo(m);
  setTimeout(() => m.invalidateSize(), 200);
}
