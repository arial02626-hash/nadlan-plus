/* =====================================================================
   מדור רכב (#cars): רכבים למכירה, מחירון, מימון וכתבות רכב
   - כל הרכבים והמחירים כאן הם דוגמאות (מסומנים "דוגמה"). אין העתקה מיד2 / לוי יצחק וכד'.
   - מחירון: טבלה לדוגמה + הערכה גסה, וקישור למחירון הרשמי והחינמי של משרד התחבורה.
   - בדיקת רכב לפי מספר רישוי: נתונים אמיתיים ממאגר הרכב הפתוח של משרד התחבורה ב-data.gov.il.
   - מימון: מחשבון הלוואה (שפיצר + בלון). הריבית מוזנת בידי הגולש — לא מציגים כאן ריבית בנק ישראל/פריים.
   - תמונות: איורי רכב שמצוירים בקוד (בלי קבצים ובלי רישיונות), צבע לפי רכב.
   ===================================================================== */
VIEWS.cars = 'רכב';
const CAR_BODY = { family: 'משפחתי', suv: 'ג׳יפון / SUV', small: 'קטן', ev: 'חשמלי', van: 'מסחרי' };
const CAR_LISTINGS = [   // דוגמה בלבד: יצרנים ודגמים נפוצים, מחירים ומספרים מומצאים להמחשה
  { id: 'c1', make: 'טויוטה', model: 'קורולה היברידית', year: 2022, hand: 1, km: 38000, price: 118000, city: 'תל אביב', body: 'family', fuel: 'היברידי', gear: 'אוטומט', color: '#C9CED6', days: 0, premium: 1 },
  { id: 'c2', make: 'יונדאי', model: 'טוסון', year: 2021, hand: 2, km: 64000, price: 129000, city: 'ראשון לציון', body: 'suv', fuel: 'בנזין', gear: 'אוטומט', color: '#2F3A4A', days: 1, premium: 1 },
  { id: 'c3', make: 'קיה', model: 'פיקנטו', year: 2020, hand: 2, km: 71000, price: 52000, city: 'חיפה', body: 'small', fuel: 'בנזין', gear: 'אוטומט', color: '#B5413A', days: 2 },
  { id: 'c4', make: 'טסלה', model: 'Model 3', year: 2023, hand: 1, km: 22000, price: 159000, city: 'הרצליה', body: 'ev', fuel: 'חשמלי', gear: 'אוטומט', color: '#F2F2F0', days: 0, premium: 1 },
  { id: 'c5', make: 'סקודה', model: 'אוקטביה', year: 2019, hand: 3, km: 112000, price: 74000, city: 'פתח תקווה', body: 'family', fuel: 'בנזין', gear: 'אוטומט', color: '#55606E', days: 4 },
  { id: 'c6', make: 'מאזדה', model: 'CX-5', year: 2022, hand: 1, km: 41000, price: 149000, city: 'מודיעין', body: 'suv', fuel: 'בנזין', gear: 'אוטומט', color: '#7A1F2B', days: 3 },
  { id: 'c7', make: 'BYD', model: 'Atto 3', year: 2024, hand: 1, km: 9000, price: 142000, city: 'רמת גן', body: 'ev', fuel: 'חשמלי', gear: 'אוטומט', color: '#3D6E8C', days: 1 },
  { id: 'c8', make: 'סוזוקי', model: 'סוויפט', year: 2021, hand: 1, km: 47000, price: 66000, city: 'באר שבע', body: 'small', fuel: 'בנזין', gear: 'אוטומט', color: '#E2B33C', days: 6 },
  { id: 'c9', make: 'פורד', model: 'טרנזיט', year: 2020, hand: 2, km: 138000, price: 98000, city: 'אשדוד', body: 'van', fuel: 'דיזל', gear: 'ידני', color: '#E9ECEF', days: 9 },
  { id: 'c10', make: 'קיה', model: 'ספורטאז׳', year: 2019, hand: 3, km: 96000, price: 84000, city: 'נתניה', body: 'suv', fuel: 'בנזין', gear: 'אוטומט', color: '#F4F4F2', days: 12 },
  { id: 'c11', make: 'יונדאי', model: 'איוניק 5', year: 2023, hand: 1, km: 18000, price: 189000, city: 'ירושלים', body: 'ev', fuel: 'חשמלי', gear: 'אוטומט', color: '#8C9A8A', days: 2 },
  { id: 'c12', make: 'טויוטה', model: 'יאריס', year: 2018, hand: 2, km: 89000, price: 58000, city: 'כפר סבא', body: 'small', fuel: 'בנזין', gear: 'אוטומט', color: '#1F4E8C', days: 18 }
];
// מחירון לדוגמה: טווח מחירים משוער לפי דגם ושנה. דוגמה בלבד — לא מחירון אמיתי
const CAR_PRICES = [
  ['טויוטה', 'קורולה', 'משפחתי', [[2024, 142, 152], [2022, 112, 124], [2020, 92, 102], [2018, 74, 82]]],
  ['יונדאי', 'טוסון', 'ג׳יפון / SUV', [[2024, 168, 182], [2022, 136, 148], [2020, 112, 122], [2018, 88, 96]]],
  ['קיה', 'פיקנטו', 'קטן', [[2024, 82, 88], [2022, 66, 72], [2020, 52, 58], [2018, 40, 46]]],
  ['סקודה', 'אוקטביה', 'משפחתי', [[2024, 148, 160], [2022, 116, 126], [2020, 92, 100], [2018, 70, 78]]],
  ['מאזדה', 'CX-5', 'ג׳יפון / SUV', [[2024, 182, 196], [2022, 146, 158], [2020, 118, 128], [2018, 92, 100]]],
  ['טסלה', 'Model 3', 'חשמלי', [[2024, 178, 192], [2022, 140, 152], [2020, 112, 124], [2018, 0, 0]]],
  ['סוזוקי', 'סוויפט', 'קטן', [[2024, 92, 98], [2022, 72, 78], [2020, 58, 64], [2018, 46, 52]]]
];
const CAR = { body: 'all', q: '', max: 0, sort: 'new', tab: 'buy' };
const kmF = n => nf.format(n) + ' ק״מ';
const handTxt = h => ['חדש', 'יד ראשונה', 'יד שנייה', 'יד שלישית', 'יד רביעית'][h] || `יד ${h}`;

