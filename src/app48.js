/* ============================================================
   חבילה 5: ערים ויצרנים מלאים עם השלמה אוטומטית, סינונים ב-Reels, מספור עמודים
   ============================================================ */

/* ---------- כתיב: "קרית" = "קריית", בלי גרש/מקף/רווחים ---------- */
function normHe(s) {
  return String(s || '').toLowerCase().replace(/[׳'"״`.\-–()]/g, ' ').replace(/יי/g, 'י').replace(/וו/g, 'ו').replace(/\s+/g, ' ').trim();
}

/* ---------- רשימות (נטענות פעם אחת, רק כשצריך) ---------- */
const LISTS = { cities: null, makers: null, p: {} };
function loadList(kind) {
  if (LISTS[kind]) return Promise.resolve(LISTS[kind]);
  if (LISTS.p[kind]) return LISTS.p[kind];
  const url = kind === 'cities' ? 'data/cities.json' : 'data/car_makers.json';
  return (LISTS.p[kind] = fetch(url).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
    if (kind === 'cities') {
      const big = new Set([...d.cities.filter(c => c.c).map(c => c.n), ...Object.keys(CITY_CENTER)]);   // עיר / מועצה מקומית קודם
      const names = new Set([...d.cities.map(c => c.n), ...Object.keys(CITY_CENTER)]);
      LISTS.cities = [...names].map(n => ({ v: n, k: normHe(n), a: '', big: big.has(n) }));
    } else {
      LISTS.makers = d.makers.map(m => ({ v: m.he, sub: m.en && m.en !== m.he ? m.en : '', k: normHe(m.he + ' ' + m.en) }));
    }
    return LISTS[kind];
  }).catch(() => {   // בלי רשת — מה שיש באתר
    LISTS.p[kind] = null;
    return kind === 'cities' ? Object.keys(CITY_CENTER).map(n => ({ v: n, k: normHe(n) })) : CAR_MAKES.map(n => ({ v: n, k: normHe(n) }));
  }));
}
function itemAlt(it) {   // באנגלית/ערבית מוצאים גם לפי השם המתורגם — מחושב כשצריך, כי המילון יכול להגיע אחרי הרשימה
  if (it.a || LANG === 'he') return it.a || '';
  const t = I18N.get(it.v); return t ? (it.a = normHe(t)) : '';
}
function cityKnownName(v) {
  const k = normHe(v); if (!k) return null;
  const hit = (LISTS.cities || Object.keys(CITY_CENTER).map(n => ({ v: n, k: normHe(n) }))).find(c => c.k === k || itemAlt(c) === k);
  return hit ? hit.v : null;
}

/* התאמה: שם שמתחיל במה שהוקלד, אחר כך מילה שמתחילה בזה, אחר כך מכיל */
function acMatch(list, q, max = 8) {
  const k = normHe(q); if (!k) return [];
  const out = [];
  for (const it of list) {
    const rk = s => !s ? -1 : s.startsWith(k) ? 0 : (' ' + s).includes(' ' + k) ? 1 : s.includes(k) ? 2 : -1;
    const r0 = rk(it.k), r1 = rk(itemAlt(it)), r = r0 < 0 ? r1 : r1 < 0 ? r0 : Math.min(r0, r1);
    if (r >= 0) out.push([r, it]);
  }
  return out.sort((a, b) => a[0] - b[0] || (b[1].big ? 1 : 0) - (a[1].big ? 1 : 0) || a[1].v.length - b[1].v.length || a[1].v.localeCompare(b[1].v, 'he')).slice(0, max).map(x => x[1]);
}

/* ---------- רכיב השלמה אוטומטית (נגיש, עובד גם בטלפון) ----------
   data-ac="city" | "maker" | "comm" | "city-tail" (בשורת חיפוש: משלים את המילים האחרונות) */
