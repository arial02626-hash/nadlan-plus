/* בדיקות האחסון, בלי רשת: node hosting/test.mjs */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import './pack.mjs';
const { makeSite } = await import('./serve.mjs'), { SB } = await import('../.cf/config.mjs');
const site = await makeSite(); let ok = 0; const bad = [];
const t = (name, cond, info = '') => { if (cond) ok++; else bad.push(`✖ ${name} ${info}`); };

/* שרת מדומה: רק הבקשות של התצוגה המקדימה */
const O = '11111111-1111-4111-8111-111111111111', PH = `${SB.url}/storage/v1/object/public/listing-photos/${O}/`; let mode = 'ok', asked = [];
const HOME = { mode: 'buy', sub: null, kind: 'דירה', city: 'חולון', hood: 'קרית שרת', street: 'סוקולוב 12', price: 2450000, rooms: 4, sqm: 100, floor: 3, tags: ['מעלית', 'חניה', 'ממ״ד', 'מרפסת', 'מחסן'], photos: [PH + 'abc1_h.webp'] };
const DB = {
  public_listings: { 7: HOME, 8: { ...HOME, mode: 'rent', price: 6500, rooms: 1, floor: 0, hood: 'חולון', photos: [] },
    9: { ...HOME, street: '"><script>alert(1)</script> $& $1 \' &amp;', city: '\u202eחולון', kind: 'דירה</title><img src=x onerror=alert(1)>', photos: ['https://evil.example/a.jpg'] },
    10: { ...HOME, mode: 'commercial', sub: 'rent', kind: 'משרד', rooms: null, photos: [PH + '../x_h.webp'] }, 11: { ...HOME, mode: 'business', kind: 'בית קפה', photos: [PH + 'old.jpg'] } },
  public_car_listings: { 5: { make: 'מאזדה', model: '3', year: 2021, hand: 2, km: 45000, price: 89000, city: 'חיפה', fuel: 'בנזין', gear: 'אוטומטית', photos: [PH + 'car1_h.jpg'] } },
  public_projects: { 3: { name: 'מגדלי הנמל', city: 'חיפה', hood: 'עיר תחתית', delivery: 'סוף 2027', company: 'יזם', description: 'א'.repeat(300), photos: [] } }
};
let noFile = false;
globalThis.fetch = async (url, o) => {
  const u = new URL(url); asked.push(u.pathname + u.search); if (!String(url).startsWith(SB.url)) throw new Error('outside call ' + url);
  if (o.method === 'HEAD') return new Response(null, { status: noFile ? 400 : 200 });
  if (o.headers.apikey !== SB.key) return new Response('{}', { status: 401 });
  if (mode === 'down') throw new Error('net'); if (mode === '500') return new Response('{}', { status: 500 });
  if (mode === 'slow') return new Promise((_, no) => { const k = setTimeout(() => {}, 9000); o.signal.addEventListener('abort', () => { clearTimeout(k); no(o.signal.reason); }); });
  if (u.pathname.endsWith('/rpc/agency_page')) return Response.json(u.searchParams.get('p_slug') === 'cohen' ? { slug: 'cohen', name: 'כהן "נכסים"', role: 'broker', about: 'ליווי אישי', image: `${O}/img-1.webp`, areas: ['חולון', 'בת ים'], homes: [1, 2], cars: [] } : null);
  const row = (DB[u.pathname.split('/').pop()] || {})[u.searchParams.get('id').slice(3)]; return Response.json(row ? [row] : []);
};
const H = 'https://nex-il.co.il', get = (p, h = {}, o = {}) => site(new Request(H + p, { headers: h, ...o })), HUMAN = { 'sec-fetch-mode': 'navigate' };
const tag = (h, re) => ((h.match(re) || [])[1] || ''), og = (h, k) => tag(h, new RegExp(`<meta property="og:${k}" content="([^"]*)">`));