/* ----- איור רכב (צד), לפי סוג מרכב וצבע ----- */
function carArt(c, big, k = '') {   // k: אותו רכב בשני מקומות בדף (דף הבית והמדור) — מזהה נפרד לצבע
  const body = {
    small: 'M38 118 C40 96 58 92 74 90 L112 66 C122 60 132 58 150 58 L214 58 C232 58 244 66 256 80 L276 98 C292 100 302 108 302 120 L302 132 L38 132 Z',
    family: 'M24 120 C26 104 44 98 66 96 L110 70 C120 64 134 60 154 60 L222 60 C240 60 252 66 266 78 L292 98 C312 100 326 108 326 122 L326 134 L24 134 Z',
    suv: 'M26 122 L28 98 C30 88 40 84 54 82 L92 58 C100 52 112 50 128 50 L246 50 C258 50 266 56 272 66 L288 86 C308 88 322 96 322 110 L322 134 L26 134 Z',
    ev: 'M24 122 C26 106 44 100 66 98 L118 68 C130 62 144 58 166 58 L220 58 C238 58 254 66 270 80 L296 100 C314 102 326 110 326 124 L326 134 L24 134 Z',
    van: 'M24 134 L24 60 C24 48 32 40 46 40 L236 40 C252 40 262 48 270 60 L300 96 C316 98 326 106 326 120 L326 134 Z'
  }[c.body] || '';
  const win = {
    small: 'M118 72 L150 64 L184 64 L184 90 L96 90 Z M192 64 L216 64 C228 64 238 70 246 80 L254 90 L192 90 Z',
    family: 'M118 74 L154 66 L190 66 L190 94 L94 94 Z M198 66 L222 66 C236 66 246 72 256 82 L266 94 L198 94 Z',
    suv: 'M102 62 L130 56 L178 56 L178 84 L80 84 Z M186 56 L244 56 C254 56 260 62 266 70 L276 84 L186 84 Z',
    ev: 'M124 72 L166 64 L196 64 L196 96 L100 96 Z M204 64 L220 64 C236 64 250 72 262 84 L272 96 L204 96 Z',
    van: 'M236 48 C248 48 256 54 262 62 L286 92 L236 92 Z'
  }[c.body] || '';
  const light = c.color && /^#[EF]/i.test(c.color), id = 'cg' + k + c.id + (big ? 'b' : '');
  return `<svg class="car-svg" viewBox="0 0 350 170" role="img" aria-label="איור להמחשה: ${escH(c.make)} ${escH(c.model)}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.color}"/><stop offset="1" stop-color="${c.color}" stop-opacity=".78"/></linearGradient></defs>
    <ellipse cx="175" cy="150" rx="150" ry="9" style="fill:rgb(var(--ink-rgb) / .14)"/>
    <path d="${body}" fill="url(#${id})" style="stroke:rgb(var(--ink-rgb) / ${light ? '.28' : '.12'});stroke-width:1.5"/>
    <path d="${win}" style="fill:rgb(var(--night-rgb) / .72)"/>
    <rect x="300" y="108" width="20" height="7" rx="3" style="fill:var(--sun)"/><rect x="28" y="110" width="14" height="6" rx="3" style="fill:var(--danger)"/>
    ${[[92, 136], [262, 136]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" style="fill:var(--night)"/><circle cx="${x}" cy="${y}" r="11" style="fill:var(--line)"/><circle cx="${x}" cy="${y}" r="4" style="fill:var(--night-3)"/>`).join('')}
    ${c.body === 'ev' ? '<path d="M178 104 l-8 14 h8 l-4 12 l12 -16 h-8 l4 -10 z" style="fill:var(--sun)"/>' : ''}
  </svg>`;
}
function carCardHTML(c) {
  const [lab, hot] = dateLabel(c.days);
  return `<article class="card car-card${c.premium ? ' prem' : ''}" data-car="${c.id}" tabindex="0" role="button" aria-label="${escH(c.make)} ${escH(c.model)} ${c.year} — ${fmtPrice(c.price)}">
    <div class="car-art${c.photos && c.photos.length ? ' has-ph' : ''}">${c.photos && c.photos.length ? phImg(c.photos[0], 'card') : carArt(c)}<span class="badge ${hot ? 'hot' : ''}">${hot ? '<i class="ti ti-bolt"></i>' : ''}${lab}</span>${c.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}${c.photos && c.photos.length ? '' : '<span class="car-ill">איור להמחשה</span>'}${shrBtn('c', c.id, 'shr car-shr')}</div>
    <div class="car-body"><h3>${escH(c.make)} ${escH(c.model)}</h3>
      <div class="car-facts"><span>${c.year}</span><span>${handTxt(c.hand)}</span><span>${kmF(c.km)}</span></div>
      <div class="car-foot"><b class="num">${fmtPrice(c.price)}</b><small>${escH(c.city)} · ${escH(c.fuel)}</small></div></div></article>`;
}
function carList() {
  const q = CAR.q.trim();
  const l = CAR_LISTINGS.filter(c => (CAR.body === 'all' || c.body === CAR.body) && (!CAR.max || c.price <= CAR.max) && (!q || (c.make + ' ' + c.model + ' ' + c.city).includes(q)) && (typeof advCarOk !== 'function' || advCarOk(c)));
  const s = { new: (a, b) => a.days - b.days, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, km: (a, b) => a.km - b.km, year: (a, b) => b.year - a.year }[CAR.sort];
  return l.sort((a, b) => (CAR.sort === 'new' ? (b.premium || 0) - (a.premium || 0) : 0) || s(a, b));
}
function renderCars() {
  const g = $('#carGrid'); if (!g) return;
  const l = carList(); $('#carCount').textContent = `${l.length} רכבים`;
  g.innerHTML = l.length ? l.map(carCardHTML).join('') : '<p class="empty">לא נמצאו רכבים. נסו לשנות את הסינון.</p>';
}
function carGallery(c) {   // תמונות אמיתיות של מודעת משתמש, או איור לרכב לדוגמה
  if (!(c.photos && c.photos.length)) return `<div class="car-dlg-art">${carArt(c, true)}<span class="car-ill">${c.user ? 'איור להמחשה — המפרסם לא הוסיף תמונות' : 'איור להמחשה · רכב לדוגמה'}</span></div>`;
  return `<div class="car-gal"><img class="car-gal-main" src="${escH(c.photos[0])}" alt="${escH(c.make)} ${escH(c.model)}" decoding="async" fetchpriority="high">
    ${c.photos.length > 1 ? `<div class="car-gal-th">${c.photos.map((p, i) => `<button type="button" data-car-ph="${i}" aria-label="תמונה ${i + 1}"${i === 0 ? ' aria-current="true"' : ''} data-full="${escH(p)}"><img src="${escH(phUrl(p, 400))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}${vidHTML(c)}</div>`;
}
function openCar(id) {
  const c = CAR_LISTINGS.find(x => x.id === id); if (!c) return;
  openDlg('html', { wide: true, ovX: true, html: `<div class="car-dlg">${carGallery(c)}
    <div><p class="eyebrow">${CAR_BODY[c.body] || ''} · ${escH(c.city)}</p><h3 id="dlgTitle">${escH(c.make)} ${escH(c.model)} ${c.year}</h3>
      <div class="car-price num">${fmtPrice(c.price)}</div>
      <dl class="car-spec"><div><dt>שנה</dt><dd>${c.year}</dd></div><div><dt>יד</dt><dd>${handTxt(c.hand)}</dd></div><div><dt>קילומטראז׳</dt><dd>${kmF(c.km || 0)}</dd></div>${c.fuel ? `<div><dt>מנוע</dt><dd>${escH(c.fuel)}</dd></div>` : ''}${c.gear ? `<div><dt>תיבה</dt><dd>${escH(c.gear)}</dd></div>` : ''}<div><dt>עלה</dt><dd>${dateLabel(c.days)[0]}</dd></div></dl>
      ${c.description ? `<p class="car-desc"${UC(c.user)}>${escH(c.description)}</p>` : ''}${typeof car360HTML === 'function' ? car360HTML(c) : ''}${typeof carCostHTML === 'function' ? carCostHTML(c) : ''}
      ${c.user && typeof msgBtnHTML === 'function' ? msgBtnHTML('car', String(c.id).slice(2), `${c.make} ${c.model} ${c.year}`) : ''}${c.user && typeof offerBtnHTML === 'function' ? offerBtnHTML('car', String(c.id).slice(2), `${c.make} ${c.model} ${c.year}`, c.price) : ''}
      ${c.user ? `<p class="sm">מפרסם: ${c.company ? escH(c.company) + ' · ' : ''}${ROLE_LABEL[c.owner_role] || 'פרטי'}</p>${typeof agCardSlot === 'function' ? agCardSlot('car', String(c.id).slice(2), c.owner_role) : ''}` : ''}
      ${c.plate ? `<div class="car-plate"><button type="button" class="btn btn-line" data-car-plate="${escH(c.plate)}"><i class="ti ti-id"></i>בדיקת הרכב במאגר משרד התחבורה</button><div id="carPlateOut" aria-live="polite"></div></div>` : ''}
      <p class="demo-note"><i class="ti ti-info-circle"></i>${c.user ? 'לפני קנייה' : 'רכב לדוגמה. לפני קנייה של רכב אמיתי'}: בודקים את הרכב במאגר משרד התחבורה, עושים בדיקה במכון, ובודקים שאין עליו שעבוד. NexIL לא בודקת את הרכבים.</p>
      <div class="tv-actions"><button class="btn btn-primary" data-car-lead="${c.id}"><i class="ti ti-message"></i>השארת פרטים למוכר</button>
      <button class="btn btn-line" data-car-fin="${c.id}"><i class="ti ti-calculator"></i>חישוב מימון לרכב הזה</button><button class="btn btn-line" data-shr="c:${escH(c.id)}"><i class="ti ti-share-3"></i>שיתוף</button></div></div></div>${carDockHTML(c)}` });
}
/** פס פעולות קבוע בתחתית חלון הרכב */
function carDockHTML(c) {
  const uid = escH(String(c.id).slice(2)), title = escH(`${c.make} ${c.model} ${c.year}`);
  const main = c.user
    ? `<button type="button" class="btn btn-primary" data-phone="car:${uid}" data-phone-title="${title}"><i class="ti ti-phone"></i>התקשרו</button><button type="button" class="btn btn-line" data-msg-start="car:${uid}" data-msg-title="${title}"><i class="ti ti-message-2"></i>צ׳אט</button>`
    : `<button class="btn btn-primary" data-car-lead="${c.id}"><i class="ti ti-message"></i>השארת פרטים</button><button class="btn btn-line" data-car-fin="${c.id}"><i class="ti ti-calculator"></i>מימון</button>`;
  return `<div class="ld-dock">${main}<button class="btn btn-line ic" data-shr="c:${escH(c.id)}" aria-label="שיתוף"><i class="ti ti-share-3"></i></button></div>`;
}
function openCarLead(c, kind) {
  const t = kind === 'loan' ? 'בקשת הצעת מימון לרכב' : `פנייה למוכר: ${c.make} ${c.model} ${c.year}`;
  openDlg('html', { html: `<h3 id="dlgTitle">${escH(t)}</h3>
    <form id="carLeadForm" class="adv-form" novalidate>
      <label>שם *<input name="name" required maxlength="80" autocomplete="name"></label>
      <label>טלפון *<input name="phone" type="tel" required inputmode="tel" dir="ltr" maxlength="30" autocomplete="tel"></label>
      <label>הודעה<textarea name="msg" rows="3" maxlength="1000"></textarea></label>${HONEY}
      <label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>
      <div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit">שליחה</button></form>`,
    after() {
      const f = $('#carLeadForm'), valid = bindValidation(f), opened = Date.now();
      f.addEventListener('submit', async e => {
        e.preventDefault(); if (!valid()) { $('[aria-invalid=true]', f)?.focus(); return; }
        const b = $('button[type=submit]', f); b.disabled = true;
        const d = Object.fromEntries(new FormData(f)); d.car = c ? `${c.make} ${c.model} ${c.year} (${c.id})` : '';
        if (kind === 'loan') Object.assign(d, finValues());
        const r = await submitLead(kind === 'loan' ? 'carloan' : 'car', d, opened);
        if (FAIL[r]) { const err = $('.form-err', f); err.textContent = FAIL[r]; err.hidden = false; b.disabled = false; return; }
        f.outerHTML = `<p class="form-ok"><i class="ti ti-circle-check"></i>${OK[r] || OK.sent}</p>`;
      });
    } });
}

