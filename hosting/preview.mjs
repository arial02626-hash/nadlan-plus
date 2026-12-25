/* תצוגה מקדימה לקישור ששותף (וואטסאפ, פייסבוק, טלגרם, הודעות): כותרת, מחיר ותמונה של המודעה עצמה, במקום הכרטיס הכללי של האתר.
   קוד טהור, בלי תלות באחסון. בדיקות: node hosting/test.mjs */

const KEYS = { listing: 'home', l: 'home', car: 'car', prj: 'project', agency: 'biz', agent: 'biz', dealer: 'biz' };
const ID = { home: /^u([1-9]\d{0,14})$/, car: /^uc([1-9]\d{0,14})$/, project: /^p([1-9]\d{0,14})$/, biz: /^([a-z0-9][a-z0-9-]{2,39})$/i };   // מודעות לדוגמה (מספר בלי אות) לא נמצאות בשרת
const VIEW = {
  home: ['public_listings', 'mode,sub,kind,city,hood,street,price,rooms,sqm,floor,tags,photos'],
  car: ['public_car_listings', 'make,model,year,hand,km,price,city,fuel,gear,photos'],
  project: ['public_projects', 'name,city,hood,country,delivery,description,company,photos']
};
const ROLE = { broker: 'משרד תיווך', developer: 'יזם / קבלן', dealer: 'סוכנות רכב', admin: 'NexIL' };

/** מה מבקשים בכתובת: { kind, id, q } או null. בדף הנחיתה ‎/p/?123‎ או ‎/p/?c123‎, בשאר האתר ‎?listing=u123‎ וכו' */
export function adRef(url) {
  if (/^\/p\/(index\.html)?$/.test(url.pathname)) {
    for (const part of url.search.slice(1).split('&')) { const m = /^(c?)([1-9]\d{0,14})=?$/.exec(part); if (m) return { kind: m[1] ? 'car' : 'home', id: m[2], q: m[1] + m[2] }; }
    return null;
  }
  for (const [key, kind] of Object.entries(KEYS)) {
    const v = url.searchParams.get(key); if (!v) continue;
    const m = ID[kind].exec(v); return m ? { kind, id: m[1], q: `${key}=${m[0]}` } : null;
  }
  return null;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* טקסט של מפרסם: בלי תווי בקרה, תגיות וסימני כיוון שמערבבים את השורה, ועד אורך סביר */
function clean(s, max = 60) {
  const t = [...String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff<>]/g, ' ').replace(/\s+/g, ' ').trim()];
  return t.length > max ? t.slice(0, max - 1).join('').trim() + '…' : t.join('');
}
const num = n => Math.round(Number(n) || 0).toLocaleString('en-US');
const dots = a => a.filter(Boolean).join(' · ');

const PHOTO = /^[0-9a-f-]{36}\/[A-Za-z0-9_-]{1,80}\.(webp|jpg|jpeg|png)$/;
/** תמונה ראשונה של מודעה: העותק הקטן ב-JPEG (app17, uploadPhotos). רק מהאחסון שלנו */
export function photoUrl(u, sb) {
  const base = `${sb.url}/storage/v1/object/public/listing-photos/`, s = String(u || '');
  if (!s.startsWith(base) || !PHOTO.test(s.slice(base.length))) return '';
  return s.replace(/_h\.(webp|jpg)$/, '_h-800.jpg');
}

