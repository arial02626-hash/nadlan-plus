/* ===== כרטיס השקעה והתחדשות עירונית (אפיון 2.md, פיצ׳ר 1; אריאל 11.12.2026) =====
   בחלון נכס למכירה (דירות): (1) טווח תשואה ברוטו — לפי ממוצע שכר הדירה בשנה האחרונה בעיר לאותו מספר חדרים,
   מותאם לשכונה כשיש לה נתון (מאגר מידע נדל"ן, data/deals.json → rent / rentHoods; scripts/deals_data.py --rent);
   (2) פער מחיר מול עסקאות (dealsFor מ-app37); (3) התחדשות עירונית — מתחמים מוכרזים מ-data.gov.il
   (הרשות להתחדשות עירונית, resource f65a0daf…), נטען רק בלחיצה; התאמה לרחוב לפי שם בלבד — ולכן "ייתכן";
   (4) תרחישים: עליית ערך שנתית פסימי/בסיס/אופטימי — ברירת המחדל של הבסיס = קצב השינוי השנתי הממוצע ב-5 השנים
   האחרונות במדד מחירי הדירות של הלמ״ס (data/market.json); הכול ניתן לשינוי. לא ייעוץ השקעות. */
const UR_RES = 'f65a0daf-f737-49c5-9424-d378d52104f5';
const INV = { base: null };
const INV_KINDS = ['דירה', 'דירת גן', 'גג / פנטהאוז', 'דופלקס', 'טריפלקס', 'סטודיו / לופט', 'יחידת דיור'];
function invRent(l) {
  const D = typeof DEALS !== 'undefined' && DEALS.data; if (!D || !l || l.mode !== 'buy' || !l.price || !l.rooms) return null;
  if (typeof kindOf === 'function' && !INV_KINDS.includes(kindOf(l))) return null;
  const c = D.cities[l.city]; if (!c || !c.rent) return null;
  const rk = l.rooms >= 5 ? '5' : l.rooms >= 3.75 ? '4' : l.rooms >= 2.5 ? '3' : 'all';
  let rent = c.rent[rk] || c.rent.all, where = l.city;
  if (!rent) return null;
  if (l.hood && c.rentHoods && c.rent.all) {
    const h = dNorm(l.hood), k = Object.keys(c.rentHoods).find(n => { const m = dNorm(n); return m === h || m.includes(h) || h.includes(m); });
    if (k) { rent = Math.round(rent * c.rentHoods[k] / c.rent.all / 50) * 50; where = 'שכונת ' + k; }
  }
  const lo = rent * 0.9, hi = rent * 1.1;
  return { rent, where, rk, yLo: lo * 12 / l.price * 100, yHi: hi * 12 / l.price * 100 };
}
function investCardHTML(l) {
  const r = invRent(l); if (!r) return '';
  const d = typeof dealsFor === 'function' ? dealsFor(l) : null, rl = r.rk === 'all' ? 'כל הדירות' : r.rk === '5' ? '5 חדרים ומעלה' : r.rk + ' חדרים';
  const v = DEALS.data.version ? ' (נכון ל-' + escH(DEALS.data.version.replace(/-/g, '.')) + ')' : '';
  return `<details class="tc-box inv-box" data-inv-price="${l.price}" data-inv-rent="${r.rent}" data-inv-city="${escH(l.city)}" data-inv-street="${escH(l.street || '')}">
    <summary><i class="ti ti-chart-line"></i> כרטיס השקעה <b class="num">${pctTxt(r.yLo.toFixed(1))}–${pctTxt(r.yHi.toFixed(1))}</b></summary>
    <dl class="tc-out">
      <div><dt>שכר דירה ממוצע (${escH(r.where)}, ${rl})</dt><dd class="num">${fmtPrice(r.rent)} לחודש</dd></div>
      <div><dt>תשואה ברוטו משוערת (±10% בשכירות)</dt><dd class="num">${pctTxt(r.yLo.toFixed(1))}–${pctTxt(r.yHi.toFixed(1))}</dd></div>
      ${d ? `<div><dt>פער מחיר מול עסקאות (${escH(d.where)})</dt><dd class="num">${pctTxt(Math.round(d.diff * 100), true)}</dd></div>` : ''}
    </dl>
    <div class="inv-ur"><button type="button" class="btn ghost sm" data-inv-ur><i class="ti ti-building-community"></i> בדיקת התחדשות עירונית באזור</button><div class="inv-ur-out" aria-live="polite"></div></div>
    <h4 class="inv-h">מה אם? עליית ערך בעוד <input type="number" min="1" max="30" value="10" data-inv="yrs" class="inv-yrs" inputmode="numeric" aria-label="מספר שנים"> שנים</h4>
    <div class="tc-rows">
      <label><span>פסימי (% בשנה)</span><input type="number" step="0.5" data-inv="g0" inputmode="decimal"></label>
      <label><span>בסיס (% בשנה)</span><input type="number" step="0.5" data-inv="g1" inputmode="decimal"></label>
      <label><span>אופטימי (% בשנה)</span><input type="number" step="0.5" data-inv="g2" inputmode="decimal"></label>
    </div>
    <div class="inv-sc"></div>
    <p class="sm tc-note">שכר דירה ממוצע: מאגר מידע נדל״ן של רשות המסים${v}. ברירת המחדל של תרחיש הבסיס — הקצב השנתי הממוצע ב-5 השנים האחרונות במדד מחירי הדירות של הלמ״ס; הפסימי והאופטימי — הנחות שלכם. ברוטו: בלי מס, ארנונה, תחזוקה ותקופות בלי שוכר. לא ייעוץ השקעות.</p>
  </details>`;
}
async function invBase() {
  if (INV.base !== null) return INV.base;
  try {
    const m = await (await fetch('data/market.json')).json(), s = (m.series || []).find(x => x.code === '40010') || m.series[0], p = s.points;
    const last = p[p.length - 1], old = p[p.length - 61];
    INV.base = old ? Math.round(((last.v / old.v) ** (1 / 5) - 1) * 1000) / 10 : 3;
  } catch (e) { INV.base = 3; }
  return INV.base;
}
function invCalc(b) {
  const price = +b.dataset.invPrice, rent = +b.dataset.invRent, q = k => $(`[data-inv="${k}"]`, b), n = Math.min(30, Math.max(1, +q('yrs').value || 10));
  const rows = [['פסימי', +q('g0').value || 0], ['בסיס', +q('g1').value || 0], ['אופטימי', +q('g2').value || 0]].map(([t, g]) => {
    const val = price * (1 + g / 100) ** n, rents = rent * 12 * n, gain = val - price + rents;
    return `<div class="inv-row"><b>${t}</b><span>שווי <span class="num">${fmtPrice(Math.round(val / 1000) * 1000)}</span></span><span>שכירות מצטברת <span class="num">${fmtPrice(Math.round(rents / 1000) * 1000)}</span></span><span>רווח ברוטו <span class="num">${Math.round(gain / price * 100)}%</span></span></div>`;
  });
  $('.inv-sc', b).innerHTML = rows.join('');
}
async function invOpen(b) {
  if (!b.dataset.ready) {
    const base = await invBase(); b.dataset.ready = 1;
    $('[data-inv="g1"]', b).value = base; $('[data-inv="g0"]', b).value = Math.round((base - 3) * 2) / 2; $('[data-inv="g2"]', b).value = Math.round((base + 2) * 2) / 2;
  }
  invCalc(b);
}
async function invUrban(b) {
  const out = $('.inv-ur-out', b), city = b.dataset.invCity, first = dNorm(city).split(' ')[0];
  out.innerHTML = '<p class="sm">בודקים במאגר הממשלתי…</p>';
  try {
    const u = `https://data.gov.il/api/3/action/datastore_search?resource_id=${UR_RES}&limit=500&q=${encodeURIComponent(first)}`;
    const recs = ((await (await fetch(u)).json()).result || {}).records || [];
    const mine = recs.filter(x => dNorm(x.Yeshuv).replace(/ /g, '').includes(dNorm(city).replace(/ /g, '').slice(0, 6)) || dNorm(x.Yeshuv).split(' ')[0] === first);
    const st = dNorm(b.dataset.invStreet).replace(/^רחוב |^רח /, '').replace(/\s*\d+.*$/, '');
    const hit = st.length > 2 ? mine.filter(x => dNorm(x.ShemMitcham).includes(st)) : [];
    out.innerHTML = !mine.length ? '<p class="sm">לא נמצאו מתחמי התחדשות עירונית מוכרזים בעיר הזו במאגר.</p>'
      : `<p class="sm">${hit.length ? `<b>ייתכן שהנכס בתוך מתחם מוכרז</b> — שם המתחם כולל את שם הרחוב. כדאי לבדוק את הגבולות במפה:` : `בעיר יש <b>${mine.length}</b> מתחמי התחדשות עירונית מוכרזים. לא מצאנו מתחם על שם הרחוב הזה.`}</p>`
        + (hit.length ? '<ul class="inv-ur-list">' + hit.slice(0, 5).map(x => `<li>${escH(x.ShemMitcham)} — ${escH(x.Maslul || '')}${x.Status ? ', ' + escH(x.Status) : ''}${x.KishurLaMapa ? ` · <a href="${escH(x.KishurLaMapa)}" target="_blank" rel="noopener">במפה</a>` : ''}</li>`).join('') + '</ul>' : '')
        + '<p class="sm tc-note">מקור: הרשות הממשלתית להתחדשות עירונית (data.gov.il). הכרזה על מתחם אינה מבטיחה שיהיה פרויקט, ואינה אומרת מתי.</p>';
  } catch (e) { out.innerHTML = '<p class="sm">המאגר הממשלתי לא ענה כרגע. אפשר לנסות שוב.</p>'; }
}
document.addEventListener('input', e => { const b = e.target.closest('.inv-box'); if (b && e.target.dataset.inv) invCalc(b); });
document.addEventListener('click', e => { const t = e.target.closest('[data-inv-ur]'); if (t) invUrban(t.closest('.inv-box')); });
document.addEventListener('toggle', e => { const b = e.target; if (b.classList && b.classList.contains('inv-box') && b.open) invOpen(b); }, true);