/* ----- מימון רכב: שפיצר עם אפשרות בלון ----- */
function finValues() {
  const v = id => +($('#' + id)?.value || 0);
  return { price: v('finPrice'), down: v('finDown'), months: v('finMonths'), rate: v('finRate'), balloon: v('finBalloon') };
}
function calcFin() {
  const { price, down, months, rate, balloon } = finValues(), out = $('#finOut'); if (!out) return;
  const loan = Math.max(0, price - down), bal = loan * balloon / 100, r = rate / 1200;
  const pmt = loan <= 0 || months <= 0 ? 0 : r === 0 ? (loan - bal) / months : (loan - bal / Math.pow(1 + r, months)) * r / (1 - Math.pow(1 + r, -months));
  const total = pmt * months + bal, interest = Math.max(0, total - loan);
  $('#finPriceO').textContent = fmtPrice(price); $('#finDownO').textContent = fmtPrice(down) + (price ? ` (${Math.round(down / price * 100)}%)` : '');
  $('#finMonthsO').textContent = months + ' חודשים'; $('#finBalloonO').textContent = balloon ? balloon + '%' : 'בלי בלון'; $('#finRateO').textContent = rate.toFixed(1) + '%';
  out.innerHTML = `<div class="fin-big"><span>החזר חודשי משוער</span><b class="num">${fmtPrice(Math.round(pmt))}</b></div>
    <div class="fin-kv"><div><span>סכום ההלוואה</span><b class="num">${fmtPrice(Math.round(loan))}</b></div><div><span>סך הריבית</span><b class="num">${fmtPrice(Math.round(interest))}</b></div><div><span>סך כל התשלומים</span><b class="num">${fmtPrice(Math.round(total))}</b></div>${bal ? `<div><span>תשלום בלון בסוף</span><b class="num">${fmtPrice(Math.round(bal))}</b></div>` : ''}</div>`;
}

