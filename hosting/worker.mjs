/* הקוד היחיד שרץ באחסון (Cloudflare Worker). הוא מטפל רק בכתובות שמתחילות ב-/_ad/, ולשם מגיעות רק אפליקציות שמכינות
   תצוגה מקדימה לקישור (כלל "Ad link previews" באזור, hosting/README.md). כל מי שגולש בדפדפן מקבל קבצים רגילים,
   ולכן תקלה כאן או מכסה שנגמרה לא משפיעות על האתר עצמו. */
import { HEADERS, SB } from '../.cf/config.mjs';
import { adRef, loadCard, withCard } from './preview.mjs';

const PREFIX = '/_ad';

function secure(res, url, extra = {}) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries({ ...HEADERS, ...extra })) h.set(k, v);
  if (url.hostname.endsWith('.workers.dev')) h.set('X-Robots-Tag', 'noindex');   // כתובת התצוגה המקדימה של האתר
  return h;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith(PREFIX + '/')) url.pathname = url.pathname.slice(PREFIX.length);
    const ref = request.method === 'GET' && !request.headers.has('sec-fetch-mode') ? adRef(url) : null;   // דפדפן של אדם שולח sec-fetch-mode, ומקבל את הדף כמו שהוא
    if (!ref) { const res = await env.ASSETS.fetch(new Request(url, request)); return new Response(res.body, { status: res.status, statusText: res.statusText, headers: secure(res, url) }); }
    const [res, card] = await Promise.all([
      env.ASSETS.fetch(new Request(url, { redirect: 'manual' })),
      loadCard(ref, SB).catch(e => { console.warn('preview', ref.kind, String(e && e.message || e)); return null; })
    ]);
    if (!card || res.status !== 200 || !/^text\/html/.test(res.headers.get('content-type') || '')) return new Response(res.body, { status: res.status, statusText: res.statusText, headers: secure(res, url) });
    const h = secure(res, url, { 'Cache-Control': 'no-cache' }); h.delete('etag'); h.delete('content-length');
    return new Response(withCard(await res.text(), card, `${url.origin}${url.pathname}?${ref.q}`), { status: 200, headers: h });
  }
};
