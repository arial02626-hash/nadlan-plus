/* האתר כמו שהוא יוגש באחסון החדש, על המחשב הזה: אותן כתובות, כותרות אבטחה, דף 404 ותצוגה מקדימה לקישורים.
   הרצה: node hosting/serve.mjs [פורט] [קובץ]   (קודם: python src/build.py && node hosting/pack.mjs)
   אם נתנו קובץ — נרשם בו כל דבר שמדיניות האבטחה חסמה.
   ההתנהגות לפי developers.cloudflare.com/workers/static-assets (HTML handling, Headers, Worker script). */
import { createHash } from 'node:crypto';
import { appendFileSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, relative, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SITE = join(ROOT, '.cf/site');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', md: 'text/markdown; charset=utf-8', txt: 'text/plain; charset=utf-8', xml: 'application/xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' };
const glob = p => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/:([A-Za-z]\w*)/g, '[^/.]+') + '$');

/* הכלל שמוגדר באזור (hosting/README.md): רק מי שמכין תצוגה מקדימה עובר ל-/_ad */
const AD_LINK = /(?:^|[?&])(?:listing|l|car|prj|agency|agent|dealer)=/;
export function zoneRule(req) {
  const u = new URL(req.url);
  if (req.headers.has('sec-fetch-mode') || u.pathname.startsWith('/_ad/') || !(AD_LINK.test(u.search) || (u.pathname === '/p/' && u.search))) return req;
  u.pathname = '/_ad' + u.pathname; return new Request(u, req);
}

export async function makeSite({ report = false } = {}) {
  const conf = JSON.parse(readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '')), first = conf.assets.run_worker_first.map(glob);
  const worker = (await import(pathToFileURL(join(ROOT, conf.main)))).default;
  const walk = d => readdirSync(d).flatMap(n => { const f = join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });   // לא withFileTypes: בתיקייה של OneDrive קובץ מסונכרן נראה שם כמו קישור
  const files = new Map(walk(SITE).map(f => ['/' + relative(SITE, f).split(sep).join('/'), f])); files.delete('/_headers');
  const rules = []; let cur;
  for (const l of readFileSync(join(SITE, '_headers'), 'utf8').split('\n')) {
    if (!l.trim() || l.startsWith('#')) continue;
    if (!/^\s/.test(l)) rules.push(cur = { re: glob(l.trim()), abs: l.startsWith('https://'), del: [], set: [], p: l.trim() });
    else if (l.trim().startsWith('! ')) cur.del.push(l.trim().slice(2)); else { const i = l.indexOf(':'); cur.set.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); }
  }
  rules.sort((a, b) => a.p < b.p ? -1 : 1);
  const withHeaders = (h, u) => { for (const r of rules) if (r.re.test(r.abs ? `https://${u.hostname}${u.pathname}` : u.pathname)) { r.del.forEach(k => h.delete(k)); r.set.forEach(([k, v]) => h.append(k, v)); } return h; };
  const has = p => files.has(p);
  function find(p) {   // auto-trailing-slash
    const to = x => ({ redirect: x || '/' });
    for (const end of ['/index', '/index.html']) if (p.endsWith(end)) { const b = p.slice(0, -end.length); if (has(b + '/index.html')) return to(b + '/'); if (has(b + '.html')) return to(b); }
    if (p.endsWith('/')) return has(p + 'index.html') ? { asset: p + 'index.html' } : has(p.slice(0, -1) + '.html') ? to(p.slice(0, -1)) : null;
    if (p.endsWith('.html')) { const b = p.slice(0, -5); if (has(p)) return to(b); if (has(b + '/index.html')) return to(b + '/'); }
    return has(p) ? { asset: p } : has(p + '.html') ? { asset: p + '.html' } : has(p + '/index.html') ? to(p + '/') : null;
  }
  const ASSETS = {
    async fetch(input) {
      const req = input instanceof Request ? input : new Request(input), u = new URL(req.url); let path; try { path = decodeURIComponent(u.pathname); } catch (e) { path = u.pathname; }
      const hit = find(path); if (hit && !/^(GET|HEAD)$/.test(req.method)) return new Response(null, { status: 405 });
      if (hit && hit.redirect) return new Response(null, { status: 307, headers: withHeaders(new Headers({ Location: hit.redirect.split('/').map(encodeURIComponent).join('/') + u.search }), u) });
      const name = hit ? hit.asset : '/404.html', body = readFileSync(files.get(name)), tag = `"${createHash('md5').update(body).digest('hex')}"`;
      const h = withHeaders(new Headers({ 'Content-Type': TYPES[extname(name).slice(1)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=0, must-revalidate', ETag: tag }), u);
      if (hit && req.headers.get('if-none-match') === tag) return new Response(null, { status: 304, headers: h });
      return new Response(req.method === 'HEAD' ? null : body, { status: hit ? 200 : 404, headers: h });
    }
  };
  return async function handle(req0) {
    const req = zoneRule(req0), u = new URL(req.url); let path; try { path = decodeURIComponent(u.pathname); } catch (e) { path = u.pathname; }
    const run = first.some(r => r.test(u.pathname)) || (!find(path) && req.headers.get('sec-fetch-mode') !== 'navigate');
    const res = await (run ? worker.fetch(req, { ASSETS }) : ASSETS.fetch(req));
    if (report && res.headers.has('content-security-policy')) { const h = new Headers(res.headers); h.set('content-security-policy', h.get('content-security-policy') + '; report-uri /__csp'); return new Response(res.body, { status: res.status, headers: h }); }
    return res;
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = +process.argv[2] || 8765, log = process.argv[3], handle = await makeSite({ report: !!log }), seen = new Set();
  createServer(async (q, s) => {
    try {
      if (log && q.url === '/__csp') {
        let b = ''; for await (const c of q) b += c; const r = JSON.parse(b)['csp-report'], line = [r['effective-directive'] || r['violated-directive'], String(r['blocked-uri']).slice(0, 160), String(r['source-file'] || '').slice(0, 90), r['line-number'] || '', String(r['script-sample'] || '').slice(0, 60), 'in ' + r['document-uri'].slice(0, 80)].join(' | ');
        const k = line.split(' | in ')[0]; if (!seen.has(k)) { seen.add(k); appendFileSync(log, line + '\n'); } s.writeHead(204).end(); return;
      }
      const h = new Headers(); for (const [k, v] of Object.entries(q.headers)) h.set(k, String(v));
      const r = await handle(new Request(`http://${q.headers.host || 'localhost'}${q.url}`, { method: q.method, headers: h, ...(/^(GET|HEAD)$/.test(q.method) ? {} : { body: Readable.toWeb(q), duplex: 'half' }) }));
      s.writeHead(r.status, Object.fromEntries(r.headers)); if (r.body) Readable.fromWeb(r.body).pipe(s); else s.end();
    } catch (e) { console.error(q.url, e); s.writeHead(500).end(); }
  }).listen(port, () => console.log(`http://localhost:${port}/`));
}