/* ----- מחירון: טבלה לדוגמה + הערכה גסה ----- */
function renderPrices() {
  const t = $('#cpBody'); if (!t) return;
  const yrs = [2024, 2022, 2020, 2018];
  $('#cpHead').innerHTML = `<tr><th>יצרן ודגם</th><th>סוג</th>${yrs.map(y => `<th class="num">${y}</th>`).join('')}</tr>`;
  t.innerHTML = CAR_PRICES.map(([mk, md, tp, rows]) => `<tr><td><b>${mk}</b> ${md}</td><td>${tp}</td>${yrs.map(y => { const r = rows.find(x => x[0] === y); return `<td class="num">${r && r[1] ? `₪${r[1]}–${r[2]} אלף` : '—'}</td>`; }).join('')}</tr>`).join('');
}
function calcValue() {
  const v = id => +($('#' + id)?.value || 0), price = v('cvNew'), age = v('cvAge'), km = v('cvKm'), hand = v('cvHand'), out = $('#cvOut'); if (!out) return;
  // הערכה גסה בלבד: ירידת ערך שנתית ממוצעת, תיקון לקילומטראז׳ חריג ולמספר ידיים. לא מחירון ולא שמאות
  let val = price * Math.pow(0.86, age); const avgKm = 15000 * Math.max(age, 0.5);
  val *= 1 - Math.max(-0.06, Math.min(0.15, (km - avgKm) / 100000 * 0.08)); val *= 1 - Math.max(0, hand - 1) * 0.04;
  const lo = Math.round(val * 0.92 / 1000) * 1000, hi = Math.round(val * 1.06 / 1000) * 1000;
  $('#cvNewO').textContent = fmtPrice(price); $('#cvAgeO').textContent = age + ' שנים'; $('#cvKmO').textContent = kmF(km); $('#cvHandO').textContent = handTxt(hand);
  out.innerHTML = `<div class="fin-big"><span>טווח משוער (הערכה גסה)</span><b class="num">${fmtPrice(lo)}–${nf.format(hi)}</b></div>`;
}

