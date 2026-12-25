/* מכין את מה שעולה לאחסון: node hosting/pack.mjs  →  .cf/site (רק קבצים שגולשים צריכים) + .cf/config.mjs (לקוד התצוגה המקדימה).
   לא משנה שום קובץ באתר עצמו. נעצר עם הודעה אם משהו לא תקין, ואז הגרסה הקודמת נשארת באוויר. */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, '.cf'), SITE = join(OUT, 'site');
const read = p => readFileSync(join(ROOT, p), 'utf8'), stop = m => { console.error('✖ ' + m); process.exit(1); };

/* ---------- מה עולה ---------- */
const FILES = [...readdirSync(ROOT).filter(f => f.endsWith('.html')), 'manifest.webmanifest', 'sw.js', 'version.json', 'robots.txt', 'sitemap.xml',
  'i18n/en.json', 'i18n/ar.json', ...['articles', 'ads', 'deals', 'market', 'cities', 'car_makers'].map(f => `data/${f}.json`),
  ...readdirSync(join(ROOT, 'docs/legal')).filter(f => f.endsWith('.md')).map(f => 'docs/legal/' + f)];
rmSync(OUT, { recursive: true, force: true }); mkdirSync(SITE, { recursive: true });
for (const f of FILES) { if (!existsSync(join(ROOT, f))) stop(`חסר קובץ: ${f}. להריץ קודם python src/build.py`); cpSync(join(ROOT, f), join(SITE, f)); }
const site = (/^SITE_URL = '([^']+)'/m.exec(read('src/build.py')) || stop('לא נמצא SITE_URL ב-src/build.py'))[1];
if (!read('index.html').includes(`<link rel="canonical" href="${site}">`)) stop('SITE_URL ב-src/build.py השתנה והדפים לא נבנו. להריץ python src/build.py');
for (const d of ['assets', 'p']) cpSync(join(ROOT, d), join(SITE, d), { recursive: true });
const walk = d => readdirSync(d).flatMap(n => { const f = join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });   // לא withFileTypes: בתיקייה של OneDrive קובץ מסונכרן נראה שם כמו קישור
const all = walk(SITE);

/* ---------- השרת: אותה כתובת ואותו מפתח ציבורי כמו באתר ---------- */
const m = /supabase: \{ url: '([^']+)', key: '([^']+)'/.exec(read('src/app1.js')) || stop('לא נמצאו פרטי השרת ב-src/app1.js');
const SB = { url: m[1].replace(/\/$/, ''), key: m[2] }, host = new URL(SB.url).host;
if (!SB.key.startsWith('sb_publishable_')) stop('המפתח ב-src/app1.js הוא לא המפתח הציבורי');

/* ---------- קוד מוטמע: רק מה שמוכר לפי טביעת אצבע ---------- */
const HANDLER = /\son(?:error|load|click|input|change|submit|key\w+|mouse\w+|pointer\w+|touch\w+|focus|blur|toggle)\s*=\s*\\?["']/i;
const hashes = new Set();
for (const f of all.filter(f => /\.(html|js)$/.test(f))) {
  const t = readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), name = relative(SITE, f), bad = HANDLER.exec(t);   // הדפדפן מחשב את הטביעה עם \n
  if (bad) stop(`${name}: "${bad[0].trim()}…" בתוך HTML נחסם באחסון. להשתמש ב-addEventListener או ב-data-err (app0)`);
  if (f.endsWith('.html')) for (const [, attrs, code] of t.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))
    if (!/\bsrc\s*=/.test(attrs) && !/type="application\/(?:ld\+)?json"/.test(attrs)) hashes.add(`'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`);
}

/* ---------- כותרות האבטחה ---------- */
const tours = [...(/const TOUR_HOSTS = \{([\s\S]*?)\};/.exec(read('src/app9.js')) || stop('לא נמצאה רשימת TOUR_HOSTS ב-src/app9.js'))[1].matchAll(/'([a-z0-9.-]+\.[a-z]+)':/g)].flatMap(([, h]) => h.split('.').length > 2 ? [`https://${h}`] : [`https://${h}`, `https://*.${h}`]);
const npm = p => 'https://cdn.jsdelivr.net/npm/' + p;
const csp = {
  'default-src': ["'self'"],
  'script-src': ["'self'", ...hashes, "'wasm-unsafe-eval'", ...['@supabase/', 'tslib@2.8.1/', 'iceberg-js@0.8.1/', 'three@0.159.0/', 'three@0.180.0/', '@sparkjsdev/', 'maplibre-gl@5.24.1/', '@maplibre/', '@mapbox/'].map(npm), 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/'],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com'],
  'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'],
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  'media-src': ["'self'", 'data:', 'blob:', 'https:'],   // סרטון של מודעת פרסום יכול להיות בכל כתובת https (app16)
  'connect-src': ["'self'", 'data:', 'blob:', `https://${host}`, `wss://${host}`, 'https://cdn.jsdelivr.net', 'https://tiles.openfreemap.org', 'https://nominatim.openstreetmap.org',
    'https://overpass-api.de', 'https://overpass.private.coffee', 'https://maps.mail.ru', 'https://data.gov.il', 'https://api.frankfurter.dev'],
  'worker-src': ["'self'", 'blob:'], 'frame-src': tours, 'object-src': ["'none'"], 'base-uri': ["'self'"], 'form-action': ["'self'"], 'frame-ancestors': ["'none'"]
};
const HEADERS = {
  'Content-Security-Policy': Object.entries(csp).map(([k, v]) => `${k} ${v.join(' ')}`).join('; '),
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // microphone: החיפוש הקולי (app6)
  'Permissions-Policy': 'camera=(), microphone=(self), payment=(), usb=()'
};
const lines = h => Object.entries(h).map(([k, v]) => `  ${k}: ${v}`);
const text = ["# generated by hosting/pack.mjs", '/*', ...lines(HEADERS),
  '# sw.js מביא קבצים בשביל כל האתר (גופנים, תמונות), ולכן ההגבלה שלו אחרת', '/sw.js', '  ! Content-Security-Policy', ...lines({ 'Content-Security-Policy': "default-src 'none'; script-src 'self'; connect-src 'self' https:" }),
  '# כתובת הבדיקה לא נכנסת לגוגל', 'https://:version.:subdomain.workers.dev/*', '  X-Robots-Tag: noindex', ''].join('\n');
const long = text.split('\n').find(l => l.length > 2000); if (long) stop(`שורה ארוכה מדי ב-_headers (${long.length} תווים, מותר 2000)`);
writeFileSync(join(SITE, '_headers'), text);
writeFileSync(join(OUT, 'config.mjs'), `// נוצר על ידי hosting/pack.mjs\nexport const SB = ${JSON.stringify(SB)};\nexport const HEADERS = ${JSON.stringify(HEADERS, null, 1)};\n`);

const size = all.reduce((s, f) => s + statSync(f).size, 0), big = all.find(f => statSync(f).size > 25 * 1048576);
if (big) stop(`קובץ גדול מ-25MB: ${relative(SITE, big)}`);
if (all.length > 19000) stop(`יותר מדי קבצים: ${all.length}`);
console.log(`✔ ${all.length} קבצים, ${(size / 1048576).toFixed(1)}MB · ${hashes.size} קטעי קוד מוטמעים מוכרים · מדיניות אבטחה ${HEADERS['Content-Security-Policy'].length} תווים`);
