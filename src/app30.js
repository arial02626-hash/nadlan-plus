/* =====================================================================
   נתוני שוק אמיתיים: מדד מחירי הדירות של הלמ״ס (ארצי ולפי מחוז)
   - data/market.json נוצר על ידי scripts/market_data.py, ומתעדכן כל יום ב-GitHub Actions (market-data.yml).
   - מוצג בעמוד התשואה (#yield) מעל הגרף לדוגמה, ובכרטיס קטן בעמוד המחשבונים. מקור וחודש הנתון תמיד מוצגים.
   ===================================================================== */
const MKT = { data: null, sel: '40010' };
const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const mLabel = p => `${HE_MONTHS[p.m - 1]} ${p.y}`;
function chgOver(pts, months) { const a = pts[pts.length - 1], b = pts.find(p => (a.y - p.y) * 12 + (a.m - p.m) === months); return b ? (a.v / b.v - 1) * 100 : null; }
const fmtPct = v => v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
function mktChart(s) {
  const pts = s.points.slice(-61), W = 640, H = 220, P = 34, vs = pts.map(p => p.v), lo = Math.min(...vs), hi = Math.max(...vs), rng = hi - lo || 1;
  const x = i => P + (i / (pts.length - 1)) * (W - P * 2), y = v => H - P - ((v - lo) / rng) * (H - P * 2);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const yrs = pts.map((p, i) => [p, i]).filter(([p]) => p.m === 1);
  return `<svg class="mkt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="מדד מחירי הדירות, ${escH(s.name)}, 5 שנים אחרונות: מ-${pts[0].v} ל-${pts[pts.length - 1].v}">
    ${[lo, (lo + hi) / 2, hi].map(v => `<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)"/><text x="${W - P + 4}" y="${y(v) + 4}" style="fill:var(--muted);font:11px var(--font-n)">${Math.round(v)}</text>`).join('')}
    ${yrs.map(([p, i]) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" style="fill:var(--muted);font:11px var(--font-n)">${p.y}</text>`).join('')}
    <path d="${d} L${x(pts.length - 1)},${H - P} L${x(0)},${H - P} Z" style="fill:rgb(var(--brand-rgb) / .10)"/><path d="${d}" style="fill:none;stroke:var(--brand);stroke-width:2.5;stroke-linejoin:round"/>
    <circle cx="${x(pts.length - 1)}" cy="${y(pts[pts.length - 1].v)}" r="4" style="fill:var(--brand)"/></svg>`;
}
function renderMarket() {
  const host = $('#mktPanel'), D = MKT.data; if (!host || !D) return;
  const s = D.series.find(x => x.code === MKT.sel) || D.series[0], last = s.points[s.points.length - 1];
  host.innerHTML = `<article class="panel mkt">
    <div class="mkt-head"><div><h3><i class="ti ti-chart-line"></i>מדד מחירי הדירות — נתונים רשמיים</h3><p class="sm">${escH(D.note || '')}</p></div><span class="mkt-badge"><i class="ti ti-circle-check"></i>הלמ״ס · ${mLabel(last)}</span></div>
    <div class="uf-chips mkt-chips" role="group" aria-label="אזור">${D.series.map(x => `<button type="button" data-mkt="${x.code}" aria-pressed="${x.code === s.code}">${x.code === '40010' ? 'כל הארץ' : escH(x.name)}</button>`).join('')}</div>
    <div class="mkt-kpis"><div><span>שינוי בחודש</span><b class="num">${fmtPct(last.pct)}</b></div><div><span>שינוי בשנה</span><b class="num">${fmtPct(last.yoy != null ? last.yoy : chgOver(s.points, 12))}</b></div><div><span>שינוי ב-5 שנים</span><b class="num">${fmtPct(chgOver(s.points, 60))}</b></div><div><span>ערך המדד</span><b class="num">${last.v}</b><small>בסיס ${escH(s.base)}</small></div></div>
    ${mktChart(s)}
    <p class="sm">מקור: <a href="${escH(D.sourceUrl)}" target="_blank" rel="noopener">${escH(D.source)}</a> · עודכן אצלנו ${new Date(D.updated).toLocaleDateString('he-IL')}. המדד משקף שינוי במחירים, לא מחיר של דירה מסוימת.</p></article>`;
}
async function initMarket() {
  const yieldSec = $('#yield .page-head'); if (yieldSec && !$('#mktPanel')) yieldSec.insertAdjacentHTML('afterend', '<div id="mktPanel"></div>');
  try { const r = await fetch('data/market.json', { cache: 'no-cache' }); if (!r.ok) return; MKT.data = await r.json(); } catch (e) { return; }
  renderMarket();
  document.addEventListener('click', e => { const b = e.target.closest('[data-mkt]'); if (b) { MKT.sel = b.dataset.mkt; renderMarket(); } });
}
