/* =====================================================================
   דף הבית בשורות אופקיות לפי נושא (חבילה 17, 23.12.2026)
   - בראש הדף במחשב: עמודת "פרימיום" עם 3 מודעות של מנויים.
   - מתחת לחיפוש: פרויקטים חדשים · פרויקטים ב-Reels · פרימיום · עלו לאחרונה · להשכרה · רכב · נדל״ן בחו״ל.
     כל שורה נגללת הצידה ונעצרת על כרטיס שלם (scroll-snap), עם קישור "לכל ה..." וחיצים לעכבר.
   - כרטיס גבוה (.tcard): התמונה על כל הכרטיס. הקישור (.tc-a) אמיתי — אפשר לפתוח בלשונית חדשה — ונמתח על כל הכרטיס; הלב מעליו.
   - "פרויקטים ב-Reels": בטלפון ובאפליקציה פותח את ה-Reels על אותו פרויקט. במחשב אין Reels, ולכן השורה מופיעה שם רק
     כשיש פרויקט עם סרטון אמיתי, ופותחת את עמוד הפרויקט. לא קוראים לתמונות "סרטון".
   - בלי נתוני הדגמה: שורת המתנה אחת עד שהנכסים, הרכבים והפרויקטים הגיעו (או 3 שניות), כדי ששום דבר לא יקפוץ.
     אין שום מודעה? הזמנה לפרסם באותו גובה.
   מודעת פרימיום מסומנת תמיד "פרימיום · מקודם" (תוכן ממומן חייב סימון).
   ===================================================================== */
const MODE_LABEL = { buy: 'למכירה', rent: 'להשכרה', commercial: 'מסחרי', business: 'עסק למכירה' };
const PREM_TAG = '<span class="prem-tag"><i class="ti ti-crown" aria-hidden="true"></i>פרימיום · מקודם</span>';
const ROW_MAX = 12;
function heroFeatHTML() {
  const list = LISTINGS.filter(l => l.premium).sort((a, b) => a.days - b.days).slice(0, 3);
  if (!list.length) return '';
  return `<div class="hf-head"><span><i class="ti ti-crown"></i>מודעות פרימיום</span><small>מקודם</small></div>
    ${list.map(l => `<article class="card hf-card" data-id="${l.id}" tabindex="0" role="button" aria-label="${escH(l.street)}, ${escH(l.city)} — ${money(l)}">
      <div class="hf-art">${art(l, 'h')}</div>
      <div class="hf-body"><b class="num">${money(l)}${l.unit === 'month' ? '<small> לחודש</small>' : ''}</b><span>${escH(l.street)}</span><small>${whereTxt(l)} · ${MODE_LABEL[l.mode]}</small></div></article>`).join('')}
    <a class="hf-all" href="#listings" data-go="listings">לכל הנכסים <i class="ti ti-arrow-left"></i></a>`;
}