/* ----- בדיקת רכב לפי מספר רישוי: מאגר פתוח של משרד התחבורה (data.gov.il) ----- */
const MOT_RES = '053cea08-09bc-40ec-8f7a-156f0677aff3';   // "כלי רכב פרטיים ומסחריים" — משרד התחבורה, data.gov.il
const MOT_LABEL = { tozeret_nm: 'יצרן', kinuy_mishari: 'דגם', shnat_yitzur: 'שנת ייצור', tzeva_rechev: 'צבע', sug_delek_nm: 'סוג דלק', ramat_gimur: 'רמת גימור', baalut: 'בעלות', moed_aliya_lakvish: 'עלה לכביש', tokef_dt: 'טסט בתוקף עד', mivchan_acharon_dt: 'טסט אחרון', degem_nm: 'קוד דגם' };
async function plateLookup(raw, out = $('#plateOut'), expect = null) {
  const n = String(raw).replace(/\D/g, '');
  if (n.length < 5 || n.length > 8) { out.innerHTML = '<p class="form-err">מספר רישוי צריך להיות 5 עד 8 ספרות.</p>'; return; }
  out.innerHTML = '<p class="sm"><span class="tv-spin sm"></span>בודק במאגר משרד התחבורה…</p>';
  try {
    const u = `https://data.gov.il/api/3/action/datastore_search?resource_id=${MOT_RES}&filters=${encodeURIComponent(JSON.stringify({ mispar_rechev: +n }))}&limit=1`;
    const r = await fetch(u); if (!r.ok) throw new Error(r.status);
    const rec = ((await r.json()).result || {}).records || [];
    if (!rec.length) { out.innerHTML = '<p class="sm">לא נמצא רכב פרטי או מסחרי עם המספר הזה במאגר. (אופנועים, רכב כבד ורכב שירד מהכביש נמצאים במאגרים אחרים.)</p>'; return; }
    const x = rec[0];
    // בדיקת התאמה למודעה: יצרן ושנה כמו במאגר? (השוואה גסה של שם היצרן בעברית)
    const norm = s => String(s || '').replace(/[^֐-׿A-Za-z0-9]/g, '').toLowerCase(), mk = norm(expect && expect.make).slice(0, 3);
    const off = expect && ((mk && !norm(x.tozeret_nm).includes(mk) && !norm(x.kinuy_mishari).includes(mk)) || (expect.year && x.shnat_yitzur && +x.shnat_yitzur !== +expect.year));
    out.innerHTML = (off ? `<p class="plate-warn"><i class="ti ti-alert-triangle"></i>שימו לב: הפרטים במאגר (${escH(x.tozeret_nm || '')}, ${escH(x.shnat_yitzur || '')}) לא תואמים למה שכתוב במודעה. כדאי לברר עם המוכר לפני שממשיכים.</p>` : expect ? '<p class="plate-ok"><i class="ti ti-circle-check"></i>היצרן והשנה במאגר תואמים למודעה.</p>' : '') + `<dl class="car-spec">${Object.entries(MOT_LABEL).filter(([k]) => x[k] != null && x[k] !== '').map(([k, t]) => `<div><dt>${t}</dt><dd>${escH(String(x[k]).slice(0, 10))}</dd></div>`).join('')}</dl>
      <p class="sm">מקור: מאגר כלי הרכב של משרד התחבורה ב-<a href="https://data.gov.il" target="_blank" rel="noopener">data.gov.il</a>. המידע מוצג כמו שהוא במאגר.</p>`;
  } catch (e) { out.innerHTML = '<p class="form-err">המאגר לא ענה כרגע. נסו שוב בעוד רגע.</p>'; }
}

