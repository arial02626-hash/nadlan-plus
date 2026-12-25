/* NexIL — service worker (נוצר על ידי src/build.py; לא לערוך את sw.js ישירות)
   מטרה: התקנה כאפליקציה ועבודה בסיסית בלי אינטרנט.
   - דפי האתר: קודם רשת (תמיד הגרסה העדכנית), ואם אין רשת — מהזיכרון
   - קבצי האתר (assets): מהזיכרון, ומתעדכנים ברקע
   - גופנים, סמלים, ספריות ותמונות מ-CDN: מהזיכרון אחרי הפעם הראשונה (עם תקרה למספר התמונות)
   - לא נשמרים: שליחת טפסים, אריחי מפה, ובקשות שאינן GET */
const VERSION = 'b6da81f5d5';
const CORE = 'np-core-' + VERSION, RUNTIME = 'np-runtime-v1', IMAGES = 'np-images-v1', MAX_IMAGES = 80;
const PRECACHE = ["./", "assets/app.css?v=b6da81f5d5", "assets/app.js?v=b6da81f5d5", "manifest.webmanifest", "assets/icons/icon-192.png"];
const CDN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//;

self.addEventListener('install', e => {
  // cache: 'reload' — הגרסה החדשה נשמרת מהשרת עצמו, לא מהזיכרון של הדפדפן (שם יכול להיות עוד הדף הקודם)
  e.waitUntil(caches.open(CORE).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('np-core-') && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
async function networkFirst(req, fallbackUrl) {
  try {
    // דפי האתר: תמיד בודקים מול השרת (עם ETag, אז בלי הורדה אם לא השתנה). בלי זה GitHub Pages מאפשר לדפדפן לתת עד 10 דקות דף ישן.
    let net = req;
    if (req.mode === 'navigate') { try { net = new Request(req, { cache: 'no-cache' }); } catch (e) { /* דפדפן ישן — כמו קודם */ } }
    const res = await fetch(net);
    if (req.mode === 'navigate' && (res.status === 429 || res.status >= 500)) { const old = (await caches.match(req, { ignoreSearch: true })) || (fallbackUrl && await caches.match(fallbackUrl)); if (old) return old; }   // השרת עמוס או נפל: העותק האחרון עדיף על דף שגיאה
    if (res.ok) { const c = await caches.open(RUNTIME); c.put(req.mode === 'navigate' ? req.url.split(/[?#]/)[0] : req, res.clone()); }   // דף: עותק אחד, בלי מה שבא בכתובת
    return res;
  } catch (err) {
    return (await caches.match(req, { ignoreSearch: req.mode === 'navigate' })) || (fallbackUrl && await caches.match(fallbackUrl)) || Response.error();
  }
}
async function cacheFirst(req, cacheName, max) {
  const hit = await caches.match(req); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') { const c = await caches.open(cacheName); c.put(req, res.clone()); if (max) trim(cacheName, max); }
  return res;
}
async function staleWhileRevalidate(req) {
  const hit = await caches.match(req);
  const net = fetch(req).then(res => { if (res.ok) caches.open(RUNTIME).then(c => c.put(req, res.clone())); return res; }).catch(() => hit);
  return hit || net;
}

async function i18nFirst(req) {   // עותק אחד לכל שפה: גרסה חדשה מוחקת את הקודמת; בלי רשת — העותק האחרון
  const c = await caches.open(RUNTIME);
  try {
    const res = await fetch(req);
    if (res.ok) { const old = await c.keys(req, { ignoreSearch: true }); await Promise.all(old.map(k => c.delete(k))); await c.put(req, res.clone()); return res; }
    return (await c.match(req, { ignoreSearch: true })) || res;   // השרת החזיר שגיאה: העותק האחרון עדיף
  } catch (e) { return (await c.match(req, { ignoreSearch: true })) || Response.error(); }
}
const LANDING = /\/p\/(index\.html)?$/;   // חבילה 14: דף הנחיתה — אותו דף לכל המודעות
async function landingFirst(req, key) {   // תמיד מהרשת; עותק אחד לכל הכתובות. אף פעם לא דף הבית במקומו
  try {
    const res = await fetch(req.url, { cache: 'no-cache' });
    if (res.ok) { const c = await caches.open(RUNTIME); c.put(key, res.clone()); }
    else if (res.status === 429 || res.status >= 500) return (await caches.match(key)) || res;
    return res;
  } catch (e) { return (await caches.match(key)) || Response.error(); }
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate' && LANDING.test(url.pathname)) { e.respondWith(landingFirst(req, url.origin + url.pathname)); return; }
    if (req.mode === 'navigate') { e.respondWith(networkFirst(req, './')); return; }
    if (url.pathname.endsWith('/version.json')) return;   // בדיקת העדכון: רק מהרשת, בלי לשמור עותק
    if (url.pathname.includes('/i18n/')) { e.respondWith(i18nFirst(req)); return; }   // חבילה 11: מילון התרגום
    if (url.pathname.endsWith('.json')) { e.respondWith(networkFirst(req)); return; }   // כתבות: תמיד עדכני כשיש רשת
    e.respondWith(staleWhileRevalidate(req)); return;
  }
  if (CDN.test(req.url)) { e.respondWith(cacheFirst(req, RUNTIME)); return; }
  if (url.hostname === 'images.unsplash.com' || url.hostname === 'upload.wikimedia.org') { e.respondWith(cacheFirst(req, IMAGES, MAX_IMAGES)); return; }
  // כל השאר (אריחי מפה, טפסים, שירותים מוטמעים): ישירות לרשת
});