/* כתובות */
for (const [p, st, loc] of [['/', 200], ['/index.html', 307, '/'], ['/tel-aviv', 200], ['/tel-aviv.html?a=1', 307, '/tel-aviv?a=1'], ['/en', 200], ['/en.html', 307, '/en'], ['/admin', 200], ['/p', 307, '/p/'], ['/p?123', 307, '/p/?123'], ['/p/', 200], ['/p/index.html', 307, '/p/'],
  ['/nope', 404], ['/assets/app.js', 200], ['/sw.js', 200], ['/version.json', 200], ['/docs/legal/' + encodeURIComponent('תקנון_שימוש.md'), 200], ['/data/articles.json', 200], ['/robots.txt', 200],
  ['/src/app1.js', 404], ['/CLAUDE.md', 404], ['/README.md', 404], ['/wrangler.jsonc', 404], ['/hosting/worker.mjs', 404], ['/supabase/README.md', 404], ['/data/engine_log.json', 404], ['/data/sources.json', 404], ['/_headers', 404], ['/config.mjs', 404], ['/.git/config', 404]]) {
  for (const h of [HUMAN, {}]) { const r = await get(p, h); t(`${p} ${st}`, r.status === st && (!loc || r.headers.get('location') === loc), `${r.status} ${r.headers.get('location') || ''}`); }
}
t('404 is our page', /העמוד לא נמצא/.test(await (await get('/nope', HUMAN)).text()));
{ const r = await get('/', HUMAN), e = r.headers.get('etag'); t('304', (await get('/', { ...HUMAN, 'if-none-match': e })).status === 304); }

/* כותרות אבטחה: בכל דף, וכל קוד מוטמע מוכר */
for (const f of [...readdirSync(new URL('../.cf/site/', import.meta.url)).filter(f => f.endsWith('.html')), 'p/index.html']) {
  const p = '/' + f.replace(/index\.html$|\.html$/, ''), r = await get(p, HUMAN), csp = r.headers.get('content-security-policy') || '', html = (await r.text()).replace(/\r\n/g, '\n');
  t(`headers ${p}`, r.headers.get('x-frame-options') === 'DENY' && r.headers.get('x-content-type-options') === 'nosniff' && /max-age=31536000/.test(r.headers.get('strict-transport-security')) && /frame-ancestors 'none'/.test(csp) && !/script-src[^;]*'unsafe-(inline|eval)'/.test(csp) && !r.headers.has('x-robots-tag'));
  for (const [, a, c] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/\bsrc=/.test(a) && !/application\/(ld\+)?json/.test(a)) t(`hash ${p}`, csp.includes(createHash('sha256').update(c).digest('base64')), c.slice(0, 40));
  t(`page data ${p}`, !/window\.NP_PAGE\s*=/.test(html));
}
t('voice search may use the microphone', /microphone=\(self\)/.test((await get('/', HUMAN)).headers.get('permissions-policy')));
{ const c = (await get('/sw.js')).headers.get('content-security-policy'); t('sw policy', c === "default-src 'none'; script-src 'self'; connect-src 'self' https:", c); }
{ const r = await site(new Request('https://nexil.someone.workers.dev/', { headers: HUMAN })); t('test address noindex', r.headers.get('x-robots-tag') === 'noindex'); const w = await site(new Request('https://nexil.someone.workers.dev/_ad/?listing=u7')); t('test address noindex, preview', w.headers.get('x-robots-tag') === 'noindex' && og(await w.text(), 'title').startsWith('למכירה')); }

