/* =====================================================================
   Reels — רק באפליקציה (כשהאתר מותקן ונפתח כאפליקציה: display-mode standalone)
   - שתי קטגוריות בתוך ה-Reels: נדל״ן ורכב. גוללים למעלה/למטה, כל ריל במסך מלא.
   - מודעה עם סרטון (מהעורך ב"החשבון שלי") מוצגת כסרטון; בלי סרטון — התמונות שלה בתנועה איטית.
   - רכבים לדוגמה: איור בקוד. כל מה שאינו מודעה אמיתית מסומן "דוגמה".
   - בדפדפן רגיל #reels מציג הסבר + כפתור התקנה. לבדיקה בדפדפן: להוסיף ?app לכתובת.
   ===================================================================== */
VIEWS.reels = 'Reels';
const IS_APP = (() => {
  try { if (new URLSearchParams(location.search).has('app')) sessionStorage.setItem('np_app', '1'); } catch (e) { /* ignore */ }
  try { return standalone() || sessionStorage.getItem('np_app') === '1'; } catch (e) { return standalone(); }
})();
// אריאל 11.12.2026: Reels גם בטלפון בדפדפן (כפתור בסרגל התחתון במקום "מפה"), עם סינון; הקשה על ריל פותחת את המודעה
const REELS_OK = () => IS_APP || matchMedia('(max-width:720px)').matches;
const RL = { cat: 'home', io: null, timers: new Map(), sound: false, f: { home: { mode: '', city: '', min: '', max: '', rooms: '' }, car: { make: '', min: '', max: '', kmin: '', kmax: '', hmin: '', hmax: '', year: '' } }, open: false };
const rlCount = () => Object.values(RL.f[RL.cat]).filter(Boolean).length;
// מספר מטקסט חופשי: "1.5 מיליון", "800 אלף", "2M", "120,000"
function rlNum(v) {
  const t = String(v || '').replace(/,/g, '').trim(); if (!t) return 0;
  const n = parseFloat(t.replace(/[^\d.]/g, '')); if (!n) return 0;
  return /מיל|m/i.test(t) ? n * 1e6 : /אלף|k/i.test(t) ? n * 1e3 : n;
}
const rlIn = (lo, hi) => (x, f, a, b) => (!f[a] || x >= rlNum(f[a])) && (!f[b] || x <= rlNum(f[b]));
function rlFilterHTML() {
  const f = RL.f[RL.cat], opt = (v, t, cur) => `<option value="${escH(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${escH(t)}</option>`, uniq = a => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'he'));
  // שדה עם רשימת אפשרויות + הקלדה חופשית (datalist)
  const box = (name, label, ph, list) => `<label><span>${label}</span><input name="${name}" list="rl-${name}" inputmode="decimal" autocomplete="off" value="${escH(f[name])}" placeholder="${ph}"><datalist id="rl-${name}">${list.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</datalist></label>`;
  if (RL.cat === 'car') {
    const pr = [30000, 50000, 80000, 100000, 150000, 200000, 300000, 500000].map(v => [v, fmtPrice(v)]);
    const km = [10000, 30000, 50000, 80000, 100000, 150000, 200000].map(v => [v, nf.format(v) + ' ק״מ']);
    const hd = [1, 2, 3, 4, 5].map(v => [v, 'יד ' + v]);
    return `<label class="rl-wide"><span>יצרן</span><input name="make" data-ac="maker" value="${escH(f.make)}" placeholder="כל היצרנים" autocomplete="off"></label>
      <label class="rl-wide"><span>סוג הנעה</span><select name="fuel">${opt('', 'הכול', f.fuel)}${['חשמלי', 'בנזין', 'היברידי', 'פלאג-אין', 'דיזל'].map(m => opt(m, m, f.fuel)).join('')}</select></label>
      ${box('min', 'מחיר מ- (₪)', 'מינימום', pr)}${box('max', 'מחיר עד (₪)', 'ללא הגבלה', pr)}
      ${box('kmin', 'ק״מ מ-', 'מינימום', km)}${box('kmax', 'ק״מ עד', 'ללא הגבלה', km)}
      ${box('hmin', 'יד מ-', 'כל יד', hd)}${box('hmax', 'יד עד', 'כל יד', hd)}
      <label class="rl-wide"><span>משנת</span><input name="year" inputmode="numeric" list="rl-year" autocomplete="off" value="${escH(f.year)}" placeholder="כל שנה"><datalist id="rl-year">${[2024, 2022, 2020, 2018, 2015].map(y => `<option value="${y}">`).join('')}</datalist></label>`;
  }
  const rent = f.mode === 'rent', pr = (rent ? [2000, 3000, 4000, 5000, 6000, 8000, 10000, 15000] : [500000, 1000000, 1500000, 2000000, 2500000, 3000000, 4000000, 6000000]).map(v => [v, fmtPrice(v) + (rent ? ' לחודש' : '')]);
  return `<label><span>סוג</span><select name="mode">${opt('', 'הכול', f.mode)}${Object.keys(MODE_LABEL).map(m => opt(m, MODE_LABEL[m], f.mode)).join('')}</select></label>
    <label><span>עיר</span><input name="city" data-ac="city" value="${escH(f.city)}" placeholder="כל הערים" autocomplete="off"></label>
    <label class="rl-wide"><span>סוג נכס</span><select name="kind">${opt('', 'הכול', f.kind)}${REEL_KINDS.home.map(k => opt(k, k, f.kind)).join('')}${opt('__com', 'מסחרי (הכול)', f.kind)}${opt('משרד', 'משרד', f.kind)}</select></label>
    ${box('min', 'מחיר מ- (₪)', 'מינימום', pr)}${box('max', 'מחיר עד (₪)', 'ללא הגבלה', pr)}
    <label class="rl-wide"><span>חדרים לפחות</span><select name="rooms">${opt('', 'הכול', f.rooms)}${[1, 2, 3, 4, 5].map(n => opt(n, n + '+', f.rooms)).join('')}</select></label>
    <p class="rl-hint">אפשר לבחור מהרשימה או להקליד, למשל "1.5 מיליון" או "800 אלף".</p>`;
}
function reelItems(cat) {
  const f = RL.f[cat];
  if (cat === 'car') { const sc = c => (c.video ? 4 : 0) + (c.user ? 2 : 0) + (c.premium ? 1 : 0); return CAR_LISTINGS.filter(c => { const r = rlIn(); return (!f.make || normHe(c.make) === normHe(f.make)) && (!f.fuel || c.fuel === f.fuel) && r(c.price, f, 'min', 'max') && r(c.km || 0, f, 'kmin', 'kmax') && r(c.hand || 0, f, 'hmin', 'hmax') && (!f.year || c.year >= rlNum(f.year)); }).sort((a, b) => sc(b) - sc(a) || a.days - b.days).map(c => ({ kind: 'car', c })); }
  const score = l => (l.video ? 4 : 0) + (l.user ? 2 : 0) + (l.premium ? 1 : 0);
  return LISTINGS.filter(l => (!f.mode || l.mode === f.mode) && (!f.city || normHe(l.city) === normHe(f.city)) && reelKindOk(l, f.kind || '') && rlIn()(l.price, f, 'min', 'max') && (!f.rooms || (l.rooms || 0) >= +f.rooms)).sort((a, b) => score(b) - score(a) || a.days - b.days).slice(0, 40).map(l => ({ kind: 'home', l }));
}
function reelMedia(it, i) {
  const car = it.kind === 'car', l = car ? it.c : it.l;
  if (l.video) return `<video class="reel-vid" data-src="${escH(l.video)}" muted playsinline loop preload="none" aria-label="${car ? 'סרטון של הרכב' : 'סרטון של הנכס'}"></video>`;
  if (car && !(l.photos && l.photos.length)) return `<div class="reel-car">${carArt(l, true)}</div>`;
  const ph = (l.photos && l.photos.length ? l.photos : [listingPhoto(l)]).slice(0, 6);
  return `<div class="reel-phs">${ph.map((p, k) => `<img src="${k === 0 && i < 2 ? escH(phUrl(p, 800)) : ''}" data-src="${escH(phUrl(p, 800))}" alt="" class="${k === 0 ? 'on' : ''}" ${k ? 'aria-hidden="true"' : ''}>`).join('')}</div>
    ${ph.length > 1 ? `<div class="reel-dots" aria-hidden="true">${ph.map((_, k) => `<i class="${k === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}`;
}
function reelInfo(it) {
  if (it.kind === 'car') {
    const c = it.c;
    return { id: c.id, sample: !c.user, illus: !(c.photos && c.photos.length) && !c.video, prem: c.premium, title: `${c.make} ${c.model}`, sub: `${c.year} · ${handTxt(c.hand)} · ${kmF(c.km)}`, where: c.city, price: fmtPrice(c.price), tag: CAR_BODY[c.body] };
  }
  const l = it.l;
  return { id: l.id, sample: !l.user, prem: l.premium, title: l.street, sub: factsText(l), where: `${l.hood}, ${l.city}`, price: money(l) + (l.unit === 'month' ? ' לחודש' : ''), tag: MODE_LABEL[l.mode] };
}
function factsText(l) { return [l.rooms ? l.rooms + ' חדרים' : l.kind, l.sqm ? l.sqm + ' מ״ר' : '', l.floor != null && !nonRes(l.mode) ? 'קומה ' + l.floor : ''].filter(Boolean).join(' · '); }
function reelHTML(it, i) {
  const r = reelInfo(it), fav = it.kind === 'home';
  return `<article class="reel" data-kind="${it.kind}" data-rid="${escH(r.id)}" aria-roledescription="ריל" aria-label="${escH(r.title)} — ${escH(r.price)}">
    ${reelMedia(it, i)}<div class="reel-shade" aria-hidden="true"></div>
    <div class="reel-side">
      ${fav ? `<button type="button" class="rs-btn" data-fav="${escH(r.id)}" aria-pressed="${S.fav.has(r.id)}" aria-label="שמירה למועדפים"><i class="ti ti-heart"></i></button>` : ''}
      <button type="button" class="rs-btn" data-rl-msg aria-label="פנייה למפרסם"><i class="ti ti-message-circle"></i></button>
      <button type="button" class="rs-btn" data-rl-share aria-label="שיתוף"><i class="ti ti-share-3"></i></button>
      ${(it.kind === 'home' ? it.l : it.c).video ?`<button type="button" class="rs-btn" data-rl-sound aria-label="${RL.sound ? 'השתקה' : 'הפעלת קול'}"><i class="ti ${RL.sound ? 'ti-volume' : 'ti-volume-off'}"></i></button>` : ''}
    </div>
    <div class="reel-info">
      <div class="reel-tags">${r.prem ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}<span class="rl-chip">${escH(r.tag)}</span>${r.sample ? `<span class="rl-chip">${it.kind === 'car' ? 'איור · דוגמה' : 'דוגמה'}</span>` : r.illus ? '<span class="rl-chip">איור להמחשה</span>' : ''}</div>
      <h2>${escH(r.title)}</h2><p>${escH(r.sub)}</p><p class="rl-where"><i class="ti ti-map-pin"></i>${escH(r.where)}</p>
      <div class="reel-cta"><b class="num">${escH(r.price)}</b><button type="button" class="btn btn-primary" data-rl-open><i class="ti ti-list-details"></i>לפרטים</button></div>
    </div></article>`;
}
function renderReels() {
  const root = $('#reelsRoot'); if (!root) return;
  if (!REELS_OK()) {
    root.innerHTML = `<div class="wrap reels-off"><span class="ro-ic"><i class="ti ti-player-play"></i></span><h1>Reels זמינים באפליקציה</h1>
      <p class="lead">סרטונים קצרים של נכסים ורכבים, בגלילה אחת אחרי השנייה. מתקינים את האפליקציה של NexIL ופותחים משם.</p>
      <button type="button" class="install-btn" data-install><i class="ti ti-device-mobile-down"></i>התקנת האפליקציה</button>
      <p class="sm">אין כפתור התקנה? באייפון: שיתוף ← "הוספה למסך הבית". באנדרואיד: תפריט הדפדפן ← "התקנת אפליקציה".</p></div>`;
    return;
  }
  const items = reelItems(RL.cat);
  root.innerHTML = `<div class="reels-top"><button type="button" class="rs-btn rl-close" data-go="home" aria-label="סגירת ה-Reels"><i class="ti ti-x"></i></button>
      <div class="rl-tabs" role="tablist" aria-label="קטגוריה"><button type="button" role="tab" data-rl-cat="home" aria-selected="${RL.cat === 'home'}">נדל״ן</button><button type="button" role="tab" data-rl-cat="car" aria-selected="${RL.cat === 'car'}">רכב</button></div><span class="rl-tools"><span class="rl-count">${items.length}</span>
      <button type="button" class="rs-btn rl-filt-btn" data-rl-filter aria-expanded="${RL.open}" aria-label="סינון"><i class="ti ti-adjustments-horizontal"></i>${rlCount() ? `<span class="rl-fc">${rlCount()}</span>` : ''}</button></span></div>
    <form class="rl-filt" ${RL.open ? '' : 'hidden'}>${rlFilterHTML()}<div class="rl-fa"><button class="btn btn-primary sm">הצגה</button><button type="button" class="btn btn-ghost sm" data-rl-clear>ניקוי</button></div></form>
    ${items.length ? '' : '<p class="rl-empty">אין מודעות שמתאימות לסינון. נסו לשנות או לנקות.</p>'}
    <div class="reel-feed" id="reelFeed" tabindex="0" aria-label="${RL.cat === 'car' ? 'Reels רכב' : 'Reels נדל״ן'}">${items.map(reelHTML).join('')}</div>`;
  watchReels();
}
function stopReel(el) {
  const v = $('video', el); if (v) v.pause();
  clearInterval(RL.timers.get(el)); RL.timers.delete(el);
}
function startReel(el) {
  const v = $('video', el);
  if (v) { if (!v.src) v.src = v.dataset.src; v.muted = !RL.sound; v.play().catch(() => { /* חוסם הפעלה: נשאר עצור */ }); return; }
  const imgs = $$('.reel-phs img', el), dots = $$('.reel-dots i', el);
  imgs.forEach(im => { if (!im.getAttribute('src')) im.src = im.dataset.src; });
  if (imgs.length < 2 || reduce) return;
  let k = 0;
  RL.timers.set(el, setInterval(() => { imgs[k].classList.remove('on'); dots[k] && dots[k].classList.remove('on'); k = (k + 1) % imgs.length; imgs[k].classList.add('on'); dots[k] && dots[k].classList.add('on'); }, 3500));
}
function watchReels() {
  if (RL.io) RL.io.disconnect();
  RL.timers.forEach((t, el) => stopReel(el));
  const feed = $('#reelFeed'); if (!feed) return;
  RL.io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && e.intersectionRatio > .6) { startReel(e.target); const n = e.target.nextElementSibling; if (n) $$('img[data-src]', n).slice(0, 1).forEach(im => { if (!im.getAttribute('src')) im.src = im.dataset.src; }); }
    else stopReel(e.target);
  }), { root: feed, threshold: [0, .6] });
  $$('.reel', feed).forEach(r => RL.io.observe(r));
}
function reelsActive(on) {
  document.documentElement.classList.toggle('reels-on', on && REELS_OK());
  if (!on) { if (RL.io) RL.io.disconnect(); RL.timers.forEach((t, el) => stopReel(el)); $$('#reelsRoot video').forEach(v => v.pause()); }
  else renderReels();
}
function reelData(el) {
  const id = el.dataset.rid;
  return el.dataset.kind === 'car' ? { car: CAR_LISTINGS.find(c => c.id === id) } : { l: LISTINGS.find(x => x.id === id) };
}
function initReels() {
  const root = $('#reelsRoot'); if (!root) return;
  if (IS_APP) {
    document.documentElement.classList.add('is-app');
    const nav = $('#nav'); if (nav && !$('a[href="#reels"]', nav)) nav.insertAdjacentHTML('afterbegin', '<a href="#reels" class="nav-reels"><i class="ti ti-player-play"></i>Reels</a>');
    const bar = $('.mbar'); if (bar && !$('a[href="#reels"]', bar)) bar.insertAdjacentHTML('afterbegin', '<a href="#reels" class="mb-reels"><i class="ti ti-player-play"></i>Reels</a>');
  }
  const sync = () => reelsActive(location.hash === '#reels');
  addEventListener('hashchange', sync); sync();
  root.addEventListener('click', async e => {
    const t = e.target;
    const cat = t.closest('[data-rl-cat]'); if (cat) { RL.cat = cat.dataset.rlCat; renderReels(); return; }
    if (t.closest('[data-rl-filter]')) { RL.open = !RL.open; renderReels(); return; }
    if (t.closest('[data-rl-clear]')) { Object.keys(RL.f[RL.cat]).forEach(k => { RL.f[RL.cat][k] = ''; }); RL.open = false; renderReels(); return; }
    const reel = t.closest('.reel'); if (!reel) return;
    const d = reelData(reel);
    if (t.closest('[data-rl-open]')) { if (d.car) openCar(d.car.id); else if (d.l) openListing(d.l.id); return; }
    if (t.closest('[data-rl-msg]')) { if (d.car) openCarLead(d.car, 'car'); else if (d.l) openDlg('contact', { l: d.l }); return; }
    if (t.closest('[data-rl-share]')) {
      const title = d.car ? `${d.car.make} ${d.car.model}` : `${d.l.street}, ${d.l.city}`, url = location.origin + location.pathname + (d.car ? '#cars' : '#listings');
      try { if (navigator.share) await navigator.share({ title: title + ' | NexIL', url }); else { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } } catch (ex) { /* בוטל */ }
      return;
    }
    const snd = t.closest('[data-rl-sound]'); if (snd) {
      RL.sound = !RL.sound; $$('#reelFeed video').forEach(v => { v.muted = !RL.sound; });
      $$('[data-rl-sound]', root).forEach(b => { b.setAttribute('aria-label', RL.sound ? 'השתקה' : 'הפעלת קול'); b.innerHTML = `<i class="ti ${RL.sound ? 'ti-volume' : 'ti-volume-off'}"></i>`; });
      return;
    }
    if (!t.closest('button,a,input,select,label')) { if (d.car) openCar(d.car.id); else if (d.l) openListing(d.l.id); }
  });
  root.addEventListener('keydown', e => {
    const feed = $('#reelFeed'); if (!feed || !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) return;
    e.preventDefault(); feed.scrollBy({ top: (e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : -1) * feed.clientHeight, behavior: reduce ? 'auto' : 'smooth' });
  });
  // מודעות משתמשים נטענות מהשרת אחרי ההתחלה: מרעננים אם ה-Reels פתוחים
  root.addEventListener('change', e => { if (e.target.name !== 'mode' || !e.target.closest('.rl-filt')) return; const fd = new FormData(e.target.form); Object.keys(RL.f.home).forEach(k => { RL.f.home[k] = String(fd.get(k) || '').trim(); }); renderReels(); });
  root.addEventListener('submit', e => { if (!e.target.closest('.rl-filt')) return; e.preventDefault(); const fd = new FormData(e.target); Object.keys(RL.f[RL.cat]).forEach(k => { RL.f[RL.cat][k] = String(fd.get(k) || '').trim(); }); RL.open = false; renderReels(); });
  addEventListener('np:listings', () => { if (location.hash === '#reels' && REELS_OK() && RL.cat === 'home') renderReels(); });
  addEventListener('np:cars', () => { if (location.hash === '#reels' && REELS_OK() && RL.cat === 'car') renderReels(); });
}