const CARD = {
  home(r, sb) {
    const biz = r.mode === 'business', nonRes = biz || r.mode === 'commercial', rent = r.mode === 'rent' || (r.mode === 'commercial' && r.sub === 'rent');
    const kind = clean(r.kind) || (nonRes ? (biz ? '' : 'נכס מסחרי') : 'דירה'), city = clean(r.city), hood = clean(r.hood), rooms = !nonRes && Number(r.rooms);
    return {
      title: `${biz ? 'עסק למכירה' : rent ? 'להשכרה' : 'למכירה'}: ${dots([kind, rooms && (rooms === 1 ? 'חדר אחד' : `${rooms} חדרים`), city, `${num(r.price)} ₪${rent ? ' לחודש' : ''}`])}`,
      desc: dots([clean(r.street), hood !== city && hood, r.sqm && `${num(r.sqm)} מ״ר`, r.floor != null && !biz && (Number(r.floor) ? `קומה ${Number(r.floor)}` : 'קומת קרקע'), ...(Array.isArray(r.tags) ? r.tags : []).slice(0, 4).map(t => clean(t, 24))]),
      image: photoUrl((r.photos || [])[0], sb)
    };
  },
  car(r, sb) {
    return {
      title: `למכירה: ${dots([`${clean(r.make)} ${clean(r.model)} ${Number(r.year) || ''}`.trim(), `${num(r.price)} ₪`])}`,
      desc: dots([r.hand != null && (Number(r.hand) ? `יד ${Number(r.hand)}` : 'חדש'), r.km != null && `${num(r.km)} ק״מ`, clean(r.fuel), clean(r.gear), clean(r.city)]),
      image: photoUrl((r.photos || [])[0], sb)
    };
  },
  project(r, sb) {
    return {
      title: `פרויקט חדש: ${dots([clean(r.name, 80), clean(r.city)])}`,
      desc: dots([clean(r.company), clean(r.hood), r.delivery && `אכלוס משוער: ${clean(r.delivery, 40)}`, clean(r.description, 90)]),
      image: photoUrl((r.photos || [])[0], sb)
    };
  },
  biz(r, sb) {
    const areas = (Array.isArray(r.areas) ? r.areas : []).slice(0, 5).map(a => clean(a, 30)), n = (r.homes || []).length + (r.cars || []).length;
    return {
      title: dots([clean(r.name, 80), r.role !== 'admin' && ROLE[r.role]]),
      desc: dots([areas.length && `פעילים ב: ${areas.join(', ')}`, n && (n === 1 ? 'מודעה אחת' : `${n} מודעות`), clean(r.about, 110)]),
      image: PHOTO.test(r.image || '') ? `${sb.url}/storage/v1/object/public/profile-images/${r.image}` : ''
    };
  }
};

/** קורא מהשרת רק מה שכל גולש רואה (מודעה מאושרת), עם המפתח הציבורי. null = אין מודעה כזו */
export async function loadCard(ref, sb, fetcher = fetch) {
  const get = async path => {
    const r = await fetcher(`${sb.url}/rest/v1/${path}`, { headers: { apikey: sb.key, accept: 'application/json' }, signal: AbortSignal.timeout(3000) });
    if (!r.ok) throw new Error('http ' + r.status); return r.json();
  };
  const row = ref.kind === 'biz' ? await get('rpc/agency_page?p_slug=' + encodeURIComponent(ref.id.toLowerCase()))
    : (await get(`${VIEW[ref.kind][0]}?id=eq.${ref.id}&select=${VIEW[ref.kind][1]}&limit=1`))[0];
  if (!row || (ref.kind === 'biz' && !row.name)) return null;
  const card = CARD[ref.kind](row, sb);
  // העותק הקטן (‎_h-800.jpg) עולה בנפרד מהתמונה, ואולי לא עלה. תמונה שלא קיימת גרועה מהתמונה הכללית של האתר
  if (card.image && !(await fetcher(card.image, { method: 'HEAD', signal: AbortSignal.timeout(1500) }).then(r => r.ok, () => false))) card.image = '';
  return { ...card, desc: card.desc || 'NexIL — הבית הבא שלך מתחיל כאן.' };
}

/** מחליף בראש הדף את הכותרת, התיאור, הכתובת והתמונה. שאר הדף לא משתנה */
export function withCard(html, card, pageUrl) {
  const set = (re, v) => { html = html.replace(re, (_, a, b) => a + esc(v) + b); };
  set(/(<title>)[^<]*(<\/title>)/, `${card.title} | NexIL`);
  set(/(<meta name="description" content=")[^"]*(">)/, card.desc);
  set(/(<meta property="og:title" content=")[^"]*(">)/, card.title);
  set(/(<meta property="og:description" content=")[^"]*(">)/, card.desc);
  html = html.replace(/<meta property="og:url" content="[^"]*">/, '');
  html = html.replace(/<meta property="og:title"/, () => `<meta property="og:url" content="${esc(pageUrl)}"><meta property="og:title"`);
  if (card.image) { set(/(<meta property="og:image" content=")[^"]*(">)/, card.image); html = html.replace(/<meta property="og:image:(?:width|height)" content="[^"]*">/g, ''); }
  return html;
}