let acSeq = 0;
const AC_COMM = ['קהילה דתית-לאומית', 'קהילה חרדית', 'חברה ערבית', 'קהילה חילונית', 'קהילה מעורבת', 'קהילה מסורתית', 'יישוב קהילתי', 'קיבוץ', 'מושב'];
function acSource(inp) {
  const t = inp.dataset.ac;
  if (t === 'maker') return loadList('makers');
  if (t === 'comm') {
    const form = inp.form, city = form && form.citySel ? form.citySel.value : '';
    const hoods = [];
    if (typeof COMMUNITY !== 'undefined') Object.values(COMMUNITY).forEach(c => (c.hoods[city] || []).forEach(h => hoods.push(h)));
    return Promise.resolve([...hoods, ...AC_COMM].map(v => ({ v, k: normHe(v) })));
  }
  return loadList('cities');
}
function acAttach(inp) {
  if (inp._ac) return; inp._ac = true;
  const id = 'ac' + (++acSeq), ul = document.createElement('ul');
  ul.id = id; ul.className = 'ac-list'; ul.setAttribute('role', 'listbox'); ul.hidden = true;
  const host = inp.parentElement; host.classList.add('ac-host'); host.appendChild(ul);
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
  inp.setAttribute('aria-controls', id); inp.setAttribute('autocomplete', 'off'); inp.removeAttribute('list');
  const tail = inp.dataset.ac === 'city-tail';
  let items = [], cur = -1, tailFrom = 0;
  const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); cur = -1; };
  const mark = n => { cur = n; [...ul.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === n))); if (n >= 0) { inp.setAttribute('aria-activedescendant', id + '-' + n); ul.children[n].scrollIntoView({ block: 'nearest' }); } };
  const pick = n => {
    const it = items[n]; if (!it) return;
    inp.value = tail ? (inp.value.slice(0, tailFrom) + it.v).replace(/\s+/g, ' ') : it.v;
    close(); inp.setCustomValidity(''); inp._acSkip = true;
    inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const show = async () => {
    if (inp._acSkip) { inp._acSkip = false; return; }
    const list = await acSource(inp), val = inp.value;
    let q = val; tailFrom = 0;
    if (tail) {   // מנסים את 1–3 המילים האחרונות (בלי אותיות שימוש ב/ל/מ)
      const words = val.split(/\s+/); items = [];
      for (let n = Math.min(3, words.length); n >= 1 && !items.length; n--) {
        let part = words.slice(-n).join(' '); const pre = /^[בלמ](?=[^\s]{2})/.test(part) ? 1 : 0;
        if (normHe(part).length < 2) continue;
        let m = acMatch(list, part, 6);
        if (!m.length && pre) { m = acMatch(list, part.slice(1), 6); part = part.slice(1); }
        if (m.length) { items = m; tailFrom = val.length - part.length; }
      }
    } else items = normHe(q).length >= (inp.dataset.ac === 'comm' ? 0 : 1) ? acMatch(list, q) : [];
    if (inp.dataset.ac === 'comm' && !normHe(q)) items = list.slice(0, 8);
    if (!items.length || (items.length === 1 && items[0].v === val.slice(tailFrom))) { close(); return; }
    ul.innerHTML = items.map((it, i) => `<li id="${id}-${i}" role="option" aria-selected="false" data-i="${i}">${escH(it.v)}${it.sub && it.sub !== (LANG === 'he' ? '' : I18N.get(it.v)) ? `<small dir="ltr">${escH(it.sub)}</small>` : ''}</li>`).join('');
    ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); cur = -1;
  };
  inp.addEventListener('input', show);
  inp.addEventListener('focus', () => { if (inp.dataset.ac === 'comm') show(); });
  inp.addEventListener('keydown', e => {
    if (ul.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(items.length - 1, cur + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, cur - 1)); }
    else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); e.stopPropagation(); pick(cur); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  ul.addEventListener('mousedown', e => e.preventDefault());   // שלא יאבד פוקוס לפני הבחירה
  ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) pick(+li.dataset.i); });
  inp.addEventListener('blur', () => setTimeout(close, 120));
  // עיר בטופס: רק יישוב מהרשימה
  if (inp.dataset.ac === 'city' && inp.dataset.strict != null) {
    const check = () => { const n = cityKnownName(inp.value); if (n && n !== inp.value) inp.value = n; inp.setCustomValidity(!inp.value.trim() || n ? '' : 'בחרו יישוב מהרשימה'); };
    inp.addEventListener('change', check); loadList('cities').then(check);
  }
}
document.addEventListener('focusin', e => { const t = e.target; if (t && t.matches && t.matches('input[data-ac]')) acAttach(t); });
{ const q2 = $('#q2'); if (q2) q2.dataset.ac = 'city-tail'; }   // #q כבר עם הצעות משלו (app1) — שם נוספו כל היישובים

