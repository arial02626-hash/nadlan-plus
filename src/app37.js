/* ===== בדיקת מחיר מול עסקאות אמיתיות (אריאל, 10.12.2026) =====
   ממוצע מחירי העסקאות בשנה האחרונה בשכונה (או בעיר אם אין לשכונה נתון) לאותו מספר חדרים,
   ממאגר מידע נדל"ן של רשות המסים (nadlan.gov.il) → data/deals.json (scripts/deals_data.py, מריצים מהמחשב).
   רק דירות למכירה עם 2.5 חדרים ומעלה (במאגר: 3, 4, 5+). זו השוואה לממוצע — לא שומה; מצב הנכס, קומה וגודל משנים. */
const DEALS = { data: null };
const dNorm = s => String(s || '').replace(/["'״׳\-–()]/g, ' ').replace(/\s+/g, ' ').trim();
function dealsFor(l) {
  const D = DEALS.data; if (!D || !l || l.mode !== 'buy' || !l.price || !l.rooms || l.rooms < 2.5) return null;
  if (typeof kindOf === 'function' && !['דירה', 'דירת גן', 'גג / פנטהאוז', 'דופלקס', 'טריפלקס'].includes(kindOf(l))) return null;
  const c = D.cities[l.city]; if (!c) return null;
  const rk = l.rooms >= 5 ? '5' : l.rooms >= 3.75 ? '4' : '3', rl = rk === '5' ? '5 חדרים ומעלה' : rk + ' חדרים';
  let where = l.city, avg = c.r[rk];
  if (l.hood) { const h = dNorm(l.hood), k = Object.keys(c.hoods).find(n => { const m = dNorm(n); return m === h || m.includes(h) || h.includes(m); });
    if (k && c.hoods[k][rk]) { avg = c.hoods[k][rk]; where = 'שכונת ' + k; } }
  if (!avg) return null;
  const diff = l.price / avg - 1, lvl = diff <= -0.07 ? 'low' : diff >= 0.07 ? 'high' : 'mid';
  return { avg, diff, lvl, where, rl };
}
const PC_TXT = { low: ['מתחת לממוצע באזור', 'ti-trending-down'], mid: ['בטווח הממוצע באזור', 'ti-equal'], high: ['מעל הממוצע באזור', 'ti-trending-up'] };
function priceChipHTML(l) {
  const r = dealsFor(l); if (!r) return '';
  return `<span class="pc-chip ${r.lvl}" title="לעומת ממוצע העסקאות בשנה האחרונה (${r.rl}, ${escH(r.where)})"><i class="ti ${PC_TXT[r.lvl][1]}"></i>${PC_TXT[r.lvl][0]}</span>`;
}
function priceCheckHTML(l) {
  const r = dealsFor(l); if (!r) return '';
  const pc = Math.round(Math.abs(r.diff) * 100), v = DEALS.data.version ? ' (נכון ל-' + escH(DEALS.data.version.replace(/-/g, '.')) + ')' : '';
  const say = r.lvl === 'mid' ? 'קרוב לממוצע' : `${pctTxt(pc)} ${r.diff < 0 ? 'מתחת' : 'מעל'} לממוצע`;
  return `<div class="pc-box ${r.lvl}"><b><i class="ti ti-scale"></i> בדיקת מחיר: ${say}</b>
    <p class="sm">ממוצע מחירי העסקאות בשנה האחרונה ב${escH(r.where)}, ${r.rl}: <b class="num">${short(r.avg)}</b>. מחיר המודעה: <b class="num">${short(l.price)}</b>.</p>
    <p class="sm pc-src">מקור: <a href="https://www.nadlan.gov.il/" target="_blank" rel="noopener">מאגר מידע נדל״ן של רשות המסים</a>${v}. זו השוואה לממוצע ולא הערכת שמאי — גודל, קומה, מצב ונוף משנים את המחיר.</p></div>`;
}
(async () => {
  try { const r = await fetch('data/deals.json', { cache: 'no-cache' }); if (!r.ok) return; DEALS.data = await r.json(); } catch (e) { return; }
  if (typeof renderGrid === 'function') renderGrid();
})();