/* ---------- כרטיסים ---------- */
const tcA = (kind, id, inner) => `<a class="tc-a" href="?${{ home: 'listing', car: 'car', prj: 'prj' }[kind]}=${encodeURIComponent(id)}" data-tc="${kind}:${escH(id)}">${inner}</a>`;
const tcTags = parts => { const h = parts.filter(Boolean).join(''); return h ? `<div class="tc-tags">${h}</div>` : ''; };
const tcDate = d => { const [lab, hot] = dateLabel(d); return `<span class="tc-chip">${hot ? '<i class="ti ti-bolt" aria-hidden="true"></i>' : ''}${lab}</span>`; };
function tcHome(l, ctx) {
  return `<article class="tcard${l.premium ? ' prem' : ''}"><div class="tc-media" aria-hidden="true">${art(l, ctx)}</div>
    ${tcTags([l.match != null ? `<span class="tc-chip tc-match" title="התאמה לחיפוש שלך"><i class="ti ti-robot" aria-hidden="true"></i><span class="num">${l.match}%</span></span>` : '', l.premium ? PREM_TAG : tcDate(l.days)])}
    ${tcA('home', l.id, `<b class="tc-price"><span class="num">${money(l)}</span>${l.unit === 'month' ? '<small>לחודש</small>' : ''}</b><span class="tc-t"${UC(l.user)}>${escH(l.street)}</span><span class="tc-w">${whereTxt(l)}</span><span class="tc-f">${factsHTML(l)}</span>`)}
    <button type="button" class="fav" aria-label="שמירה למועדפים" aria-pressed="${S.fav.has(l.id)}" data-fav="${escH(l.id)}"><i class="ti ti-heart"></i></button></article>`;
}
function tcCar(c) {
  const ph = c.photos && c.photos.length;
  return `<article class="tcard${c.premium ? ' prem' : ''}${ph ? '' : ' tc-ill'}"><div class="tc-media" aria-hidden="true">${ph ? phImg(c.photos[0], 'card') : carArt(c, false, 'h')}</div>
    ${tcTags([c.premium ? PREM_TAG : tcDate(c.days), ph ? '' : '<span class="tc-chip">איור להמחשה</span>'])}
    ${tcA('car', c.id, `<b class="tc-price"><span class="num">${fmtPrice(c.price)}</span></b><span class="tc-t">${escH(c.make)} ${escH(c.model)}</span><span class="tc-w">${escH(c.city)} · ${escH(c.fuel)}</span><span class="tc-f"><span>${c.year}</span><span>${handTxt(c.hand)}</span><span>${kmF(c.km)}</span></span>`)}</article>`;
}
const prjMin = p => { const a = p.units.filter(u => u.status === 'available' && u.price).map(u => u.price); return a.length ? Math.min(...a) : 0; };
const prjWhere = p => `${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)}${p.country && p.country !== 'IL' ? ', ' + escH((AB.find(c => c.code === p.country) || {}).name || '') : ''}`;
const aptTxt = n => n === 1 ? 'דירה אחת' : `${nf.format(n)} דירות`;
const prjMedia = p => p.photos && p.photos[0] ? phImg(p.photos[0], 'card') : '<i class="ti ti-building-skyscraper"></i>';
function tcPrj(p) {
  const c = prjCounts(p), min = prjMin(p);
  return `<article class="tcard${p.premium ? ' prem' : ''}"><div class="tc-media" aria-hidden="true">${prjMedia(p)}</div>
    ${tcTags([p.premium ? PREM_TAG : '', p.sample ? '<span class="tc-chip">דוגמה</span>' : '', p.video ? '<span class="tc-chip"><i class="ti ti-player-play-filled" aria-hidden="true"></i>סרטון</span>' : ''])}
    ${tcA('prj', p.id, `${p.company ? `<span class="tc-dev">${p.sample ? '<span class="tc-logo biz-ini" aria-hidden="true"><i class="ti ti-building-skyscraper"></i></span>' : bizImgHTML(p.company_image, p.company, 'tc-logo')}<span${UC(!p.sample)}>${escH(p.company)}</span></span>` : ''}<b class="tc-price">${min ? `<small>החל מ-</small><span class="num">${moneyIn(p.currency, min)}</span>` : '<span class="tc-ask">מחיר בפנייה</span>'}</b><span class="tc-t"${UC(!p.sample)}>${escH(p.name)}</span><span class="tc-w">${prjWhere(p)}</span><span class="tc-f">${c.total ? `<span><i class="ti ti-building" aria-hidden="true"></i>${aptTxt(c.total)}</span><span>${c.available} פנויות</span>` : ''}</span>`)}</article>`;
}
function tcReel(p) {   // 9:16, אייקון הפעלה → ה-Reels נפתחים על הפרויקט הזה
  return `<article class="tcard tc-reel"><div class="tc-media" aria-hidden="true">${prjMedia(p)}</div>
    ${tcTags([p.sample ? '<span class="tc-chip">דוגמה</span>' : ''])}<span class="tc-play" aria-hidden="true"><i class="ti ti-player-play-filled"></i></span>
    <a class="tc-a" href="${REELS_OK() ? '#reels' : '?prj=' + encodeURIComponent(p.id)}" data-tc="${REELS_OK() ? 'reel' : 'prj'}:${escH(p.id)}"><span class="tc-t"${UC(!p.sample)}>${escH(p.name)}</span><span class="tc-w">${prjWhere(p)}</span></a></article>`;
}

