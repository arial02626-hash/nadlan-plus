/* =====================================================================
   מפת בסיס: OpenFreeMap (וקטורית, חינם, בלי מפתח ובלי מגבלת צפיות; נתוני OpenStreetMap)
   - נטענת רק כשהמפה נכנסת למסך (MapLibre ~300KB דחוס), דרך התוסף maplibre-gl-leaflet,
     כך שכל הסימונים, האשכולות וסימון האזור של Leaflet נשארים כמו שהם.
   - שמות בעברית (השם המקומי מ-OpenStreetMap) + תוסף כתיבה מימין לשמאל.
   - גיבוי: אם הדפדפן לא תומך ב-WebGL או שהשירות לא עונה — אריחי OpenStreetMap הרגילים.
   אישור אריאל: 7.12.2026 ("Yes, switch the map").
   ===================================================================== */
const VMAP = {
  style: 'https://tiles.openfreemap.org/styles/liberty',   // Liberty: צבעוני, בניינים ותלת־ממד (אריאל, 10.12.2026; קודם positron)
  js: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.js',
  css: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.css',
  plugin: 'https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js',
  rtl: 'https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js',
  ready: null
};
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = rej; document.head.append(s); }); }
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
function loadVectorLibs() {
  if (VMAP.ready) return VMAP.ready;
  VMAP.ready = (async () => {
    if (!hasWebGL()) throw new Error('no webgl');
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = VMAP.css; document.head.append(l);
    if (!window.maplibregl) await loadScript(VMAP.js);
    if (!L.maplibreGL) await loadScript(VMAP.plugin);
    try { if (maplibregl.getRTLTextPluginStatus && maplibregl.getRTLTextPluginStatus() === 'unavailable') maplibregl.setRTLTextPlugin(VMAP.rtl, true); } catch (e) { /* כבר נטען */ }
  })();
  return VMAP.ready;
}
function rasterBase(m) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">תורמי OpenStreetMap</a>' }).addTo(m);
}
function tuneStyle(gl) {   // שמות מקומיים (עברית) וצבעים שמתאימים לערכת הצבעים של האתר
  const col = n => (typeof cssVar === 'function' ? cssVar(n) : '') || null;
  const water = col('--blue-soft');
  (gl.getStyle().layers || []).forEach(ly => {
    try {
      if (ly.layout && ly.layout['text-field']) gl.setLayoutProperty(ly.id, 'text-field', LANG === 'en' ? ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']] : LANG === 'ar' ? ['coalesce', ['get', 'name:ar'], ['get', 'name']] : ['coalesce', ['get', 'name'], ['get', 'name_en']]);   // שמות מקומות בשפת האתר
      if (ly.type === 'fill' && ly.id === 'water' && water) gl.setPaintProperty(ly.id, 'fill-color', water);
      if (ly.id === 'poi_r20' || ly.id === 'poi_r7') gl.setLayoutProperty(ly.id, 'visibility', 'none');   // פחות אייקונים קטנים שמתחרים בסימוני המחיר
    } catch (e) { /* שכבה שלא תומכת — מדלגים */ }
  });
}
/** מוסיף מפת בסיס למפת Leaflet: וקטורית אם אפשר, אחרת אריחים רגילים */
function addBaseMap(m) {
  const box = m.getContainer(); let gone = false; m.on('unload', () => { gone = true; });   // סגרו את החלון לפני שהמפה נטענה
  loadVectorLibs().then(() => {
    if (gone) return;
    const layer = L.maplibreGL({ style: VMAP.style, interactive: false }).addTo(m);
    box.classList.add('vec');   // הקרדיט (OpenFreeMap, OpenMapTiles, OpenStreetMap) מגיע מהסגנון עצמו ומוצג אוטומטית
    const gl = layer.getMaplibreMap && layer.getMaplibreMap();
    if (gl) {
      gl.once('styledata', () => tuneStyle(gl));
      gl.on('error', e => { if (!gone && !box.dataset.fb && e && e.error && /Failed to fetch|NetworkError|style/i.test(String(e.error.message))) { box.dataset.fb = 1; m.removeLayer(layer); box.classList.remove('vec'); rasterBase(m); } });
    }
  }).catch(() => { if (!gone) rasterBase(m); });
}