/* ---------- מספור עמודים: 20 לעמוד, העמוד נשמר בכתובת (?p=3) ---------- */
const PG = { size: (location.hostname === 'localhost' && +new URLSearchParams(location.search).get('pgsize')) || 20, page: Math.max(1, parseInt(new URLSearchParams(location.search).get('p'), 10) || 1) };
Object.defineProperty(S, 'limit', {   // כל מקום שאיפס "ראה עוד" (S.limit = 6) מחזיר עכשיו לעמוד 1
  configurable: true,
  get() { return PG.page * PG.size; },
  set() { const ev = window.event; if (!ev || !ev.isTrusted) return;   // רק פעולה של הגולש (בטעינה שומרים את העמוד מהכתובת)
    if (PG.page !== 1) { PG.page = 1; pgUrl(false); } }
});
function pgUrl(push) {
  const q = new URLSearchParams(location.search);
  if (PG.page > 1) q.set('p', PG.page); else q.delete('p');
  const s = q.toString(), url = location.pathname + (s ? '?' + s : '') + location.hash;
  if (push) history.pushState({ pg: PG.page }, '', url); else history.replaceState(history.state, '', url);
}
function pagerHTML(total, p) {
  const pages = Math.ceil(total / PG.size); if (pages <= 1) return '';
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - p) <= 2) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  const b = (n, label, cls = '', dis = false) => `<button type="button" class="pg-b${cls}" data-pg="${n}"${dis ? ' disabled' : ''}${n === p && !cls ? ' aria-current="page"' : ''} aria-label="${label}">${cls ? `<i class="ti ${cls === ' pg-prev' ? 'ti-chevron-right' : 'ti-chevron-left'}" aria-hidden="true"></i><span>${cls === ' pg-prev' ? 'הקודם' : 'הבא'}</span>` : n}</button>`;
  return `<nav class="pager" aria-label="עמודי תוצאות">${b(p - 1, 'העמוד הקודם', ' pg-prev', p <= 1)}${nums.map(n => n === '…' ? '<span class="pg-gap" aria-hidden="true">…</span>' : b(n, 'עמוד ' + n)).join('')}${b(p + 1, 'העמוד הבא', ' pg-next', p >= pages)}</nav>`;
}
{
  const _rg = renderGrid;
  renderGrid = function () {
    // העמוד הנוכחי בלבד (renderGrid המקורי מציג עד S.limit)
    _rg();
    const g = $('#grid'); if (!g) return;
    let list = filtered(); if (S.favOnly) list = list.filter(l => S.fav.has(l.id)); if (typeof invModeOk === 'function') list = list.filter(invModeOk);
    const pages = Math.max(1, Math.ceil(list.length / PG.size)), p = Math.min(PG.page, pages);   // לא משנים את הכתובת: הנתונים אולי עוד נטענים
    const cards = $$(':scope > article', g), from = (p - 1) * PG.size;
    cards.forEach((c, i) => { if (i < from || i >= from + PG.size) c.remove(); });
    const rc = $('#resCount'); if (rc && list.length > PG.size) rc.innerHTML = rc.innerHTML.replace(/ ?<span>\(מוצגים[^<]*<\/span>/, '') + ` <span>(עמוד ${p} מתוך ${pages})</span>`;
    const mb = $('#moreBtn'); if (mb) mb.hidden = true;
    let pg = $('#pager'); if (!pg) { pg = document.createElement('div'); pg.id = 'pager'; (mb ? mb.parentElement : g).after(pg); }
    pg.innerHTML = pagerHTML(list.length, p);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('#pager [data-pg]'); if (!b || b.disabled) return;
    PG.page = +b.dataset.pg; pgUrl(true); renderGrid();
    const top = $('#resCount') || $('#grid'); if (top) top.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  addEventListener('popstate', () => {
    const n = Math.max(1, parseInt(new URLSearchParams(location.search).get('p'), 10) || 1);
    if (n !== PG.page) { PG.page = n; renderGrid(); }
  });
}

/* ---------- Reels: סוג נכס ברשימת הנדל"ן, סוג הנעה ברכב ---------- */
RL.f.home.kind = ''; RL.f.car.fuel = '';
const REEL_KINDS = { home: ['דירה', 'דירת גן', 'גג / פנטהאוז', 'בית פרטי / קוטג׳', 'דו משפחתי', 'מגרש'], com: ['__com', 'משרד'] };
function reelKindOk(l, k) {
  if (!k) return true;
  if (k === '__com') return nonRes(l.mode);
  return kindOf(l) === k;
}
