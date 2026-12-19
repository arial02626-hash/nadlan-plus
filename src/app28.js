/* =====================================================================
   נדל״ן בחו״ל — גרסה 2 (בהשראת מבנה מדור חו״ל ביד2, בלי להעתיק תוכן, מספרים או מודעות)
   - לשוניות מדינה + "כרטיס מדינה" עם נתונים בולטים (טווחים להמחשה מ-AB ב-app8.js, מסומנים).
   - פרויקטים בחו״ל: אותה מערכת פרויקטים (app23.js) עם country/currency. יזם בוחר מדינה ומטבע; מנהל מאשר.
   - שער מטבע חי (הבנק המרכזי האירופי, דרך api.frankfurter.dev — חינם, בלי מפתח) + מחיר משוער בשקלים.
   - השוואת עד 3 מדינות, התראה על פרויקטים חדשים במדינה, כתבות חו״ל.
   פרויקטים לדוגמה מסומנים "דוגמה" ושמותיהם בדויים.
   ===================================================================== */
const SAMPLE_ABROAD = [
  { id: 'ab1', sample: true, prop_type: 'apartment', exp_yield: 5.5, country: 'CY', currency: 'EUR', name: 'פרויקט לדוגמה בלרנקה', city: 'לרנקה', hood: 'ליד הטיילת', company: 'יזם לדוגמה', delivery: 'סוף 2027',
    description: 'בניין בן 5 קומות, דירות 1–3 חדרים. פרויקט לדוגמה בלבד: השם, הנתונים והמחירים בדויים להמחשה.', photos: [imgURL(CONFIG.buildings[2].image, 900)] },
  { id: 'ab2', sample: true, prop_type: 'villa', exp_yield: 4.5, country: 'CY', currency: 'EUR', name: 'פרויקט לדוגמה בפאפוס', city: 'פאפוס', hood: 'גבעות', company: 'יזם לדוגמה', delivery: 'אמצע 2028',
    description: 'וילות ודירות גן. פרויקט לדוגמה בלבד: השם, הנתונים והמחירים בדויים להמחשה.', photos: [imgURL(LISTING_PHOTOS[5], 900)] },
  { id: 'ab3', sample: true, prop_type: 'studio', exp_yield: 5, country: 'GR', currency: 'EUR', name: 'פרויקט לדוגמה באתונה', city: 'אתונה', hood: 'מרכז', company: 'יזם לדוגמה', delivery: '2027',
    description: 'שיפוץ בניין לשימור לדירות קטנות להשכרה. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[2], 900)] },
  { id: 'ab4', sample: true, prop_type: 'apartment', exp_yield: 4, country: 'PT', currency: 'EUR', name: 'פרויקט לדוגמה בפורטו', city: 'פורטו', hood: 'ליד הנהר', company: 'יזם לדוגמה', delivery: 'סוף 2028',
    description: 'בניין חדש, 2–4 חדרים. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[4], 900)] },
  { id: 'ab5', sample: true, prop_type: 'studio', exp_yield: 7.5, country: 'GE', currency: 'USD', name: 'פרויקט לדוגמה בבטומי', city: 'בטומי', hood: 'קו ראשון לים', company: 'יזם לדוגמה', delivery: '2027',
    description: 'מגדל מגורים עם דירות סטודיו ו-2 חדרים. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[0], 900)] }
].map((p, i) => ({ ...p, units: sampleUnits(31 + i * 7, { CY: 3000, GR: 3200, PT: 4200, GE: 1500 }[p.country] || 3000).map(u => ({ ...u, building: u.building === 'B' ? 'B' : 'A', rooms: Math.max(1, u.rooms - 2), sqm: Math.round(u.sqm * .6), outdoor_sqm: Math.round(u.outdoor_sqm * .7), price: Math.round(u.price * .55 / 1000) * 1000 })) }));

PRJ.list.push(...SAMPLE_ABROAD);

const AB_EXTRA = {   // מה שלא היה ב-AB: שפה, מטבע, ומס רכישה בישראל (עובדה קבועה: לא חל על דירה בחו״ל)
  GR: { lang: 'יוונית', curc: 'EUR' }, CY: { lang: 'יוונית, אנגלית', curc: 'EUR' }, PT: { lang: 'פורטוגזית', curc: 'EUR' }, RO: { lang: 'רומנית', curc: 'EUR' },
  GE: { lang: 'גאורגית, רוסית', curc: 'USD' }, DE: { lang: 'גרמנית', curc: 'EUR' }, AE: { lang: 'ערבית, אנגלית', curc: 'AED' }, US: { lang: 'אנגלית', curc: 'USD' }
};
/* ----- חבילה 8: שורת מדינות עם תמונה. תמונות ברישיון חופשי בלבד (Wikimedia Commons), נטענות מהמקור (לא נשמרות באתר).
   הרישיון והצלם נבדקו מול עמוד הקובץ ב-Commons (17.12.2026); כל כתובת נבדקה: HTTP 200, image/jpeg. מוצגות מוקטנות וחתוכות לריבוע. ----- */
const WMC = 'https://upload.wikimedia.org/wikipedia/commons/thumb/';
const CC = { 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/' };
const AB_PHOTOS = {
  US: { url: WMC + '7/7a/View_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu_%28cropped%29.jpg/500px-View_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu_%28cropped%29.jpg', alt: 'קו הרקיע של ניו יורק ובניין האמפייר סטייט', author: 'Dllu', page: 'https://commons.wikimedia.org/wiki/File:View_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu_(cropped).jpg', license: 'CC BY-SA 4.0' },
  GR: { url: WMC + '2/2c/1029_Acropolis_of_Athens_in_Greece_at_night_Photo_by_Giles_Laurent.jpg/500px-1029_Acropolis_of_Athens_in_Greece_at_night_Photo_by_Giles_Laurent.jpg', alt: 'האקרופוליס באתונה בערב', author: 'Giles Laurent', page: 'https://commons.wikimedia.org/wiki/File:1029_Acropolis_of_Athens_in_Greece_at_night_Photo_by_Giles_Laurent.jpg', license: 'CC BY-SA 4.0' },
  CY: { url: WMC + 'c/cc/Skyscrapers_in_Limassol.jpg/500px-Skyscrapers_in_Limassol.jpg', alt: 'מגדלי מגורים על קו החוף בלימסול', author: 'Στέφανος Νικολάου', page: 'https://commons.wikimedia.org/wiki/File:Skyscrapers_in_Limassol.jpg', license: 'CC BY-SA 4.0' },
  PT: { url: WMC + 'e/e5/Puente_Don_Luis_I%2C_Oporto%2C_Portugal%2C_2012-05-09%2C_DD_13.JPG/500px-Puente_Don_Luis_I%2C_Oporto%2C_Portugal%2C_2012-05-09%2C_DD_13.JPG', alt: 'גשר דום לואיש מעל נהר הדורו בפורטו', author: 'Diego Delso', page: 'https://commons.wikimedia.org/wiki/File:Puente_Don_Luis_I,_Oporto,_Portugal,_2012-05-09,_DD_13.JPG', license: 'CC BY-SA 3.0' },
  AE: { url: WMC + '9/90/Burj_Khalifa_%28worlds_tallest_building%29_and_the_Dubai_skyline_%2825781049892%29.jpg/500px-Burj_Khalifa_%28worlds_tallest_building%29_and_the_Dubai_skyline_%2825781049892%29.jpg', alt: 'קו הרקיע של דובאי ובורג׳ ח׳ליפה בשקיעה', author: 'imran shahabuddin', page: 'https://commons.wikimedia.org/wiki/File:Burj_Khalifa_(worlds_tallest_building)_and_the_Dubai_skyline_(25781049892).jpg', license: 'CC BY 2.0' },
  GE: { url: WMC + '4/45/View_of_Tbilisi_from_Tabori_Church_2023-10-08-2.jpg/500px-View_of_Tbilisi_from_Tabori_Church_2023-10-08-2.jpg', alt: 'מבט על טביליסי ונהר המטקוורי', author: 'Alexey Komarov', page: 'https://commons.wikimedia.org/wiki/File:View_of_Tbilisi_from_Tabori_Church_2023-10-08-2.jpg', license: 'CC BY-SA 4.0' },
  RO: { url: WMC + '0/0b/Ateneo_Rumano%2C_Bucarest%2C_Ruman%C3%ADa%2C_2016-05-29%2C_DD_73.jpg/500px-Ateneo_Rumano%2C_Bucarest%2C_Ruman%C3%ADa%2C_2016-05-29%2C_DD_73.jpg', alt: 'האתנאום הרומני בבוקרשט', author: 'Diego Delso', page: 'https://commons.wikimedia.org/wiki/File:Ateneo_Rumano,_Bucarest,_Ruman%C3%ADa,_2016-05-29,_DD_73.jpg', license: 'CC BY-SA 4.0' },
  DE: { url: WMC + 'a/a6/Brandenburger_Tor_abends.jpg/500px-Brandenburger_Tor_abends.jpg', alt: 'שער ברנדנבורג בברלין בערב', author: 'Thomas Wolf', page: 'https://commons.wikimedia.org/wiki/File:Brandenburger_Tor_abends.jpg', license: 'CC BY-SA 3.0' }
};
const AB_SHORT = { US: 'ארה״ב', GR: 'יוון', CY: 'קפריסין', PT: 'פורטוגל', AE: 'דובאי', GE: 'גאורגיה', RO: 'רומניה', DE: 'גרמניה' };
const AB_ORDER = ['US', 'GR', 'CY', 'PT', 'AE', 'GE', 'RO', 'DE'];   // סדר השורה: קודם 6 המדינות שהבעלים ביקש
const ABX = { country: 'CY', cmp: [], rates: null, city: '', rooms: 0, min: 0, max: 0, pcur: 'local', type: '', yld: 0, adv: false };

/* ----- שער מטבע: ECB דרך api.frankfurter.dev (v2), נשמר ל-12 שעות. AED צמוד לדולר (3.6725) ----- */
async function loadRates() {
  try { const c = JSON.parse(localStorage.getItem('np_fx') || 'null'); if (c && Date.now() - c.t < 12 * 36e5) return (ABX.rates = c); } catch (e) { /* ignore */ }
  try {
    const r = await fetch('https://api.frankfurter.dev/v2/rates?base=EUR&quotes=ILS,USD,GBP'); if (!r.ok) throw new Error(r.status);
    const arr = await r.json(), q = k => (arr.find(x => x.quote === k) || {}).rate;   // [{date, base, quote, rate}]
    const eur = q('ILS'), usd = eur / q('USD'), gbp = q('GBP') ? eur / q('GBP') : null; if (!(eur > 0 && usd > 0)) throw new Error('bad rates');
    ABX.rates = { EUR: eur, USD: usd, AED: usd / 3.6725, GBP: gbp, date: arr[0].date, t: Date.now() };
    localStorage.setItem('np_fx', JSON.stringify(ABX.rates));
  } catch (e) { ABX.rates = null; }
  return ABX.rates;
}
const toILS = (cur, n) => ABX.rates && ABX.rates[cur] ? n * ABX.rates[cur] : null;
const rateNote = () => ABX.rates ? `שער יציג ${new Date(ABX.rates.date).toLocaleDateString(LOCALE)} (הבנק המרכזי האירופי). להמחשה — העסקה עצמה בשער של יום ההעברה.` : 'שער המטבע לא נטען כרגע.';

/* ----- לשוניות וכרטיס מדינה ----- */
const abProjects = code => (typeof PRJ !== 'undefined' ? PRJ.list : []).filter(p => p.country && p.country !== 'IL' && (!code || p.country === code));
const abSorted = () => AB.slice().sort((a, b) => (AB_ORDER.indexOf(a.code) + 1 || 99) - (AB_ORDER.indexOf(b.code) + 1 || 99));
function renderAbTabs() {   // חבילה 8: ריבוע לכל מדינה, שורה נגללת לרוחב (הצמדה), לשוניות עם חיצים במקלדת
  const host = $('#abTabs'); if (!host) return;
  host.classList.add('ab-tiles');
  host.innerHTML = abSorted().map(c => {
    const n = abProjects(c.code).length, on = ABX.country === c.code, ph = AB_PHOTOS[c.code];
    return `<button type="button" role="tab" class="ab-tile" data-abc="${c.code}" aria-selected="${on}" tabindex="${on ? 0 : -1}" aria-label="${escH((AB_SHORT[c.code] || c.name) + ', ' + (n ? (n === 1 ? 'פרויקט 1' : n + ' פרויקטים') : 'בקרוב'))}">
      <span class="abt-ph" aria-hidden="true"><span class="ab-code sm">${c.code}</span>${ph ? `<img src="${ph.url}" alt="" width="132" height="132" loading="lazy" decoding="async">` : ''}</span>
      <span class="abt-name">${AB_SHORT[c.code] || c.name}</span>${n ? `<b class="abt-n">${n === 1 ? 'פרויקט 1' : n + ' פרויקטים'}</b>` : '<small class="abt-soon">בקרוב</small>'}</button>`;
  }).join('');
  $$('img', host).forEach(im => im.addEventListener('error', () => { im.hidden = true; }, { once: true }));   // מקור לא זמין: נשאר ריבוע עם קוד המדינה
  let cr = $('#abCredits');
  if (!cr) { host.insertAdjacentHTML('afterend', '<p class="ab-credits" id="abCredits"></p>'); cr = $('#abCredits'); }
  cr.innerHTML = 'צילומים (Wikimedia Commons, מוקטנים וחתוכים לריבוע): ' + abSorted().filter(c => AB_PHOTOS[c.code]).map(c => { const ph = AB_PHOTOS[c.code];
    return `<span class="abc-i">${AB_SHORT[c.code] || c.name}: <bdi dir="ltr"><a href="${ph.page}" target="_blank" rel="noopener">${escH(ph.author)}</a>, <a href="${CC[ph.license]}" target="_blank" rel="noopener">${ph.license}</a></bdi></span>`; }).join(' · ');
}
function renderAbHero() {
  const host = $('#abHero'); if (!host) return;
  const c = AB.find(x => x.code === ABX.country), x = AB_EXTRA[c.code] || {}, r = ABX.rates && ABX.rates[x.curc];
  const n = abProjects(c.code).length;
  host.innerHTML = `<div class="ab-hero">
    <div class="abh-top"><div><p class="eyebrow">${c.name} · ${c.where}</p><h2>${c.name}: ${LANG === 'he' ? `${c.goals.includes('yield') ? 'השקעה ' : ''}${c.goals.includes('holiday') ? 'ונופש ' : ''}${c.goals.includes('move') ? 'ומעבר לגור' : ''}`.replace(/ $/, '') : new Intl.ListFormat(LOCALE, { type: 'conjunction' }).format([['yield', 'השקעה'], ['holiday', 'נופש'], ['move', 'מעבר לגור']].filter(([g]) => c.goals.includes(g)).map(([, t]) => LANG === 'en' ? I18N.tr(t).toLowerCase() : I18N.tr(t)))}` + `</h2></div>
      ${n ? `<a class="btn btn-primary" href="#abProjects"><i class="ti ti-building"></i>${n} פרויקטים</a>` : `<button type="button" class="btn btn-primary" data-ab-wait="${c.code}"><i class="ti ti-bell-plus"></i>עדכנו אותי על פרויקטים</button>`}</div>
    <div class="abh-kpis">
      ${DEMO_MODE ? `<div><b class="num">${c.cur}${c.budget[0]}K+</b><span>תקציב כניסה</span><small>המחשה</small></div>
      <div><b class="num">${c.yld}</b><span>תשואה ברוטו משכירות</span><small>המחשה</small></div>` : ''}
      <div><b>${c.fly}</b><span>זמן טיסה מתל אביב</span><small>טיסה ישירה, בערך</small></div>
      <div><b class="num">0%</b><span>מס רכישה בישראל</span><small>מס רכישה הישראלי לא חל על דירה בחו״ל. במדינה עצמה יש מסים ועלויות משלה.</small></div>
      <div><b class="num">${r ? '₪' + r.toFixed(2) : '—'}</b><span>1 ${x.curc} בשקלים</span><small>${ABX.rates ? 'שער יציג היום' : 'לא נטען'}</small></div>
    </div>
    <p class="sm">שפה: ${x.lang || '—'} · רמת מורכבות: ${'●'.repeat(c.cx)}${'○'.repeat(3 - c.cx)}${DEMO_MODE ? ' · <span>הטווחים להמחשה בלבד ומשתנים לפי עיר, פרויקט ומועד.</span>' : ''} מסים במדינה ובישראל — רק מול עורך דין ורואה חשבון.</p></div>`;
}

/* ----- פרויקטים בחו״ל ----- */
const convAmt = (from, n, to) => {   // המרה בין מטבעות דרך השקל (שער יציג). null כשאין שער
  from = from || 'ILS'; if (from === to) return n;
  const ils = from === 'ILS' ? n : toILS(from, n); if (ils == null) return null;
  return to === 'ILS' ? ils : (ABX.rates && ABX.rates[to] ? ils / ABX.rates[to] : null);
};
const abFCur = () => ABX.pcur === 'ILS' && ABX.rates ? 'ILS' : ((AB_EXTRA[ABX.country] || {}).curc || 'EUR');   // מטבע סינון המחיר
const abAdvCount = () => (ABX.min || ABX.max ? 1 : 0) + (ABX.type ? 1 : 0) + (ABX.yld ? 1 : 0) + (ABX.rooms ? 1 : 0);
const abTypeOk = p => !ABX.type || p.prop_type === ABX.type || p.prop_type === 'mixed';
function abPriceOk(p) {
  if (!ABX.min && !ABX.max) return true;
  const fc = abFCur();
  if (convAmt(p.currency, 1, fc) == null) return true;   // אין שער למטבע של הפרויקט: לא מסתירים אותו בגלל המחיר
  return p.units.some(u => { if (u.status === 'sold' || !u.price) return false; const v = convAmt(p.currency, u.price, fc); return v != null && (!ABX.min || v >= ABX.min) && (!ABX.max || v <= ABX.max); });
}
function abCardHTML(p) {
  const av = p.units.filter(u => u.status !== 'sold' && u.price), min = av.length ? Math.min(...av.map(u => u.price)) : 0;
  const rooms = p.units.map(u => +u.rooms).filter(Boolean), sqm = p.units.map(u => u.sqm).filter(Boolean), floors = Math.max(0, ...p.units.map(u => u.floor || 0)) + 1;
  const rng = a => a.length ? (Math.min(...a) === Math.max(...a) ? Math.min(...a) : `${Math.min(...a)}–${Math.max(...a)}`) : '—';
  const ils = min && p.currency !== 'ILS' ? toILS(p.currency, min) : null, cn = (AB.find(c => c.code === p.country) || {}).name || '';
  const tn = p.prop_type && typeof prjTypeName === 'function' ? prjTypeName(p.prop_type) : '', ey = p.exp_yield != null && p.exp_yield !== '' ? +p.exp_yield : null;
  return `<article class="card ab-prj${p.premium ? ' prem' : ''}" data-abp="${escH(p.id)}" tabindex="0" role="button" aria-label="${escH(p.name)}, ${escH(p.city)}">
    <div class="prj-ph">${p.photos && p.photos[0] ? phImg(p.photos[0], "card") : '<i class="ti ti-building-skyscraper"></i>'}${p.sample ? '<span class="rl-chip dark">דוגמה</span>' : ''}${p.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}</div>
    <div class="prj-body">${min ? `<div class="abp-from"><small>החל מ-</small><b class="num">${moneyIn(p.currency, min)}</b>${ils ? `<small class="num">≈ ${short(Math.round(ils / 1000) * 1000)}</small>` : ''}</div>` : ''}
      <small class="abp-dev">${escH(p.company || '')}</small><h3>${escH(p.name)}</h3><p class="where"><i class="ti ti-map-pin"></i>${escH(p.city)}, ${cn}</p>
      <div class="abp-facts">${tn ? `<span><i class="ti ti-home"></i>${escH(tn)}</span>` : ''}<span><i class="ti ti-bed"></i>${rng(rooms)} חד׳</span><span><i class="ti ti-stairs"></i>${floors} קומות</span><span><i class="ti ti-ruler-2"></i>${rng(sqm)} מ״ר</span>${p.delivery ? `<span><i class="ti ti-calendar"></i>${escH(p.delivery)}</span>` : ''}</div>
      ${ey != null ? `<p class="abp-yld"><i class="ti ti-chart-line"></i>תשואה צפויה לפי היזם: <b>${pctTxt(ey)}</b>${p.sample ? ' <small>(דוגמה)</small>' : ''}</p>` : ''}</div></article>`;
}
function abAdvHTML() {
  const cur = (AB_EXTRA[ABX.country] || {}).curc || 'EUR', fc = abFCur(), mult = { AED: 4 }[cur] || 1;
  const steps = fc === 'ILS' ? [200000, 400000, 600000, 800000, 1000000, 1500000, 2000000, 3000000] : [50000, 100000, 150000, 200000, 300000, 500000, 750000, 1000000].map(v => v * mult);
  const opts = (cv, any) => `<option value="0">${any}</option>` + steps.map(v => `<option value="${v}"${cv === v ? ' selected' : ''}>${moneyIn(fc, v)}</option>`).join('');
  const types = typeof PRJ_TYPES !== 'undefined' ? PRJ_TYPES.filter(t => t[0] !== 'mixed') : [];
  return `<div class="adv-panel ab-adv" id="abAdv">
    <div class="adv-grid">
      <div class="adv-f"><span>מחיר דירה</span><div class="adv-pair"><select id="abxMin" aria-label="מחיר מ-">${opts(ABX.min, 'מ-')}</select><select id="abxMax" aria-label="מחיר עד">${opts(ABX.max, 'עד')}</select></div></div>
      <div class="adv-f"><span>מטבע המחיר</span><div class="ab-cur" role="group" aria-label="מטבע לסינון המחיר">
        <button type="button" data-abx-cur="local" aria-pressed="${fc !== 'ILS'}">${cur} ${curSym(cur).trim()}</button><button type="button" data-abx-cur="ILS" aria-pressed="${fc === 'ILS'}"${ABX.rates ? '' : ' disabled title="שער המטבע לא נטען"'}>₪ שקלים</button></div></div>
      <label class="adv-f"><span>סוג נכס</span><select id="abxType"><option value="">הכול</option>${types.map(([k, t]) => `<option value="${k}"${ABX.type === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="adv-f"><span>תשואה צפויה לפי היזם</span><select id="abxYld"><option value="0">הכול</option>${[3, 4, 5, 6, 7, 8].map(v => `<option value="${v}"${ABX.yld === v ? ' selected' : ''}>מ-${v}% ומעלה</option>`).join('')}</select></label>
      <label class="adv-f"><span>חדרים</span><select id="abxRooms"><option value="0">הכול</option>${[1, 2, 3, 4].map(v => `<option value="${v}"${ABX.rooms === v ? ' selected' : ''}>${v}+</option>`).join('')}</select></label>
    </div>
    <p class="sm">${fc === 'ILS' ? 'הסינון בשקלים לפי השער היציג (להמחשה).' : 'הסינון במטבע המקומי.'} התשואה היא מה שהיזם מצהיר, לא בדיקה שלנו.</p>
    <div class="adv-acts"><button type="button" class="btn btn-line" data-abx-clear><i class="ti ti-x"></i>ניקוי הסינון המתקדם</button><button type="button" class="btn btn-primary" data-abx-adv>הצגת התוצאות</button></div></div>`;
}
function renderAbProjects() {
  const host = $('#abProjects'); if (!host) return;
  const all = abProjects(ABX.country), cities = [...new Set(all.map(p => p.city))];
  const list = all.filter(p => (!ABX.city || p.city === ABX.city) && abPriceOk(p) && (!ABX.rooms || p.units.some(u => +u.rooms >= ABX.rooms)) && abTypeOk(p) && (!ABX.yld || (p.exp_yield != null && +p.exp_yield >= ABX.yld)));
  const c = AB.find(x => x.code === ABX.country), n = abAdvCount();
  host.innerHTML = `<div class="sec-head"><div><h2>פרויקטים ב${c.name}</h2><p class="lead">יזמים מפרסמים, אנחנו בודקים לפני שעולה. מחירים במטבע המקומי, ובשקלים לפי השער היציג.</p></div></div>
    ${all.length ? `<div class="car-bar">
      <label class="y-sel"><span>מדינה</span><select id="abxCountry">${abSorted().map(x => `<option value="${x.code}"${x.code === ABX.country ? ' selected' : ''}>${x.name}</option>`).join('')}</select></label>
      <label class="y-sel"><span>עיר</span><select id="abxCity"><option value="">הכול</option>${cities.map(x => `<option${ABX.city === x ? ' selected' : ''}>${escH(x)}</option>`).join('')}</select></label>
      <button type="button" class="tool-chip adv-btn${n ? ' on' : ''}" data-abx-adv aria-expanded="${ABX.adv}" aria-controls="abAdv"><i class="ti ti-adjustments-alt"></i>סינון מתקדם<b class="adv-n"${n ? '' : ' hidden'}>${n || ''}</b></button>
      <span class="car-count" aria-live="polite">${list.length === 1 ? 'פרויקט 1' : list.length + ' פרויקטים'}</span></div>
      ${ABX.adv ? abAdvHTML() : ''}
      <div class="prj-grid">${list.map(abCardHTML).join('') || '<p class="empty">אין פרויקטים שמתאימים לסינון.</p>'}</div>
      <p class="sm">${rateNote()}</p>`
    : `<div class="acc-empty panel"><i class="ti ti-building-community"></i><p>עוד אין פרויקטים ב${c.name}. רוצים לשמוע כשיעלה פרויקט ראשון?</p><button type="button" class="btn btn-primary" data-ab-wait="${c.code}"><i class="ti ti-bell-plus"></i>עדכנו אותי</button></div>`}
    <div class="ab-dev-cta"><div><b><i class="ti ti-building-plus"></i>יזם או משווק בחו״ל?</b><span>מפרסמים פרויקט עם טבלת דירות, מצב בזמן אמת ושליחה בוואטסאפ — כמו פרויקטים בישראל.</span></div><div class="ab-dev-btns"><button type="button" class="btn btn-line" data-prj-publish-ab>פרסום פרויקט</button><button type="button" class="btn btn-line" data-prj-quote>הצעת מחיר לפרסום</button></div></div>`;
}

/* ----- השוואת מדינות (עד 3) ----- */
function renderAbCmpBar() {
  const bar = $('#abCmpBar'); if (!bar) return;
  bar.hidden = !ABX.cmp.length;
  bar.innerHTML = `<span>${ABX.cmp.map(k => AB.find(c => c.code === k).name).join(' · ')}</span><button type="button" class="btn btn-primary" data-abcmp-go ${ABX.cmp.length < 2 ? 'disabled' : ''}><i class="ti ti-columns"></i>השוואה</button><button type="button" class="btn btn-ghost" data-abcmp-clear>ניקוי</button>`;
  $$('[data-abcmp]').forEach(b => { const on = ABX.cmp.includes(b.dataset.abcmp); b.setAttribute('aria-pressed', on); b.innerHTML = `<i class="ti ${on ? 'ti-check' : 'ti-plus'}"></i>${on ? 'בהשוואה' : 'להשוואה'}`; });
}
function openAbCompare() {
  const cs = ABX.cmp.map(k => AB.find(c => c.code === k));
  const rows = [['אזורים', c => c.where], ...(DEMO_MODE ? [['תקציב כניסה (המחשה)', c => `${c.cur}${c.budget[0]}K–${c.budget[1]}K`], ['תשואה ברוטו (המחשה)', c => c.yld]] : []), ['טיסה', c => c.fly], ['שפה', c => (AB_EXTRA[c.code] || {}).lang || '—'],
    ['מטבע', c => (AB_EXTRA[c.code] || {}).curc || '—'], ['מורכבות', c => '●'.repeat(c.cx) + '○'.repeat(3 - c.cx)], ['מתאים ל', c => c.goals.map(g => ({ yield: 'תשואה', holiday: 'נופש', move: 'מעבר' })[g]).join(', ')],
    ['יתרונות', c => c.pros.join(' · ')], ['חסרונות', c => c.cons.join(' · ')], ['פרויקטים באתר', c => abProjects(c.code).length || 'בקרוב']];
  openDlg('html', { wide: true, html: `<h3 id="dlgTitle">השוואת מדינות</h3><div class="cp-wrap"><table class="ucmp-table ab-cmp"><thead><tr><th></th>${cs.map(c => `<th>${c.name}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([t, f]) => `<tr><th>${t}</th>${cs.map(c => `<td>${escH(String(f(c)))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="sm">הטווחים להמחשה בלבד, לא נתוני שוק מאומתים.</p>` });
}

function abSetCountry(code) {   // מחליפים מדינה: עיר ומחיר מתאפסים (מטבע אחר), סוג/תשואה/חדרים נשארים
  if (!AB.some(c => c.code === code)) return;
  ABX.country = code; ABX.city = ''; ABX.min = 0; ABX.max = 0; renderAbroadV2(); syncAbCalc();
}
function renderAbroadV2() { renderAbTabs(); renderAbHero(); renderAbProjects(); }
function initAbroadV2() {
  if (!$('#abTabs')) return;
  // כפתור "להשוואה" על כל כרטיס מדינה קיים (app8.js מצייר אותם)
  const addCmp = () => { $$('#abGrid .ab').forEach(card => { if ($('[data-abcmp]', card)) return; const code = $('[data-ab]', card)?.dataset.ab; if (code) card.insertAdjacentHTML('beforeend', `<button type="button" class="tl ab-cmp-btn" data-abcmp="${code}"></button>`); }); renderAbCmpBar(); };
  new MutationObserver(addCmp).observe($('#abGrid'), { childList: true }); addCmp();
  $('#abroad').addEventListener('click', e => {
    const t = e.target;
    const tab = t.closest('[data-abc]'); if (tab) { abSetCountry(tab.dataset.abc); $(`#abTabs [data-abc="${ABX.country}"]`)?.focus({ preventScroll: true }); return; }
    const ab = t.closest('[data-abx-adv]'); if (ab) { ABX.adv = !ABX.adv; renderAbProjects(); $(ABX.adv ? '#abxMin' : '[data-abx-adv]')?.focus({ preventScroll: true }); return; }
    const ac = t.closest('[data-abx-cur]'); if (ac) { const v = ac.dataset.abxCur; if ((v === 'ILS') !== (abFCur() === 'ILS')) { ABX.pcur = v; ABX.min = 0; ABX.max = 0; renderAbProjects(); $(`[data-abx-cur="${v}"]`)?.focus(); } return; }
    if (t.closest('[data-abx-clear]')) { Object.assign(ABX, { min: 0, max: 0, type: '', yld: 0, rooms: 0 }); renderAbProjects(); $('#abxMin')?.focus(); return; }
    const p = t.closest('[data-abp]'); if (p) { PRJ.cur = p.dataset.abp; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; goTo('projects'); renderProjects(); scrollTo(0, 0); return; }
    const w = t.closest('[data-ab-wait]'); if (w) { openDlg('waitlist'); setTimeout(() => { const f = $('#leadForm'), c = AB.find(x => x.code === w.dataset.abWait); const inp = f && f.querySelector('[name=country]'); if (inp) inp.value = c.name; }, 60); return; }
    if (t.closest('[data-prj-publish-ab]')) { if (typeof startProjectPublish === 'function') startProjectPublish(); return; }
    const cb = t.closest('[data-abcmp]'); if (cb) { const k = cb.dataset.abcmp, i = ABX.cmp.indexOf(k); if (i >= 0) ABX.cmp.splice(i, 1); else if (ABX.cmp.length >= 3) toast('אפשר להשוות עד 3 מדינות'); else ABX.cmp.push(k); renderAbCmpBar(); return; }
    if (t.closest('[data-abcmp-go]')) { openAbCompare(); return; }
    if (t.closest('[data-abcmp-clear]')) { ABX.cmp = []; renderAbCmpBar(); }
  });
  $('#abroad').addEventListener('change', e => {
    if (e.target.id === 'abxCity') { ABX.city = e.target.value; renderAbProjects(); $('#abxCity')?.focus(); }
    const id = e.target.id, keep = () => $('#' + id)?.focus();
    if (id === 'abxCountry') { abSetCountry(e.target.value); $('#abxCountry')?.focus(); return; }
    if (id === 'abxMin') { ABX.min = +e.target.value; renderAbProjects(); keep(); }
    if (id === 'abxMax') { ABX.max = +e.target.value; renderAbProjects(); keep(); }
    if (id === 'abxRooms') { ABX.rooms = +e.target.value; renderAbProjects(); keep(); }
    if (id === 'abxType') { ABX.type = e.target.value; renderAbProjects(); keep(); }
    if (id === 'abxYld') { ABX.yld = +e.target.value; renderAbProjects(); keep(); }
  });
  $('#abroad').addEventListener('keydown', e => {   // לשוניות המדינות: חיצים / Home / End (ב-RTL ימינה = הקודם)
    const tb = e.target.closest('#abTabs [data-abc]');
    if (tb && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault(); const bs = $$('#abTabs [data-abc]'), i = bs.indexOf(tb), rtl = getComputedStyle(tb).direction === 'rtl';
      const k = e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + ((e.key === 'ArrowLeft') === rtl ? 1 : -1) + bs.length) % bs.length;
      abSetCountry(bs[k].dataset.abc); const nb = $(`#abTabs [data-abc="${bs[k].dataset.abc}"]`); nb?.focus(); nb?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); return;
    }
  });
  $('#abroad').addEventListener('keydown', e => { const p = e.target.closest('[data-abp]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); } });
  addEventListener('np:projects', renderAbroadV2);
  // מחשבון התשואה: שער חי ומטבע לפי המדינה
  $('#axCur')?.addEventListener('change', () => { const r = ABX.rates && ABX.rates[$('#axCur').value]; if (r) { $('#axRate').value = r.toFixed(2); $('#axRate').dispatchEvent(new Event('input', { bubbles: true })); } });
  renderAbroadV2();
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); loadRates().then(() => { renderAbroadV2(); syncAbCalc(); }); } });
  io.observe($('#abroad'));
}
function syncAbCalc() {   // מטבע ושער במחשבון לפי המדינה שנבחרה
  const curc = (AB_EXTRA[ABX.country] || {}).curc, sel = $('#axCur'); if (!sel || !curc || ![...sel.options].some(o => o.value === curc)) return;
  sel.value = curc; const r = ABX.rates && ABX.rates[curc]; if (r) $('#axRate').value = r.toFixed(2);
  const lab = $('#axRate')?.closest('label')?.querySelector('span'); if (lab && ABX.rates) lab.textContent = 'שער המטבע בשקלים (נטען אוטומטית, אפשר לשנות)';
  $('#axRate')?.dispatchEvent(new Event('input', { bubbles: true }));
}