function setCarTab(t) {
  CAR.tab = t;
  $$('#carTabs [data-ct]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ct === t)));
  $$('#cars [data-cpanel]').forEach(p => p.hidden = p.dataset.cpanel !== t);
  if (t === 'news' && typeof renderCarNews === 'function') renderCarNews();
}
function renderCarNews() {
  const box = $('#carNews'); if (!box || typeof ARTS === 'undefined') return;
  const list = (ARTS.list || []).filter(a => a.category === 'cars');
  box.innerHTML = list.length ? list.map(a => `<article class="card cn-card" data-art="${escH(a.id)}" tabindex="0" role="button"><div class="meta"><span class="ccat"><i class="ti ti-car"></i>רכב</span><span class="${a.sample ? 'sample' : ''}">${artDate(a)}</span></div><h3>${escH(a.title)}</h3><p>${escH(a.dek || '')}</p></article>`).join('')
    : '<p class="empty">עוד אין כתבות רכב. המערכת היומית תוסיף אותן כשתופעל.</p>';
}
function initCars() {
  const root = $('#cars'); if (!root) return;
  renderCars(); renderPrices(); calcFin(); calcValue();
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-car-publish]')) { if (typeof startCarPublish === 'function') startCarPublish(); return; }
    const tab = t.closest('[data-ct]'); if (tab) { setCarTab(tab.dataset.ct); return; }
    const bd = t.closest('[data-cbody]'); if (bd) { CAR.body = bd.dataset.cbody; $$('[data-cbody]', root).forEach(b => b.setAttribute('aria-pressed', String(b === bd))); renderCars(); return; }
    const cc = t.closest('[data-car]'); if (cc && !t.closest('button')) { openCar(cc.dataset.car); return; }
    const ar = t.closest('[data-art]'); if (ar && typeof openArticle === 'function') { openArticle(ar.dataset.art); return; }
    if (t.closest('#finLead')) openCarLead(null, 'loan');
  });
  root.addEventListener('keydown', e => { const cc = e.target.closest('[data-car]'); if (cc && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCar(cc.dataset.car); } });
  $('#carQ').addEventListener('input', e => { CAR.q = e.target.value; renderCars(); });
  $('#carMax').addEventListener('change', e => { CAR.max = +e.target.value; renderCars(); });
  $('#carSort').addEventListener('change', e => { CAR.sort = e.target.value; renderCars(); });
  $$('#carFin input').forEach(i => i.addEventListener('input', calcFin));
  $$('#carVal input').forEach(i => i.addEventListener('input', calcValue));
  $('#plateForm').addEventListener('submit', e => { e.preventDefault(); plateLookup($('#plateNo').value); });
  // כפתורים בחלון של רכב (החלון מחוץ ל-#cars)
  document.addEventListener('click', e => {
    const pl = e.target.closest('[data-car-plate]'); if (pl) { pl.disabled = true; plateLookup(pl.dataset.carPlate, $('#carPlateOut'), CAR_LISTINGS.find(c => c.plate === pl.dataset.carPlate)); return; }
    const cp = e.target.closest('[data-car-ph]'); if (cp) { const g = cp.closest('.car-gal'); $('.car-gal-main', g).src = cp.dataset.full || $('img', cp).src; $$('[data-car-ph]', g).forEach(b => b.toggleAttribute('aria-current', b === cp)); return; }
    const l = e.target.closest('[data-car-lead]'); if (l) { openCarLead(CAR_LISTINGS.find(c => c.id === l.dataset.carLead), 'car'); return; }
    const f = e.target.closest('[data-car-fin]'); if (f) {
      const c = CAR_LISTINGS.find(x => x.id === f.dataset.carFin); $('[data-close]')?.click();
      $('#finPrice').value = c.price; $('#finDown').value = Math.round(c.price * 0.2 / 1000) * 1000; calcFin(); setCarTab('fin'); goTo('cars');
    }
  });
}
