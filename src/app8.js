/* ===== v5: עמודים נפרדים, מודעות, תשואה, כונס נכסים, חו״ל, פרסום ===== */
const VIEWS = { home: 'NexIL', listings: 'נכסים', insights: 'מחשבונים ומידע', yield: 'תשואה', foreclosure: 'כונס נכסים', abroad: 'נדל״ן בחו״ל', pro: 'מתווכים ויזמים', blog: 'בלוג', advertise: 'פרסום באתר', agents: 'משרדי תיווך וסוכנויות רכב' };
let curView = null;
/* "אחורה" לדף הבית מחזיר למקום שבו עמדו (y); לחיצה על קישור או על הלוגו (on) מתחילה מלמעלה */
const NAV = { on: false, at: 0, y: 0 };
const navMark = () => { NAV.on = true; NAV.at = performance.now(); if (curView === 'home') NAV.y = scrollY; };
function viewOf(id) {
  if (id && /^(confirm\?|access_token=|error=)/.test(id)) return 'account';   // קישורים ממייל
  if (!id || id === 'top' || id === 'main') return 'home';
  if (VIEWS[id]) return id;
  const el = document.getElementById(id), v = el && el.closest('[data-view]');
  return v ? v.dataset.view : null;
}
function route(id, smooth) {
  const v = viewOf(id); if (!v) return;            // עוגן שאינו עמוד (למשל בתוך חלון): לא נוגעים
  const y = v === 'home' && curView && curView !== 'home' && !(NAV.on && performance.now() - NAV.at < 3000) ? NAV.y : 0; NAV.on = false;
  if (v !== curView) {
    $$('[data-view]').forEach(s => s.hidden = s.dataset.view !== v);
    $$('.nav a, .mbar a, footer a').forEach(a => {
      const h = (a.getAttribute('href') || '').slice(1), on = h && viewOf(h) === v && !a.dataset.mode && (v !== 'home' || a.closest('.mbar'));   // בסרגל התחתון גם "בית" מסומן
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const me = $('.mb-me'); if (me) { if (v === 'account') me.setAttribute('aria-current', 'page'); else me.removeAttribute('aria-current'); }
    const np = window.NP_PAGE || {};   // בדף עיר שומרים על הכותרת של העיר
    document.title = np.title && (v === 'listings' || v === 'home') ? np.title : v === 'home' ? HOME_TITLE : VIEWS[v] + ' | NexIL';
    curView = v;
    if (v === 'listings' && MAP.map) setTimeout(() => MAP.map.invalidateSize(), 60);
    $$(`[data-view="${v}"] .reveal`).forEach(r => r.classList.add('in'));
  }
  const el = id && id !== v && id !== 'top' && document.getElementById(id);
  requestAnimationFrame(() => {
    if (el) el.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
    else window.scrollTo({ top: y, behavior: 'auto' });
  });
}
function goTo(id) {
  if (location.hash.slice(1) === id) route(id, true);
  else { navMark(); location.hash = id; }          // hashchange יפעיל את route
}
function initRouter() {
  window.addEventListener('hashchange', () => route(location.hash.slice(1), true));
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash !== location.hash) navMark(); }, true);
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); if ($('#nav').classList.contains('open')) $('#navClose').click(); goTo(g.dataset.go); }
  });
  $$('.reveal').forEach(r => { if (!r.closest('[data-view]')) r.classList.add('in'); });
  route(location.hash.slice(1), false);
}

/* ----- מודעות (מקומות פרסום לדוגמה) ----- */
const ADS = {
  mortgage: { icon: 'ti-building-bank', who: 'בנק או יועץ משכנתאות', t: 'כאן תופיע המודעה של הבנק או יועץ המשכנתאות שלכם', d: 'מול אנשים שבודקים עכשיו דירה ומשכנתא, לפי עיר ותקציב.' },
  lawyer:   { icon: 'ti-scale', who: 'עורך דין מקרקעין', t: 'עורך דין מקרקעין? כאן פוגשים קונים לפני החתימה', d: 'מקום קבוע בעמודי כונס נכסים ובבלוג.' },
  abroad:   { icon: 'ti-plane-departure', who: 'נדל״ן בחו״ל', t: 'משווקים נדל״ן בחו״ל? כאן נמצאים הקונים מישראל', d: 'חסות על מדור חו״ל, לפי מדינה ותקציב.' },
  cars:     { icon: 'ti-car', who: 'יבואן, סוכנות או מימון רכב', t: 'כאן תופיע המודעה של הסוכנות או חברת המימון שלכם', d: 'מול אנשים שמחפשים עכשיו רכב ובודקים מימון.' }
};
function renderAds() { $$('.ad-slot').forEach(el => { el.innerHTML = ''; }); }   // ריק עד שהמודעות נטענות (renderAdsLive ב-app16)