/* תצוגה מקדימה */
const card = async p => { const r = await get(p); const h = await r.text(); return { r, h, title: og(h, 'title'), desc: og(h, 'description'), img: og(h, 'image'), url: og(h, 'url'), page: tag(h, /<title>([^<]*)<\/title>/) }; };
const plain = await card('/'), GEN = plain.img;
{ const c = await card('/?listing=u7&utm_source=x'); t('home', c.title === 'למכירה: דירה · 4 חדרים · חולון · 2,450,000 ₪' && c.desc === 'סוקולוב 12 · קרית שרת · 100 מ״ר · קומה 3 · מעלית · חניה · ממ״ד · מרפסת' && c.img === PH + 'abc1_h-800.jpg' && c.url === H + '/?listing=u7' && c.page.endsWith('| NexIL'), JSON.stringify([c.title, c.desc, c.img, c.url]));
  t('home: no old sizes, one url tag', !/og:image:width/.test(c.h) && c.h.match(/og:url/g).length === 1 && c.h.match(/og:image"/g).length === 1); t('home: headers', c.r.headers.get('content-security-policy') && !c.r.headers.has('etag') && c.r.headers.get('cache-control') === 'no-cache' && c.r.status === 200);
  t('home: rest of the page unchanged', c.h.slice(c.h.indexOf('<body')) === plain.h.slice(plain.h.indexOf('<body')) && c.h.includes('<link rel="canonical"')); }
{ const c = await card('/tel-aviv?l=u8'); t('rent, city page', c.title === 'להשכרה: דירה · חדר אחד · חולון · 6,500 ₪ לחודש' && c.desc.startsWith('סוקולוב 12 · 100 מ״ר · קומת קרקע') && c.img === GEN && c.url === H + '/tel-aviv?l=u8' && /og:image:width/.test(c.h), JSON.stringify([c.title, c.desc, c.url])); }
{ const c = await card('/?listing=u9'), head = c.h.slice(0, c.h.indexOf('</head>')), base = plain.h.slice(0, plain.h.indexOf('</head>')), n = (s, re) => (s.match(re) || []).length;
  t('injection', n(head, /<script/g) === n(base, /<script/g) && n(head, /<img/g) === 0 && n(head, /<title>/g) === 1 && !/onerror=alert/.test(head.replace(/content="[^"]*"/g, '').replace(/<title>[^<]*/g, '')) && !/\u202e/.test(head) && c.img === GEN, c.title); t('no $ patterns', c.desc.includes('$&amp; $1 &#39;'), c.desc); }
{ const c = await card('/?listing=u10'); t('commercial rent, bad photo path', c.title === 'להשכרה: משרד · חולון · 2,450,000 ₪ לחודש' && c.img === GEN, JSON.stringify([c.title, c.img])); }
{ const c = await card('/?listing=u11'); t('business, old photo', c.title === 'עסק למכירה: בית קפה · חולון · 2,450,000 ₪' && c.img === PH + 'old.jpg', JSON.stringify([c.title, c.img])); }
{ const c = await card('/?car=uc5'); t('car', c.title === 'למכירה: מאזדה 3 2021 · 89,000 ₪' && c.desc === 'יד 2 · 45,000 ק״מ · בנזין · אוטומטית · חיפה' && c.img === PH + 'car1_h-800.jpg', JSON.stringify([c.title, c.desc])); }
{ const c = await card('/?prj=p3'); t('project', c.title === 'פרויקט חדש: מגדלי הנמל · חיפה' && [...c.desc].length < 200 && c.desc.endsWith('…'), JSON.stringify([c.title, c.desc])); }
{ const c = await card('/?agent=Cohen'); t('business page', c.title === 'כהן &quot;נכסים&quot; · משרד תיווך' && c.desc === 'פעילים ב: חולון, בת ים · 2 מודעות · ליווי אישי' && c.img.endsWith(`/profile-images/${O}/img-1.webp`), JSON.stringify([c.title, c.desc, c.img])); }
{ const c = await card('/p/?7&utm_source=whatsapp'); t('landing home', c.title.startsWith('למכירה: דירה') && c.url === H + '/p/?7' && c.h.match(/og:url/g).length === 1, c.url); const d = await card('/p/?c5'); t('landing car', d.title.startsWith('למכירה: מאזדה') && d.url === H + '/p/?c5', d.url); }
noFile = true; { const c = await card('/?listing=u7'); t('photo copy is missing: the general picture stays', c.title.startsWith('למכירה: דירה') && c.img === GEN && /og:image:width/.test(c.h), c.img); } noFile = false;
asked = []; for (const p of ['/?listing=u7', '/?car=uc5', '/p/?7']) { const r = await get(p, HUMAN); t('people get the page as is ' + p, r.status === 200 && r.headers.has('etag') && !/2,450,000/.test(await r.text())); }
{ const r = await get('/_ad/?listing=u7', HUMAN); t('people, direct address', r.status === 200 && og(await r.text(), 'title') === plain.title); } t('no server call for people', !asked.length, asked.join());
for (const p of ['/?listing=999', '/?listing=u0', '/?listing=u7;drop', '/?listing=u7%27', '/?car=u5', '/?prj=demo1', '/?agent=..%2F..', '/?doc=terms', '/p/?abc', '/p/?c']) { const r = await get(p); t('no lookup ' + p, r.status === 200 && og(await r.text(), 'title') === og(p.startsWith('/p/') ? await (await get('/p/', HUMAN)).text() : plain.h, 'title')); } t('no lookup calls', !asked.length, asked.join());
for (const p of ['/?listing=u404', '/?car=uc404', '/?agency=nobody', '/p/?404']) { const r = await get(p); t('missing ad ' + p, r.status === 200 && !/למכירה: /.test(og(await r.text(), 'title'))); }
const warn = console.warn; console.warn = () => {}; for (mode of ['down', '500', 'slow']) { const s = Date.now(), c = await card('/?listing=u7'); t('server ' + mode, c.r.status === 200 && c.title === plain.title && Date.now() - s < 4000, `${Date.now() - s}ms`); } console.warn = warn; mode = 'ok';
t('redirect inside preview', (await get('/tel-aviv.html?listing=u7')).status === 307); t('HEAD', (await get('/?listing=u7', {}, { method: 'HEAD' })).status === 200);

console.log(bad.join('\n') || 'הכול תקין'); console.log(`${ok}/${ok + bad.length}`); process.exit(bad.length ? 1 : 0);
