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
const RL = { cat: 'home', at: null, got: new Set(), io: null, timers: new Map(), sound: false, f: { home: { mode: '', city: '', min: '', max: '', rooms: '' }, car: { make: '', min: '', max: '', kmin: '', kmax: '', hmin: '', hmax: '', year: '' }, prj: {} }, open: false };   // at: באיזו מודעה להיפתח (openReelAt); prj: פרויקטים, בלי סינון (חבילה 17)
const rlObj = it => it.kind === 'car' ? it.c : it.kind === 'prj' ? it.p : it.l;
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
  if (cat === 'prj') { const sc = p => (p.video ? 4 : 0) + (p.sample ? 0 : 2) + (p.premium ? 1 : 0); return PRJ.list.filter(p => (p.photos && p.photos.length) || p.video).sort((a, b) => sc(b) - sc(a)).map(p => ({ kind: 'prj', p })); }
  if (cat === 'car') { const sc = c => (c.video ? 4 : 0) + (c.user ? 2 : 0) + (c.premium ? 1 : 0); return CAR_LISTINGS.filter(c => { const r = rlIn(); return (!f.make || normHe(c.make) === normHe(f.make)) && (!f.fuel || c.fuel === f.fuel) && r(c.price, f, 'min', 'max') && r(c.km || 0, f, 'kmin', 'kmax') && r(c.hand || 0, f, 'hmin', 'hmax') && (!f.year || c.year >= rlNum(f.year)); }).sort((a, b) => sc(b) - sc(a) || a.days - b.days).map(c => ({ kind: 'car', c })); }
  const score = l => (l.video ? 4 : 0) + (l.user ? 2 : 0) + (l.premium ? 1 : 0);
  return LISTINGS.filter(l => (!f.mode || l.mode === f.mode) && (!f.city || normHe(l.city) === normHe(f.city)) && reelKindOk(l, f.kind || '') && rlIn()(l.price, f, 'min', 'max') && (!f.rooms || (l.rooms || 0) >= +f.rooms)).sort((a, b) => score(b) - score(a) || a.days - b.days).slice(0, 40).map(l => ({ kind: 'home', l }));
}
function reelMedia(it, i) {
  const car = it.kind === 'car', l = rlObj(it);
  if (l.video) return `<video class="reel-vid" data-src="${escH(l.video)}"${l.photos && l.photos[0] ? ` poster="${escH(phUrl(l.photos[0], 800))}"` : ''} muted playsinline loop preload="none" aria-label="${car ? 'סרטון של הרכב' : it.kind === 'prj' ? 'סרטון של הפרויקט' : 'סרטון של הנכס'}"></video>`;
  if (car && !(l.photos && l.photos.length)) return `<div class="reel-car">${carArt(l, true)}</div>`;
  const ph = (l.photos && l.photos.length ? l.photos : [listingPhoto(l)]).slice(0, 6);
  // חבילה 7: כמה תמונות — רצועה שגוללים הצידה (מחליקים שמאלה לתמונה הבאה). הראשונה היא הראשית.
  if (ph.length > 1) return `<div class="reel-strip" dir="ltr" role="group" aria-roledescription="גלריית תמונות" aria-label="תמונה 1 מתוך ${ph.length}" data-n="${ph.length}">${ph.map((p, k) => k === 0
      ? `<img src="${i < 2 ? escH(phUrl(p, 800)) : ''}" data-src="${escH(phUrl(p, 800))}" alt="" decoding="async">`
      : `<img src="${escH(phUrl(p, 800))}" alt="" loading="lazy" decoding="async" aria-hidden="true">`).join('')}</div>`;
  return `<div class="reel-phs"><img src="${i < 2 ? escH(phUrl(ph[0], 800)) : ''}" data-src="${escH(phUrl(ph[0], 800))}" alt="" class="on"></div>`;
}
// נקודות מתחת לתמונות: כמה תמונות יש ואיזו מוצגת (קישוט בלבד; למקריא מסך יש aria-label ברצועה)
function reelDots(it) {
  const l = rlObj(it);
  if (l.video || !(l.photos && l.photos.length > 1)) return '';
  const n = Math.min(l.photos.length, 6);
  return `<div class="reel-dots" dir="ltr" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === 0 ? 'on' : ''}"></i>`).join('')}</div>`;
}
function reelInfo(it) {
  if (it.kind === 'prj') {
    const p = it.p, c = prjCounts(p), min = prjMin(p), land = p.country && p.country !== 'IL' ? (AB.find(x => x.code === p.country) || {}).name : '';
    return { id: p.id, sample: p.sample, prem: p.premium, title: p.name, sub: c.total ? `${aptTxt(c.total)} · ${c.available} פנויות` : '', where: [p.hood, p.city, land].filter(Boolean).join(', '), price: min ? `החל מ-${moneyIn(p.currency, min)}` : 'מחיר בפנייה', tag: 'פרויקט חדש' };
  }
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
      ${it.kind !== 'prj' ? '<button type="button" class="rs-btn" data-rl-msg aria-label="פנייה למפרסם"><i class="ti ti-message-circle"></i></button>' : r.sample ? '' : `<button type="button" class="rs-btn" data-msg-start="project:${escH(String(r.id).slice(1))}" data-msg-title="${escH(r.title)}" aria-label="פנייה ליזם"><i class="ti ti-message-circle"></i></button>`}
      <button type="button" class="rs-btn" data-rl-share aria-label="שיתוף"><i class="ti ti-share-3"></i></button>
      ${rlObj(it).video ? `<button type="button" class="rs-btn" data-rl-sound aria-label="${RL.sound ? 'השתקה' : 'הפעלת קול'}"><i class="ti ${RL.sound ? 'ti-volume' : 'ti-volume-off'}"></i></button>` : ''}
    </div>
    <div class="reel-info">${reelDots(it)}
      <div class="reel-tags">${r.prem ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}<span class="rl-chip">${escH(r.tag)}</span>${r.sample ? `<span class="rl-chip">${it.kind === 'car' ? 'איור · דוגמה' : 'דוגמה'}</span>` : r.illus ? '<span class="rl-chip">איור להמחשה</span>' : ''}</div>
      <h2>${escH(r.title)}</h2><p>${escH(r.sub)}</p><p class="rl-where"><i class="ti ti-map-pin"></i>${escH(r.where)}</p>
      <div class="reel-cta"><b${it.kind === 'prj' ? '' : ' class="num"'}>${escH(r.price)}</b><button type="button" class="btn btn-primary" data-rl-open><i class="ti ti-list-details"></i>לפרטים</button></div>
    </div></article>`;
}
/* ----- חבילה 7: פרסומת אחת אחרי כל 8 מודעות ב-Reels -----
   רק מודעות מאושרות מ-ads.json/השרת (adActive), slot listings בנדל״ן ו-cars ברכב, מתחלפות בסבב.
   אין מודעה: גולש רגיל לא רואה כלום; מתווך/יזם/סוחר/מנהל רואים "מקום פנוי לפרסום".
   כרטיס הפרסומת באותו גודל של ריל (100dvh), כך שהגלילה לא זזה. */