/* ---------- השורות ---------- */
const byPrem = (a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0), byDays = (a, b) => a.days - b.days;
const realFirst = (a, b) => (a.sample ? 1 : 0) - (b.sample ? 1 : 0);
const HOME_ROWS = [
  { id: 'prj', icon: 'ti-building-skyscraper', t: 'פרויקטים חדשים', all: 'לכל הפרויקטים', href: '#projects', card: tcPrj, items: () => PRJ.list.filter(p => !p.country || p.country === 'IL').sort((a, b) => byPrem(a, b) || realFirst(a, b)) },
  { id: 'reel', icon: 'ti-player-play', t: 'פרויקטים ב-Reels', all: 'לכל ה-Reels', href: '#reels', attr: ' data-tc="reel:"', card: tcReel, narrow: true,
    items: () => { const l = PRJ.list.filter(p => (p.photos && p.photos.length) || p.video).sort((a, b) => (b.video ? 1 : 0) - (a.video ? 1 : 0) || realFirst(a, b) || byPrem(a, b)); return REELS_OK() ? l : l.filter(p => p.video); } },
  { id: 'prem', icon: 'ti-crown', t: 'מודעות פרימיום', note: 'מודעות מקודמות, מסומנות.', all: 'להצטרפות לפרימיום', href: '#pro', card: l => tcHome(l, 'hp'), items: () => LISTINGS.filter(l => l.premium).sort(byDays) },
  { id: 'new', icon: 'ti-bolt', t: 'עלו לאחרונה', all: 'לכל הנכסים', href: '#listings', card: l => tcHome(l, 'hn'), items: () => LISTINGS.slice().sort((a, b) => byDays(a, b) || byPrem(a, b)) },
  { id: 'rent', icon: 'ti-key', t: 'להשכרה', all: 'לכל הדירות להשכרה', href: '#listings', attr: ' data-mode="rent"', card: l => tcHome(l, 'hr'), items: () => LISTINGS.filter(l => l.mode === 'rent').sort((a, b) => byPrem(a, b) || byDays(a, b)) },
  { id: 'car', icon: 'ti-car', t: 'רכב', all: 'לכל הרכבים', href: '#cars', card: tcCar, items: () => CAR_LISTINGS.slice().sort((a, b) => byPrem(a, b) || byDays(a, b)) },
  { id: 'abroad', icon: 'ti-world', t: 'נדל״ן בחו״ל', all: 'לכל הפרויקטים בחו״ל', href: '#abroad', card: tcPrj, items: () => abProjects().sort((a, b) => byPrem(a, b) || realFirst(a, b)) }
];
const HF = { got: new Set(), t: 0, down: false };   // t: 1 = עברו 3 שניות, 2 = עברו 10 שניות. down: אין חיבור לשרת (initBackend ב-app17), ומה שהגיע הוא ממנוע ריק
const homeAll = () => !HF.down && ['np:listings', 'np:cars', 'np:projects'].every(k => HF.got.has(k));
const hrowHTML = r => `<section class="hrow" id="hr-${r.id}" aria-labelledby="hr-${r.id}-t" hidden>
    <div class="hrow-head"><h2 id="hr-${r.id}-t"><i class="ti ${r.icon}" aria-hidden="true"></i>${r.t}</h2>${r.note ? `<small>${r.note}</small>` : ''}<a class="hrow-all" href="${r.href}"${r.attr || ''}>${r.all}<i class="ti ti-chevron-left" aria-hidden="true"></i></a></div>
    <div class="hrow-box"><ul class="hrow-track${r.narrow ? ' narrow' : ''}" role="list" aria-labelledby="hr-${r.id}-t"></ul>
      <button type="button" class="hrow-nav prev" data-hr-nav="-1" aria-label="הקודמים"><i class="ti ti-chevron-right"></i></button><button type="button" class="hrow-nav next" data-hr-nav="1" aria-label="הבאים"><i class="ti ti-chevron-left"></i></button></div></section>`;