/* ----- גרף קווים פשוט ב-SVG ----- */
function lineChart(el, { xs, series, fmt, label }) {
  const W = 640, H = 270, L = 58, R = 18, T = 16, B = 34;
  const all = series.flatMap(s => s.vals);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .12 || 1; lo -= pad; hi += pad;
  const X = i => L + i * (W - L - R) / (xs.length - 1), Y = v => T + (hi - v) * (H - T - B) / (hi - lo);
  const ticks = 4, grid = Array.from({ length: ticks + 1 }, (_, i) => lo + (hi - lo) * i / ticks);
  const step = Math.ceil(xs.length / 6);
  let s = `<svg viewBox="0 0 ${W} ${H}" aria-label="${label || ''}">`;
  s += grid.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L - 8}" y="${Y(v) + 4}" class="ax" text-anchor="end">${fmt(v)}</text>`).join('');
  s += xs.map((x, i) => i % step === 0 || i === xs.length - 1 ? `<text x="${X(i)}" y="${H - 10}" class="ax" text-anchor="middle">${x}</text>` : '').join('');
  series.forEach(se => {
    const pts = se.vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
    if (se.area) s += `<polygon points="${X(0)},${H - B} ${pts} ${X(se.vals.length - 1)},${H - B}" style="fill:${se.color}" opacity=".08"/>`;
    s += `<polyline points="${pts}" fill="none" style="stroke:${se.color}" stroke-width="${se.w || 2.4}" stroke-linejoin="round" stroke-linecap="round"${se.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    const li = se.vals.length - 1; s += `<circle cx="${X(li)}" cy="${Y(se.vals[li])}" r="4" style="fill:${se.color}"/>`;
  });
  el.innerHTML = s + '</svg>';
}

/* ----- תשואה: נתוני הדגמה לפי עיר ----- */
const Y_YEARS = Array.from({ length: 11 }, (_, i) => 2016 + i);
// מחיר למ״ר 2026, שכ״ד למ״ר לחודש 2026, עלייה מצטברת ב-10 שנים (מחיר, שכירות). נתוני הדגמה.
const Y_CITIES = [
  ['תל אביב', 60000, 125, .75, .40], ['רמת גן', 38000, 95, .80, .42], ['גבעתיים', 42000, 100, .78, .40], ['הרצליה', 42000, 100, .70, .38],
  ['חולון', 30000, 80, .85, .45], ['בת ים', 29000, 82, .90, .48], ['ראשון לציון', 28000, 72, .80, .42], ['פתח תקווה', 27000, 72, .85, .45],
  ['חיפה', 19000, 58, .65, .40], ['באר שבע', 15000, 50, .70, .45]
].map(([name, p, r, gp, gr]) => ({ name, p, r, gp, gr }));
const P_SHAPE = [.04, .03, .02, .04, .10, .16, .01, .04, .05, .04], R_SHAPE = [.04, .04, .03, .02, .05, .07, .06, .05, .04, .03];
function series(end, total, shape) {                // בונה סדרה שמסתיימת ב-end ועולה בסך total לפי צורת השנים
  const raw = shape.map(x => 1 + x), prod = raw.reduce((a, b) => a * b, 1), k = Math.log(1 + total) / Math.log(prod);
  const steps = raw.map(x => Math.pow(x, k)); const out = [end];
  for (let i = steps.length - 1; i >= 0; i--) out.unshift(out[0] / steps[i]);
  return out;
}
const cityData = c => { const P = series(c.p, c.gp, P_SHAPE), R = series(c.r, c.gr, R_SHAPE); return { P, R, Y: P.map((p, i) => R[i] * 12 / p * 100) }; };
const NAT = (() => { const ds = Y_CITIES.map(cityData); return { Y: Y_YEARS.map((_, i) => ds.reduce((a, d) => a + d.Y[i], 0) / ds.length) }; })();
const pct = (v, d = 1) => v.toFixed(d) + '%';
const cagr = (a, b, n) => Math.pow(b / a, 1 / n) - 1;

function initYield() {
  const sel = $('#yCity'); sel.innerHTML = Y_CITIES.map((c, i) => `<option value="${i}">${c.name}</option>`).join('');
  let metric = 'yield', hor = 10, scen = null;
  const city = () => Y_CITIES[+sel.value], cs = () => getComputedStyle(document.documentElement);
  function past() {
    const c = city(), d = cityData(c), brand = 'var(--brand)', sun = 'var(--sun)', muted = 'var(--muted)';
    const y0 = d.Y[0], y1 = d.Y[10];
    $('#yKpis').innerHTML = `
      <div><span>תשואה ברוטו היום</span><b class="num">${pct(y1, 2)}</b><small>לפני 10 שנים: ${pct(y0, 2)}</small></div>
      <div><span>עליית מחירים בשנה</span><b class="num">${pct(cagr(d.P[0], d.P[10], 10) * 100)}</b><small>ממוצע 10 שנים</small></div>
      <div><span>עליית שכירות בשנה</span><b class="num">${pct(cagr(d.R[0], d.R[10], 10) * 100)}</b><small>ממוצע 10 שנים</small></div>
      <div><span>תשואה כוללת בשנה</span><b class="num">${pct((cagr(d.P[0], d.P[10], 10) * 100) + (d.Y.reduce((a, b) => a + b, 0) / 11) * .78)}</b><small>עליית ערך + שכירות נטו (הערכה)</small></div>`;
    if (metric === 'yield') {
      lineChart($('#yPast'), { xs: Y_YEARS, label: 'תשואה ברוטו לאורך השנים', fmt: v => v.toFixed(1) + '%', series: [{ vals: d.Y, color: brand, area: true }, { vals: NAT.Y, color: muted, dash: true, w: 1.6 }] });
      $('#yLegend').innerHTML = `<span><i style="background:var(--brand)"></i>${c.name}</span><span><i class="dash"></i>ממוצע הערים בטבלה</span>`;
    } else {
      const ip = d.P.map(v => v / d.P[0] * 100), ir = d.R.map(v => v / d.R[0] * 100);
      lineChart($('#yPast'), { xs: Y_YEARS, label: 'מדד מחירים מול מדד שכירות', fmt: v => Math.round(v), series: [{ vals: ip, color: brand, area: true }, { vals: ir, color: sun }] });
      $('#yLegend').innerHTML = `<span><i style="background:var(--brand)"></i>מחירים (2016 = 100)</span><span><i style="background:var(--sun)"></i>שכירות (2016 = 100)</span>`;
    }
  }
  function table() {
    const rows = Y_CITIES.map((c, i) => { const d = cityData(c); return { i, c, y: d.Y[10], p5: d.P[10] / d.P[5] - 1, r5: d.R[10] / d.R[5] - 1 }; }).sort((a, b) => b.y - a.y);
    $('#yTable').innerHTML = `<thead><tr><th>עיר</th><th>מחיר למ״ר</th><th>שכ״ד למ״ר לחודש</th><th>תשואה ברוטו</th><th>מחירים, 5 שנים</th><th>שכירות, 5 שנים</th></tr></thead><tbody>` +
      rows.map(r => `<tr data-i="${r.i}"${r.i === +sel.value ? ' class="on"' : ''}><td><button type="button" class="link-btn">${r.c.name}</button></td><td class="num">${fmtPrice(r.c.p)}</td><td class="num">₪${r.c.r}</td><td class="num"><b>${pct(r.y, 2)}</b></td><td class="num">+${pct(r.p5 * 100, 0)}</td><td class="num">+${pct(r.r5 * 100, 0)}</td></tr>`).join('') + '</tbody>';
  }
  $('#yTable').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) { sel.value = tr.dataset.i; onCity(); } });
  // העסקה שלכם
  const ids = ['ydPrice', 'ydRent', 'ydBuy', 'ydMaint', 'ydIns', 'ydVac', 'ydMgmt', 'ydTax'], val = id => +$('#' + id).value || 0;
  let deal = {};
  function calcDeal() {
    const P = val('ydPrice'), R = val('ydRent'), buy = P * val('ydBuy') / 100, occ = Math.max(0, 12 - val('ydVac'));
    const grossYr = R * occ, exp = grossYr * (val('ydMaint') + val('ydMgmt')) / 100 + val('ydIns'), tax = R * 12 * val('ydTax') / 100;
    const net = grossYr - exp - tax, inv = P + buy;
    deal = { P, inv, net, R };
    $('#ydOut').innerHTML = `
      <div><span>תשואה ברוטו</span><b class="num">${P ? pct(R * 12 / P * 100, 2) : '—'}</b></div>
      <div class="hl"><span>תשואה נטו</span><b class="num">${inv ? pct(net / inv * 100, 2) : '—'}</b></div>
      <div><span>נשאר בכיס בחודש</span><b class="num">${fmtPrice(Math.round(net / 12))}</b></div>
      <div><span>שנים להחזר ההשקעה משכירות</span><b class="num">${net > 0 ? (inv / net).toFixed(0) : '—'}</b></div>`;
    future();
  }
  ids.forEach(id => $('#' + id).addEventListener('input', calcDeal));
  // תרחישים
  function defaults() {
    const d = cityData(city()), g = cagr(d.P[0], d.P[10], 10) * 100;
    scen = [{ k: 'שמרני', g: 0.5, r: 1.5, c: 'var(--muted)' }, { k: 'בסיסי', g: +(g * .55).toFixed(1), r: 3, c: 'var(--brand)' }, { k: 'אופטימי', g: +(g * .9).toFixed(1), r: 4, c: 'var(--sun)' }];
    $('#yScen').innerHTML = scen.map((s, i) => `<div class="sc"><b style="color:${s.c}">${s.k}</b>
      <label><span>עליית ערך בשנה</span><input type="number" step="0.1" data-sc="${i}" data-f="g" value="${s.g}">%</label>
      <label><span>עליית שכירות בשנה</span><input type="number" step="0.1" data-sc="${i}" data-f="r" value="${s.r}">%</label></div>`).join('');
  }
  $('#yScen').addEventListener('input', e => { const t = e.target.closest('[data-sc]'); if (!t) return; scen[+t.dataset.sc][t.dataset.f] = +t.value || 0; future(); });
  $('#yHor').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; hor = +b.dataset.h; $$('#yHor button').forEach(x => x.setAttribute('aria-pressed', x === b)); future(); });
  function future() {
    if (!scen || !deal.P) return;
    const xs = Array.from({ length: hor + 1 }, (_, i) => i === 0 ? 'היום' : 'שנה ' + i);
    const res = scen.map(s => {
      let cum = 0; const vals = [deal.inv];
      for (let t = 1; t <= hor; t++) { cum += deal.net * Math.pow(1 + s.r / 100, t - 1); vals.push(deal.P * Math.pow(1 + s.g / 100, t) + cum); }
      const end = vals[hor], value = deal.P * Math.pow(1 + s.g / 100, hor);
      return { s, vals, end, value, cum, ann: cagr(deal.inv, end, hor) };
    });
    lineChart($('#yFut'), { xs: xs.map((x, i) => i === 0 ? 'היום' : i), label: 'שווי כולל לפי תרחיש', fmt: v => short(Math.round(v / 1000) * 1000), series: res.map(r => ({ vals: r.vals, color: r.s.c, dash: r.s.k === 'שמרני' })) });
    $('#yFutTbl').innerHTML = `<thead><tr><th>תרחיש</th><th>שווי הדירה בעוד ${hor} שנים</th><th>שכירות נטו שנצברה</th><th>רווח כולל</th><th>תשואה שנתית כוללת</th></tr></thead><tbody>` +
      res.map(r => `<tr><td><b style="color:${r.s.c}">${r.s.k}</b></td><td class="num">${short(Math.round(r.value / 1000) * 1000)}</td><td class="num">${short(Math.round(r.cum / 1000) * 1000)}</td><td class="num">${short(Math.round((r.end - deal.inv) / 1000) * 1000)}</td><td class="num"><b>${pct(r.ann * 100)}</b></td></tr>`).join('') + '</tbody>';
  }
  function onCity() {
    const c = city(); $('#ydPrice').value = Math.round(c.p * 75 / 10000) * 10000; $('#ydRent').value = Math.round(c.r * 75 / 100) * 100;
    defaults(); past(); table(); calcDeal();
  }
  sel.addEventListener('change', onCity);
  $('#yMetric').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; metric = b.dataset.m; $$('#yMetric button').forEach(x => x.setAttribute('aria-pressed', x === b)); past(); });
  onCity();
}

/* ----- כונס נכסים (נכסים לדוגמה) ----- */
const dayISO = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const FC = [
  { id: 'f1', city: 'חולון', street: 'רחוב סוקולוב 40', rooms: 4, sqm: 98, floor: 3, appr: 2650000, min: 2150000, status: 'offers', days: 12, occ: 'פנוי', note: 'נמכר במצבו. דרוש שיפוץ במטבח ובחדרי הרחצה.' },
  { id: 'f2', city: 'בת ים', street: 'שדרות העצמאות 12', rooms: 3, sqm: 74, floor: 6, appr: 2100000, min: 1690000, status: 'auction', days: 4, occ: 'מושכר', note: 'יש שוכר עם חוזה עד סוף השנה. נוף לים מהסלון.' },
  { id: 'f3', city: 'פתח תקווה', street: 'רחוב ההגנה 7', rooms: 5, sqm: 120, floor: 2, appr: 2900000, min: 2400000, status: 'offers', days: 21, occ: 'מאוכלס', note: 'בעלי הנכס גרים בו. יש לבדוק בתנאי המכר את מועד הפינוי.' },
  { id: 'f4', city: 'ראשון לציון', street: 'רחוב ז׳בוטינסקי 88', rooms: 3, sqm: 80, floor: 1, appr: 2050000, min: 1750000, status: 'offers', days: 9, occ: 'פנוי', note: 'דירת קרקע עם חצר קטנה. חריגת בנייה במרפסת.' },
  { id: 'f5', city: 'חיפה', street: 'רחוב הרצל 33', rooms: 3.5, sqm: 86, floor: 4, appr: 1350000, min: 1050000, status: 'auction', days: 2, occ: 'פנוי', note: 'בניין ללא מעלית. בניין לשימור.' },
  { id: 'f6', city: 'רמת גן', street: 'רחוב ביאליק 51', rooms: 4, sqm: 95, floor: 5, appr: 3300000, min: 2800000, status: 'sold', days: -18, sold: 3060000, occ: 'פנוי', note: 'נמכר אחרי התמחרות בין שלושה מציעים.' }
];
const FC_ST = { offers: 'פתוח להצעות', auction: 'התמחרות קרובה', sold: 'נמכר' };
function fcCard(f) {
  if (typeof fcLocked === 'function' && fcLocked()) return fcTeaserCard(f);
  const disc = Math.round((1 - (f.sold || f.min) / f.appr) * 100), d = dayISO(f.days), dd = d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'numeric' });
  const when = f.status === 'sold' ? `נמכר ב-${dd}` : f.status === 'auction' ? `התמחרות ב-${dd} · עוד ${f.days} ימים` : `הצעות עד ${dd} · עוד ${f.days} ימים`;
  const ph = LISTING_PHOTOS[[...f.id].reduce((a, c) => a + c.charCodeAt(0) * 5, 0) % LISTING_PHOTOS.length];
  return `<article class="fc st-${f.status}">
    <div class="fc-ph"><img src="${imgURL(ph, 640, 66)}" alt="" loading="lazy" onerror="this.remove()"><span class="fc-st">${FC_ST[f.status]}</span><span class="fc-disc">${f.status === 'sold' ? 'נמכר ' : ''}${disc}% מתחת לשומה</span></div>
    <div class="fc-b">
      <div class="fc-pr"><span class="num">${short(f.sold || f.min)}</span><small>${f.status === 'sold' ? 'מחיר מכירה' : 'הצעה מינימלית'}</small></div>
      <div class="fc-ap">שומת שמאי: <b class="num">${short(f.appr)}</b></div>
      <h3>${f.street}</h3><div class="where">${f.city}</div>
      <div class="facts"><span><i class="ti ti-bed"></i>${f.rooms} חד׳</span><span><i class="ti ti-ruler-2"></i>${f.sqm} מ״ר</span><span><i class="ti ti-stairs"></i>קומה ${f.floor}</span><span class="occ">${f.occ}</span></div>
      <div class="fc-when ${f.days >= 0 && f.days <= 5 && f.status !== 'sold' ? 'urgent' : ''}"><i class="ti ti-clock"></i>${when}</div>
      <button type="button" class="btn btn-line" data-fc="${f.id}">תיק הנכס</button>
    </div></article>`;
}
function initForeclosure() {
  let st = 'all';
  const citySel = $('#fcCity'); citySel.innerHTML += [...new Set(FC.map(f => f.city))].map(c => `<option>${c}</option>`).join('');
  const render = () => {
    const list = FC.filter(f => (st === 'all' || f.status === st) && (!citySel.value || f.city === citySel.value));
    $('#fcGrid').innerHTML = list.length ? list.map(fcCard).join('') : '<p class="empty">אין נכסים שמתאימים לסינון הזה.</p>';
  };
  $('#fcStatus').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; st = b.dataset.s; $$('#fcStatus button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
  citySel.addEventListener('change', render);
  addEventListener('np:fc', render);
  $('#fcAlert').addEventListener('click', () => openDlg('alert'));
  $('#fcGrid').addEventListener('click', e => {
    if (e.target.closest('[data-fc-sub]')) { if (typeof openFcSubscribe === 'function') openFcSubscribe(); return; }
    const b = e.target.closest('[data-fc]'); if (!b) return; const f = FC.find(x => x.id === b.dataset.fc);
    if (typeof fcLocked === 'function' && fcLocked()) { openFcSubscribe(); return; }
    openDlg('html', { wide: true, html: `<div class="a-head"><span class="ccat">כונס נכסים · נכס לדוגמה</span><h2 id="dlgTitle">${f.street}, ${f.city}</h2></div>
      <div class="fc-dl">
        <div class="kv"><div><span>שומת שמאי</span><b class="num">${short(f.appr)}</b></div><div><span>${f.status === 'sold' ? 'נמכר ב' : 'הצעה מינימלית'}</span><b class="num">${short(f.sold || f.min)}</b></div><div><span>סטטוס</span><b>${FC_ST[f.status]}</b></div><div><span>מצב תפוסה</span><b>${f.occ}</b></div></div>
        <p>${f.note}</p>
        <h3>מה יש בתיק הנכס</h3>
        <ul class="chk-list static"><li>תנאי המכר וההחלטה על המכירה</li><li>נסח טאבו עדכני</li><li>שומת שמאי</li><li>תיק בניין ומידע תכנוני מהוועדה המקומית</li><li>טופס הגשת הצעה ופרטי הערבות הנדרשת</li></ul>
        <h3>לפני שמגישים הצעה</h3>
        <ul class="chk-list static"><li>עורך דין קרא את תנאי המכר</li><li>יש אישור עקרוני למשכנתא</li><li>ביקור בנכס או סיור עם הכונס</li><li>בדיקה אילו חובות ומיסים יחולו על הקונה</li></ul>
        <p class="sm">בגרסת ההדגמה אין קבצים להורדה ואין הגשת הצעות דרך האתר.</p>
      </div>` });
  });
  render();
}

/* ----- חו״ל ----- */
const AB = [
  { code: 'GR', name: 'יוון', where: 'אתונה, סלוניקי', budget: [90, 250], cur: '€', yld: '4–6%', fly: 'כשעתיים', cx: 2, goals: ['yield', 'holiday'], pros: ['קרוב וזמין בטיסות', 'ביקוש לשכירות בעיר ולתיירות'], cons: ['בניינים ישנים רבים', 'ביורוקרטיה ברישום'] },
  { code: 'CY', name: 'קפריסין', where: 'לרנקה, לימסול', budget: [120, 300], cur: '€', yld: '4–6%', fly: 'כשעה', cx: 2, goals: ['holiday', 'move', 'yield'], pros: ['הכי קרוב לישראל', 'קהילה ישראלית גדולה'], cons: ['מחירים עלו בלימסול', 'לבדוק היטב רישום קרקע'] },
  { code: 'PT', name: 'פורטוגל', where: 'ליסבון, פורטו', budget: [200, 450], cur: '€', yld: '3.5–5%', fly: 'כ-5.5 שעות', cx: 2, goals: ['move', 'holiday'], pros: ['איכות חיים', 'שוק יציב יחסית'], cons: ['מחירי כניסה גבוהים', 'מגבלות על השכרה לטווח קצר'] },
  { code: 'RO', name: 'רומניה', where: 'בוקרשט', budget: [70, 180], cur: '€', yld: '5–7%', fly: 'כ-2.5 שעות', cx: 2, goals: ['yield'], pros: ['מחירי כניסה נמוכים', 'הרבה פרויקטים חדשים'], cons: ['תלות ביזם', 'נזילות נמוכה במכירה'] },
  { code: 'GE', name: 'גאורגיה', where: 'טביליסי, בטומי', budget: [40, 120], cur: '$', yld: '6–9%', fly: 'כ-2.5 שעות', cx: 3, goals: ['yield', 'holiday'], pros: ['תקציב נמוך', 'רישום פשוט יחסית'], cons: ['מטבע תנודתי', 'סיכון יזם ובנייה'] },
  { code: 'DE', name: 'גרמניה', where: 'לייפציג, ברלין', budget: [120, 350], cur: '€', yld: '3–4.5%', fly: 'כ-4.5 שעות', cx: 2, goals: ['yield'], pros: ['שוק מוסדר ושקוף', 'ביקוש גבוה לשכירות'], cons: ['תשואה נמוכה', 'הגנה חזקה על שוכרים'] },
  { code: 'AE', name: 'איחוד האמירויות', where: 'דובאי', budget: [200, 600], cur: '$', yld: '5–7%', fly: 'כ-3.5 שעות', cx: 2, goals: ['yield', 'holiday'], pros: ['ביקוש בינלאומי', 'הרבה פרויקטים בשלבי בנייה'], cons: ['תנודתיות מחירים', 'קנייה על הנייר מחייבת בדיקת יזם'] },
  { code: 'US', name: 'ארה״ב', where: 'אוהיו, מישיגן', budget: [80, 200], cur: '$', yld: '7–10% ברוטו', fly: 'כ-12 שעות', cx: 3, goals: ['yield'], pros: ['תשואה ברוטו גבוהה', 'שוק גדול ונזיל'], cons: ['הוצאות ניהול ותיקון גבוהות', 'פער בין ברוטו לנטו'] }
];
const AB_CHECK = ['עורך דין מקומי שעובד בשבילכם ולא בשביל המוכר', 'בדיקת רישום הבעלות במרשם המקרקעין המקומי', 'בדיקת היזם: פרויקטים קודמים, דוחות ותביעות', 'הכסף עובר לחשבון נאמנות או לעורך הדין, לא לחשבון פרטי', 'ביקור בנכס או סיור וידאו חי עם מישהו שאתם סומכים עליו', 'חוזה בשפה שאתם מבינים, או תרגום מאושר', 'הבנה של כל המסים והעלויות במדינה, כולל בזמן מכירה', 'מי ינהל את הנכס, כמה זה עולה ומה כלול'];
function initAbroad() {
  let goal = '';
  const render = () => {
    const b = +$('#abBudget').value || 0;
    const list = AB.filter(c => (!goal || c.goals.includes(goal)) && (!b || (b === 999 ? c.budget[1] > 250 : c.budget[0] <= b)));
    $('#abGrid').innerHTML = list.length ? list.map(c => `<article class="ab">
      <div class="ab-h"><span class="ab-code">${c.code}</span><div><h3>${c.name}</h3><span class="where">${c.where}</span></div><span class="ab-cx" title="רמת מורכבות">${'<i></i>'.repeat(c.cx)}${'<i class="off"></i>'.repeat(3 - c.cx)}</span></div>
      <div class="ab-kv"><div><span>תקציב כניסה</span><b class="num">${c.cur}${c.budget[0]}K–${c.budget[1]}K</b></div><div><span>תשואה ברוטו</span><b class="num">${c.yld}</b></div><div><span>טיסה</span><b>${c.fly}</b></div></div>
      <ul class="ab-pc">${c.pros.map(p => `<li class="p"><i class="ti ti-plus"></i>${p}</li>`).join('')}${c.cons.map(p => `<li class="m"><i class="ti ti-minus"></i>${p}</li>`).join('')}</ul>
      <button type="button" class="btn btn-line" data-ab="${c.code}">מה לבדוק ב${c.name}</button></article>`).join('') : '<p class="empty">אין מדינות שמתאימות לסינון הזה.</p>';
  };
  $('#abGoal').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; goal = b.dataset.g; $$('#abGoal button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
  $('#abBudget').addEventListener('change', render);
  $('#abGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-ab]'); if (!b) return; const c = AB.find(x => x.code === b.dataset.ab);
    openDlg('html', { wide: true, html: `<div class="a-head"><span class="ccat">נדל״ן בחו״ל</span><h2 id="dlgTitle">${c.name}: מה לבדוק לפני קנייה</h2></div>
      <div class="fc-dl"><div class="kv"><div><span>אזורים נפוצים</span><b>${c.where}</b></div><div><span>תקציב כניסה (המחשה)</span><b class="num">${c.cur}${c.budget[0]}K–${c.budget[1]}K</b></div><div><span>תשואה ברוטו (המחשה)</span><b class="num">${c.yld}</b></div><div><span>זמן טיסה</span><b>${c.fly}</b></div></div>
      <h3>יתרונות וחסרונות</h3><ul class="ab-pc">${c.pros.map(p => `<li class="p"><i class="ti ti-plus"></i>${p}</li>`).join('')}${c.cons.map(p => `<li class="m"><i class="ti ti-minus"></i>${p}</li>`).join('')}</ul>
      <h3>לבדוק במיוחד</h3><ul class="chk-list static">${AB_CHECK.slice(0, 5).map(x => `<li>${x}</li>`).join('')}<li>מסים ועלויות רכישה ב${c.name}: לקבל פירוט בכתב מעורך הדין המקומי</li></ul>
      <p class="sm">הטווחים להמחשה בלבד. בגרסה החיה יוצגו נכסים ומשווקים שנבדקו.</p>
      <button type="button" class="btn btn-primary" data-open="contact"><i class="ti ti-message-circle"></i>שיחת התייעצות בעברית</button></div>` });
  });
  $('#abCheck').innerHTML = AB_CHECK.map((x, i) => `<li><label><input type="checkbox" id="abc${i}"><span>${x}</span></label></li>`).join('');
  const calc = () => {
    const v = id => +$('#' + id).value || 0, rate = v('axRate'), P = v('axPrice'), R = v('axRent'), sym = { EUR: '€', USD: '$', AED: 'AED ' }[$('#axCur').value];
    const gross = R * 12, net = gross * (1 - v('axExp') / 100) * (1 - v('axTax') / 100), inv = P * (1 + v('axBuy') / 100);
    $('#axOut').innerHTML = `<div><span>תשואה ברוטו</span><b class="num">${P ? pct(gross / P * 100) : '—'}</b></div>
      <div class="hl"><span>תשואה נטו</span><b class="num">${inv ? pct(net / inv * 100) : '—'}</b></div>
      <div><span>בחודש, במטבע מקומי</span><b class="num">${sym}${nf.format(Math.round(net / 12))}</b></div>
      <div><span>בחודש, בשקלים</span><b class="num">${fmtPrice(Math.round(net / 12 * rate))}</b><small>אם המטבע יירד 10%: ${fmtPrice(Math.round(net / 12 * rate * .9))}</small></div>
      <div><span>השקעה כוללת בשקלים</span><b class="num">${short(Math.round(inv * rate / 1000) * 1000)}</b></div>`;
  };
  $$('.ab-calc input, .ab-calc select').forEach(i => i.addEventListener('input', calc));
  render(); calc();
}

function initAdvertise() {
  $('#advForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!$('#advName').value.trim() || !$('#advContact').value.trim()) { toast('מלאו שם עסק ופרטי קשר.'); return; }
    toast('הבקשה התקבלה. (גרסת הדגמה: הפרטים לא נשלחו)'); e.currentTarget.reset();
  });
}

function initV5() { renderAds(); initYield(); initForeclosure(); initAbroad(); initAdvertise(); initRouter(); }