const REEL_AD_EVERY = 8;
function reelAdPool(cat) {
  const slot = cat === 'car' ? 'cars' : 'listings', city = cat === 'home' ? RL.f.home.city : '';
  return (typeof LIVE_ADS !== 'undefined' ? LIVE_ADS : []).filter(a => adActive(a) && a.slot === slot && (!a.cities || !a.cities.length || !city || a.cities.some(c => normHe(c) === normHe(city))));
}
function reelAdHTML(a, cat) {
  if (!a) {
    const p = ADS[cat === 'car' ? 'cars' : 'mortgage'] || ADS.mortgage;
    return `<article class="reel reel-ad reel-ad-free" data-kind="ad" aria-roledescription="פרסומת" aria-label="מקום פנוי לפרסום">
      <div class="rad-bg" aria-hidden="true"><i class="ti ${escH(p.icon)}"></i></div><div class="reel-shade" aria-hidden="true"></div>
      <span class="rad-tag">מקום פנוי לפרסום</span>
      <div class="reel-info"><small class="rad-who">${escH(p.who)}</small><h2>${escH(p.t)}</h2><p>${escH(p.d)}</p>
        <div class="reel-cta"><a class="btn btn-primary" href="#advertise" data-go="advertise"><i class="ti ti-speakerphone"></i>לפרסום באתר</a></div></div></article>`;
  }
  const vid = /^https:\/\//i.test(a.video || '') ? a.video : '', img = a.image ? safeUrl(a.image) : '', ic = a.icon || AD_ICONS[a.field] || 'ti-speakerphone';
  const media = vid
    ? `<video class="rad-vid" data-src="${escH(vid)}"${img ? ` poster="${img}"` : ''} muted playsinline loop preload="none" disablepictureinpicture aria-label="סרטון של הפרסומת"></video>${reduce ? '<button type="button" class="rs-btn rad-play" data-rad-play aria-label="הפעלת סרטון הפרסומת (בלי קול)"><i class="ti ti-player-play"></i></button>' : ''}`
    : img ? `<img class="rad-img" src="${img}" alt="" loading="lazy" decoding="async">`
    : `<div class="rad-bg" aria-hidden="true"><i class="ti ${escH(ic)}"></i></div>`;
  return `<article class="reel reel-ad" data-kind="ad" aria-roledescription="פרסומת" aria-label="פרסומת: ${escH(a.headline || a.advertiser || '')}">
    ${media}<div class="reel-shade" aria-hidden="true"></div><span class="rad-tag">פרסומת</span>
    <div class="reel-info"><small class="rad-who">${escH(a.advertiser || '')}</small><h2>${escH(a.headline || '')}</h2>${a.text ? `<p>${escH(a.text)}</p>` : ''}${a.disclaimer ? `<p class="rad-disc">${escH(a.disclaimer)}</p>` : ''}
      <div class="reel-cta"><a class="btn btn-primary" href="${safeUrl(a.url)}" target="_blank" rel="sponsored noopener" data-ad-click="${escH(a.id || '')}">${escH(a.cta || 'לפרטים')}</a></div></div></article>`;
}
function reelsFeedHTML(items, cat) {
  const pool = reelAdPool(cat), free = !pool.length && adSeesFreeSlots();
  let n = Math.floor(Math.random() * Math.max(pool.length, 1));   // סבב: מתחילים ממודעה אקראית וממשיכים לפי הסדר
  return items.map((it, i) => {
    let h = reelHTML(it, i);
    if ((i + 1) % REEL_AD_EVERY === 0 && i < items.length - 1 && (pool.length || free)) h += reelAdHTML(pool.length ? pool[n++ % pool.length] : null, cat);
    return h;
  }).join('');
}
// מודעות (או תפקיד המשתמש) שהגיעו אחרי שה-Reels כבר הוצגו: מוסיפים/מחליפים רק כרטיסים שאינם על המסך,
// ומוסיפים רק מתחת לכרטיס הנוכחי — כך שום דבר שרואים לא זז. נקרא מ-renderAdsLive (app16).
function reelsAdsLate() {
  const feed = $('#reelFeed'); if (!feed || location.hash !== '#reels' || !REELS_OK()) return;
  const h = feed.clientHeight || 1, cur = Math.round(feed.scrollTop / h), pool = reelAdPool(RL.cat), sees = adSeesFreeSlots();
  let n = Math.floor(Math.random() * Math.max(pool.length, 1));
  [...feed.children].forEach((el, i) => {   // "מקום פנוי": מתחלף במודעה אמיתית (אותו גודל), או יורד אם המשתמש כבר לא בעל עסק
    if (!el.classList.contains('reel-ad-free') || i === cur) return;
    if (pool.length) { el.insertAdjacentHTML('afterend', reelAdHTML(pool[n++ % pool.length], RL.cat)); const ad = el.nextElementSibling; if (RL.io) { RL.io.unobserve(el); RL.io.observe(ad); } el.remove(); }
    else if (!sees) { if (RL.io) RL.io.unobserve(el); el.remove(); if (i < cur) feed.scrollTop -= h; }
  });
  if ($('.reel-ad', feed) || !(pool.length || sees)) return;
  const kids = [...feed.children];
  kids.forEach((c, i) => {
    if ((i + 1) % REEL_AD_EVERY !== 0 || i >= kids.length - 1 || i <= cur) return;
    c.insertAdjacentHTML('afterend', reelAdHTML(pool.length ? pool[n++ % pool.length] : null, RL.cat));
    if (RL.io) RL.io.observe(c.nextElementSibling);
  });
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
      <div class="rl-tabs" role="tablist" aria-label="קטגוריה"><button type="button" role="tab" data-rl-cat="home" aria-selected="${RL.cat === 'home'}">נדל״ן</button><button type="button" role="tab" data-rl-cat="car" aria-selected="${RL.cat === 'car'}">רכב</button><button type="button" role="tab" data-rl-cat="prj" aria-selected="${RL.cat === 'prj'}">פרויקטים</button></div><span class="rl-tools"><span class="rl-count">${items.length}</span>
      ${RL.cat === 'prj' ? '' : `<button type="button" class="rs-btn rl-filt-btn" data-rl-filter aria-expanded="${RL.open}" aria-label="סינון"><i class="ti ti-adjustments-horizontal"></i>${rlCount() ? `<span class="rl-fc">${rlCount()}</span>` : ''}</button>`}</span></div>
    ${RL.cat === 'prj' ? '' : `<form class="rl-filt" ${RL.open ? '' : 'hidden'}>${rlFilterHTML()}<div class="rl-fa"><button class="btn btn-primary sm">הצגה</button><button type="button" class="btn btn-ghost sm" data-rl-clear>ניקוי</button></div></form>`}
    ${items.length ? '' : `<p class="rl-empty">${RL.cat === 'prj' ? 'עדיין אין כאן פרויקטים.' : 'אין מודעות שמתאימות לסינון. נסו לשנות או לנקות.'}</p>`}
    <div class="reel-feed" id="reelFeed" tabindex="0" aria-label="${RL.cat === 'car' ? 'Reels רכב' : RL.cat === 'prj' ? 'Reels פרויקטים' : 'Reels נדל״ן'}">${reelsFeedHTML(items, RL.cat)}</div>`;
  if (RL.at) { const el = $$('#reelFeed .reel').find(x => x.dataset.rid === String(RL.at)); if (el) $('#reelFeed').scrollTop = el.offsetTop; if (el || RL.got.has(RL.cat)) RL.at = null; }   // המודעות מהשרת עוד לא הגיעו (גם כשיש כבר דוגמאות): מחכים להן
  watchReels();
}
function stopReel(el) {
  const v = $('video', el); if (v) v.pause();
  const pb = $('[data-rad-play]', el); if (pb) { pb.innerHTML = '<i class="ti ti-player-play"></i>'; pb.setAttribute('aria-label', 'הפעלת סרטון הפרסומת (בלי קול)'); }
  clearInterval(RL.timers.get(el)); RL.timers.delete(el);
}
function startReel(el) {
  if (el.classList.contains('reel-ad')) { const av = $('.rad-vid', el); if (av) adVid(av, !reduce); return; }
  const fs = $('.reel-strip img[data-src]', el); if (fs && !fs.getAttribute('src')) fs.src = fs.dataset.src;
  const v = $('video', el);
  if (v) { if (!v.src) v.src = v.dataset.src; v.muted = !RL.sound; v.play().catch(() => { /* חוסם הפעלה: נשאר עצור */ }); return; }
  const imgs = $$('.reel-phs img', el), dots = $$('.reel-dots i', el);
  imgs.forEach(im => { if (!im.getAttribute('src')) im.src = im.dataset.src; });
  if (imgs.length < 2 || reduce) return;
  let k = 0;
  RL.timers.set(el, setInterval(() => { imgs[k].classList.remove('on'); dots[k] && dots[k].classList.remove('on'); k = (k + 1) % imgs.length; imgs[k].classList.add('on'); dots[k] && dots[k].classList.add('on'); }, 3500));
}
// פרסומת עם סרטון: תמיד בלי קול, מתנגנת רק כשלפחות חצי מהכרטיס על המסך. ב"הפחתת תנועה" — רק תמונת פתיחה וכפתור הפעלה.
function adVid(v, play) {
  if (!v.getAttribute('src')) { v.preload = 'metadata'; v.src = v.dataset.src + (v.poster ? '' : '#t=0.1'); }
  v.muted = true; v.defaultMuted = true;
  if (play) v.play().catch(() => { /* חוסם הפעלה: נשאר עצור */ });
}
function watchReels() {
  if (RL.io) RL.io.disconnect();
  RL.timers.forEach((t, el) => stopReel(el));
  const feed = $('#reelFeed'); if (!feed) return;
  RL.io = new IntersectionObserver(es => es.forEach(e => {
    const ad = e.target.classList.contains('reel-ad');
    if (e.isIntersecting && (ad ? e.intersectionRatio >= .5 : e.intersectionRatio > .6)) { startReel(e.target); if (RL.at && e.target.previousElementSibling) RL.at = null; rlKeep(e.target.dataset.rid); const n = e.target.nextElementSibling; if (n) $$('img[data-src]', n).slice(0, 1).forEach(im => { if (!im.getAttribute('src')) im.src = im.dataset.src; }); }
    else stopReel(e.target);
  }), { root: feed, threshold: [0, .5, .6] });
  $$('.reel', feed).forEach(r => RL.io.observe(r));
}
/* "אחורה" חוזר לאותו ריל: כל כניסה ל-Reels זוכרת בהיסטוריה של הדפדפן את הריל שעל המסך. כניסה מקישור היא רשומה חדשה, ולכן מתחילה מהראשון */
function rlKeep(id) { if (!id || RL.at || location.hash !== '#reels') return;   // RL.at: עוד מחכים לריל שצריך לחזור אליו, לא דורסים אותו
  try { history.replaceState({ ...history.state, rl: [RL.cat, id] }, ''); } catch (e) { /* דפדפן שמגביל */ } }
function openReelAt(cat, id) {   // מדף הבית: פותח את ה-Reels על הפרויקט שנבחר
  if (!REELS_OK()) { if (id && cat === 'prj') openProjectPage(id); else { if (cat === 'prj') PRJ.cur = null; goTo('projects'); } return; }
  RL.cat = cat; RL.at = id || null; RL.open = false; goTo('reels');
}
function reelsActive(on) {
  document.documentElement.classList.toggle('reels-on', on && REELS_OK());
  if (!on) { RL.at = null; if (RL.io) RL.io.disconnect(); RL.timers.forEach((t, el) => stopReel(el)); $$('#reelsRoot video').forEach(v => v.pause()); }
  else { const s = (history.state || {}).rl; if (s && !RL.at) [RL.cat, RL.at] = s; renderReels(); }
}
function reelData(el) {
  const id = el.dataset.rid;
  if (el.dataset.kind === 'prj') return { p: prjById(id) };
  return el.dataset.kind === 'car' ? { car: CAR_LISTINGS.find(c => c.id === id) } : { l: LISTINGS.find(x => x.id === id) };
}
function initReels() {
  const root = $('#reelsRoot'); if (!root) return;
  if (IS_APP) document.documentElement.classList.add('is-app');
  // Reels בתפריט ☰ — באפליקציה, ובטלפון גם באתר (שם אין סרגל תחתון, 20.12.2026); במחשב בדפדפן מוסתר ב-CSS. אחרי כניסה ומועדפים.
  const nav = $('#nav');
  if (nav && !$('a[href="#reels"]', nav)) { const h = '<a href="#reels" class="nav-reels"><i class="ti ti-player-play"></i>Reels</a>', acc = $('.nav-acc', nav); if (acc) acc.insertAdjacentHTML('afterend', h); else nav.insertAdjacentHTML('afterbegin', h); }
  if (IS_APP) { const bar = $('.mbar'); if (bar && !$('a[href="#reels"]', bar)) bar.insertAdjacentHTML('afterbegin', '<a href="#reels" class="mb-reels"><i class="ti ti-player-play"></i>Reels</a>'); }
  const sync = () => reelsActive(location.hash === '#reels');
  addEventListener('hashchange', sync); sync();
  // חבילה 7: הנקודה הפעילה עוקבת אחרי הגלילה ברצועת התמונות (scroll לא מבעבע, לכן capture)
  root.addEventListener('scroll', e => {   // חישוב קל: משנים את ה-DOM רק כשהתמונה המוצגת מתחלפת
    const st = e.target; if (!st.classList || !st.classList.contains('reel-strip')) return;
    const n = +st.dataset.n || 1, k = Math.max(0, Math.min(n - 1, Math.round(Math.abs(st.scrollLeft) / (st.clientWidth || 1))));
    if ((st._k || 0) === k) return; st._k = k;
    st.setAttribute('aria-label', `תמונה ${k + 1} מתוך ${n}`);
    $$('.reel-dots i', st.closest('.reel')).forEach((d, j) => d.classList.toggle('on', j === k));
  }, { capture: true, passive: true });
  let p0 = null;
  root.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; RL.swiped = false; }, { passive: true });
  root.addEventListener('pointermove', e => { if (p0 && Math.abs(e.clientX - p0.x) > 10) RL.swiped = true; }, { passive: true });
  root.addEventListener('pointercancel', () => { RL.swiped = true; }, { passive: true });   // הדפדפן לקח את המגע לגלילה
  root.addEventListener('click', async e => {
    const t = e.target; RL.at = null;   // הגולש כבר פועל כאן: לא קופצים לריל אחר
    const cat = t.closest('[data-rl-cat]'); if (cat) { RL.cat = cat.dataset.rlCat; renderReels(); return; }
    if (t.closest('[data-rl-filter]')) { RL.open = !RL.open; renderReels(); return; }
    if (t.closest('[data-rl-clear]')) { Object.keys(RL.f[RL.cat]).forEach(k => { RL.f[RL.cat][k] = ''; }); RL.open = false; renderReels(); return; }
    const reel = t.closest('.reel'); if (!reel) return;
    if (reel.classList.contains('reel-ad')) {   // פרסומת: הקישור עובד כרגיל; כפתור הפעלה רק ב"הפחתת תנועה"
      const pb = t.closest('[data-rad-play]'), av = $('.rad-vid', reel);
      if (pb && av) { if (av.paused) adVid(av, true); else av.pause(); pb.innerHTML = `<i class="ti ${av.paused ? 'ti-player-play' : 'ti-player-pause'}"></i>`; pb.setAttribute('aria-label', av.paused ? 'הפעלת סרטון הפרסומת (בלי קול)' : 'עצירת סרטון הפרסומת'); }
      return;
    }
    const d = reelData(reel);
    if (t.closest('[data-rl-open]')) { if (d.p) { rlKeep(d.p.id); openProjectPage(d.p.id); }
      else if (d.car) openCar(d.car.id); else if (d.l) openListing(d.l.id); return; }
    if (t.closest('[data-rl-msg]')) { if (d.car) openCarLead(d.car, 'car'); else if (d.l) openDlg('contact', { l: d.l }); return; }
    if (t.closest('[data-rl-share]')) {
      const title = d.p ? d.p.name : d.car ? `${d.car.make} ${d.car.model}` : `${d.l.street}, ${d.l.city}`, url = location.origin + location.pathname + (d.p ? '?prj=' + encodeURIComponent(d.p.id) : d.car ? '?car=' + encodeURIComponent(d.car.id) : '?listing=' + encodeURIComponent(d.l.id));   // קישור למודעה עצמה
      try { if (navigator.share) await navigator.share({ title: title + ' | NexIL', url }); else { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } } catch (ex) { /* בוטל */ }
      return;
    }
    const snd = t.closest('[data-rl-sound]'); if (snd) {
      RL.sound = !RL.sound; $$('#reelFeed .reel-vid').forEach(v => { v.muted = !RL.sound; });
      $$('[data-rl-sound]', root).forEach(b => { b.setAttribute('aria-label', RL.sound ? 'השתקה' : 'הפעלת קול'); b.innerHTML = `<i class="ti ${RL.sound ? 'ti-volume' : 'ti-volume-off'}"></i>`; });
      return;
    }
    if (!RL.swiped && !t.closest('button,a,input,select,label')) { if (d.p) { rlKeep(d.p.id); openProjectPage(d.p.id); } else if (d.car)   // החלקה הצידה בין תמונות לא פותחת את המודעה
 openCar(d.car.id); else if (d.l) openListing(d.l.id); }
  });
  root.addEventListener('keydown', e => {
    const feed = $('#reelFeed'); if (!feed) return;
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('input,select,textarea')) {   // חיצים הצידה: התמונה הבאה/הקודמת בריל שעל המסך
      const cur = $$('.reel', feed).find(r => Math.abs(r.offsetTop - feed.scrollTop) < feed.clientHeight / 2), st = cur && $('.reel-strip', cur);
      if (st) { e.preventDefault(); st.scrollBy({ left: (e.key === 'ArrowLeft' ? 1 : -1) * st.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); }
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) return;
    e.preventDefault(); feed.scrollBy({ top: (e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : -1) * feed.clientHeight, behavior: reduce ? 'auto' : 'smooth' });
  });
  // מודעות משתמשים נטענות מהשרת אחרי ההתחלה: מרעננים אם ה-Reels פתוחים
  root.addEventListener('change', e => { if (e.target.name !== 'mode' || !e.target.closest('.rl-filt')) return; const fd = new FormData(e.target.form); Object.keys(RL.f.home).forEach(k => { RL.f.home[k] = String(fd.get(k) || '').trim(); }); renderReels(); });
  root.addEventListener('submit', e => { if (!e.target.closest('.rl-filt')) return; e.preventDefault(); const fd = new FormData(e.target); Object.keys(RL.f[RL.cat]).forEach(k => { RL.f[RL.cat][k] = String(fd.get(k) || '').trim(); }); RL.open = false; renderReels(); });
  const late = cat => {   // מי שכבר גלל נשאר על אותו ריל; מי שעוד בראשון רואה קודם את המודעות האמיתיות (בפרויקטים נשארים גם על הראשון)
    RL.got.add(cat); if (location.hash !== '#reels' || !REELS_OK() || RL.cat !== cat) return;
    const feed = $('#reelFeed'); let cur = feed && $$('.reel', feed).find(r => Math.abs(r.offsetTop - feed.scrollTop) < feed.clientHeight / 2);
    if (!RL.at && cur && (cat === 'prj' || cur.previousElementSibling)) { while (cur && !cur.dataset.rid) cur = cur.previousElementSibling; RL.at = cur ? cur.dataset.rid : null; }   // פרסומת: הריל שלפניה
    renderReels();
  };
  [['np:listings', 'home'], ['np:cars', 'car'], ['np:projects', 'prj']].forEach(([ev, cat]) => addEventListener(ev, () => late(cat)));
}