function renderHomeFeed() {
  const hf = $('#heroFeat'); if (hf) { const h = heroFeatHTML(); if (hf._h !== h) { hf._h = h; hf.innerHTML = h; } }
  const host = $('#homeRows'); if (!host) return;
  if (!host.firstElementChild) host.innerHTML = '<div class="hrow hrow-wait" id="hrWait" aria-hidden="true" hidden><div class="hrow-head"><span class="tc-skel"></span></div><div class="hrow-track">' + '<div class="tcard tc-skel"></div>'.repeat(5) + '</div></div>'
    + `<div class="hrow-invite panel" id="hrInvite" hidden><i class="ti ti-speakerphone" aria-hidden="true"></i><h2>המודעה הראשונה כאן יכולה להיות שלכם</h2><p>האתר חדש, ופרסום מודעה הוא בחינם. כל מודעה נבדקת לפני שהיא עולה.</p><button type="button" class="btn btn-primary btn-lg" data-open="publish"><i class="ti ti-pencil-plus" aria-hidden="true"></i>פרסום מודעה</button></div>`
    + '<div class="hrow-invite panel" id="hrFail" role="status" hidden><i class="ti ti-wifi-off" aria-hidden="true"></i><h2>לא הצלחנו לטעון את המודעות</h2><p>בדקו את החיבור לאינטרנט ונסו שוב.</p><button type="button" class="btn btn-primary btn-lg" data-hr-retry><i class="ti ti-refresh" aria-hidden="true"></i>לנסות שוב</button></div>'
    + HOME_ROWS.map(hrowHTML).join('');
  const lists = HOME_ROWS.map(r => r.items().slice(0, ROW_MAX)), any = lists.some(l => l.length);
  // בלי נתוני הדגמה מחכים לכל המקורות יחד: שורה שנכנסת מאוחר מעל שורה אחרת הייתה מזיזה את הדף
  // אחרי 3 שניות מציגים את מה שהגיע; כשלא הגיע כלום ממשיכים לחכות עד 10 שניות. "המודעה הראשונה" רק כשכל המקורות ענו ובאמת אין מודעות
  const all = homeAll(), wait = !all && !HF.down && HF.t < 2 && !(any && (DEMO_MODE || HF.t));
  $('#hrWait').hidden = !wait; $('#hrInvite').hidden = wait || any || !all; $('#hrFail').hidden = wait || any || all;
  HOME_ROWS.forEach((r, i) => {
    const el = $('#hr-' + r.id), tr = $('.hrow-track', el), h = wait ? '' : lists[i].map(x => `<li>${r.card(x)}</li>`).join('');
    if (tr._h !== h) { const x = tr.scrollLeft; tr._h = h; tr.innerHTML = h; if (x) tr.scrollLeft = x; }   // אותו תוכן — לא נוגעים (המיקום בגלילה נשמר)
    el.hidden = !h; hrSync(tr);
  });
}
function hrSync(tr) {   // חיצים (עכבר בלבד): כבויים בקצוות, מוסתרים כשהכול נכנס
  const box = tr.parentElement, max = tr.scrollWidth - tr.clientWidth, x = Math.abs(tr.scrollLeft);
  const p = $('.prev', box), n = $('.next', box); if (!p) return;
  p.hidden = n.hidden = max < 4; p.disabled = x < 4; n.disabled = x > max - 4;
}
function openProjectPage(id) { const p = prjById(id); if (!p) return; PRJ.cur = p.id; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; goTo('projects'); renderProjects(); scrollTo(0, 0); }
function initHomeFeed() {
  renderHomeFeed();
  const host = $('#homeRows');
  document.addEventListener('click', e => {
    if (e.target.closest('[data-hr-retry]')) { location.reload(); return; }
    const nb = e.target.closest('[data-hr-nav]');
    if (nb) {
      const tr = $('.hrow-track', nb.parentElement), c = tr.firstElementChild; if (!c) return;
      const w = c.offsetWidth + (parseFloat(getComputedStyle(tr).columnGap) || 0), k = Math.max(1, Math.floor(tr.clientWidth / w));
      tr.scrollBy({ left: +nb.dataset.hrNav * k * w * (getComputedStyle(tr).direction === 'rtl' ? -1 : 1), behavior: reduce ? 'auto' : 'smooth' }); return;
    }
    const a = e.target.closest('[data-tc]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // לשונית חדשה — כמו כל קישור
    const i = a.dataset.tc.indexOf(':'), k = a.dataset.tc.slice(0, i), id = a.dataset.tc.slice(i + 1);
    e.preventDefault();
    if (k === 'home') openListing(id); else if (k === 'car') openCar(id); else if (k === 'reel') openReelAt('prj', id); else openProjectPage(id);
  });
  if (!host) return;
  let q = false; const all = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; $$('.hrow-track', host).forEach(t => { if (t.parentElement.classList.contains('hrow-box')) hrSync(t); }); }); };
  host.addEventListener('scroll', all, { capture: true, passive: true }); addEventListener('resize', all);
  if (window.ResizeObserver) new ResizeObserver(all).observe(host);   // גם כשנכנסים לדף הבית מעמוד אחר (עד אז הרוחב היה 0 והחיצים הוסתרו)
  ['np:listings', 'np:cars', 'np:projects'].forEach(k => addEventListener(k, () => { HF.got.add(k); renderHomeFeed(); }));
  [[1, 3000], [2, 10000]].forEach(([t, ms]) => setTimeout(() => { HF.t = t; if (!homeAll()) renderHomeFeed(); }, ms));
  matchMedia('(max-width:720px)').addEventListener?.('change', renderHomeFeed);   // סיבוב/שינוי רוחב: שורת ה-Reels שונה בטלפון ובמחשב
}
