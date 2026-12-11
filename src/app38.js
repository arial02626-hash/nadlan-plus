/* ===== עלות אמיתית עד המפתח (אפיון 2.md, פיצ׳ר 2; אריאל 10.12.2026) =====
   נכס למכירה: מס רכישה לפי סטטוס הקונה + עו״ד, תיווך, שמאות ועוד — כולם ניתנים לעריכה → "סה״כ תקציב נדרש בפועל".
   מדרגות מס רכישה (רשות המסים, בתוקף 16.1.2024–15.1.2028 — המדרגות הוקפאו; דירה נוספת בהוראת שעה עד 10.2.2027).
   נכס מסחרי: 6% (מס רכישה על נכס שאינו דירת מגורים). רכב: עלות אחזקה שנתית משוערת — כל הערכים בידי הגולש.
   ריבית בנק ישראל/פריים לא מופיעה כאן (רק במחשבון המשכנתא). */
const VAT = 0.18;
const PTAX = {
  single: [[1978745, 0], [2347040, 0.035], [6055070, 0.05], [20183565, 0.08], [Infinity, 0.10]],
  investor: [[6055070, 0.08], [Infinity, 0.10]]
};
function purchaseTax(price, who) {
  const br = PTAX[who === 'investor' ? 'investor' : 'single']; let tax = 0, prev = 0;
  for (const [top, rate] of br) { if (price <= prev) break; tax += (Math.min(price, top) - prev) * rate; prev = top; }
  return Math.round(tax);
}
const TC = { who: 'single', broker: false };
function trueCostHTML(l) {
  if (!l || l.unit === 'month' || !l.price || !['buy', 'commercial'].includes(l.mode) || (l.mode === 'commercial' && l.sub === 'rent')) return '';
  const com = l.mode === 'commercial';
  return `<details class="tc-box" data-tc-price="${l.price}" data-tc-com="${com ? 1 : 0}"><summary><i class="ti ti-receipt-2"></i> עלות אמיתית עד המפתח <b class="num tc-total-s"></b></summary>
    ${com ? '' : `<div class="seg tc-who" role="group" aria-label="מי קונה">${[['single', 'דירה יחידה'], ['upgrade', 'משפר דיור'], ['investor', 'דירה להשקעה']].map(([k, t]) => `<button type="button" class="chip" data-tc-who="${k}" aria-pressed="${TC.who === k}">${t}</button>`).join('')}</div>`}
    <div class="tc-rows">
      <label><span>עורך דין (% + מע״מ)</span><input type="number" step="0.1" min="0" max="3" value="0.5" data-tc="law" inputmode="decimal"></label>
      <label><span>תיווך (% + מע״מ)</span><input type="number" step="0.5" min="0" max="3" value="${TC.broker ? 2 : 0}" data-tc="broker" inputmode="decimal"></label>
      <label><span>שמאות ופתיחת תיק משכנתא (₪)</span><input type="number" step="500" min="0" value="5000" data-tc="fees" inputmode="numeric"></label>
      <label><span>הובלה, שיפוץ קטן וריהוט (₪)</span><input type="number" step="1000" min="0" value="0" data-tc="extra" inputmode="numeric"></label>
    </div>
    <dl class="tc-out"></dl>
    <p class="sm tc-note">${com ? 'מס רכישה על נכס מסחרי: 6%.' : 'מס רכישה לפי מדרגות רשות המסים (בתוקף עד 15.1.2028). משפר דיור משלם כמו דירה יחידה אם מוכר את הדירה הקודמת בזמן (בדרך כלל עד 24 חודשים).'} הערכה בלבד — חישוב מדויק: <a href="https://www.gov.il/he/service/real_eatate_taxsimulator" target="_blank" rel="noopener">סימולטור רשות המסים</a>. לא ייעוץ מס.</p>
  </details>`;
}
function tcCalc(box) {
  const price = +box.dataset.tcPrice, com = box.dataset.tcCom === '1', v = k => Math.max(0, +($(`[data-tc="${k}"]`, box).value || 0));
  const tax = com ? Math.round(price * 0.06) : purchaseTax(price, TC.who);
  const law = Math.round(price * v('law') / 100 * (1 + VAT)), broker = Math.round(price * v('broker') / 100 * (1 + VAT));
  const fees = Math.round(v('fees')), extra = Math.round(v('extra')), total = price + tax + law + broker + fees + extra;
  const row = (t, n) => `<div><dt>${t}</dt><dd class="num">₪${nf.format(n)}</dd></div>`;
  $('.tc-out', box).innerHTML = row('מחיר הנכס', price) + row('מס רכישה', tax) + row('עורך דין', law) + (broker ? row('תיווך', broker) : '') + row('שמאות ומשכנתא', fees) + (extra ? row('הוצאות נוספות', extra) : '')
    + `<div class="tc-total"><dt>סה״כ תקציב נדרש בפועל</dt><dd class="num">₪${nf.format(total)}</dd></div>`;
  $('.tc-total-s', box).textContent = '₪' + nf.format(total);
}

// רכב: עלות אחזקה שנתית
function carCostHTML(c) {
  if (!c || !c.price) return '';
  const ev = /חשמל/.test(c.fuel || '');
  return `<details class="tc-box car-tc"><summary><i class="ti ti-gas-station"></i> עלות אחזקה שנתית משוערת <b class="num tc-total-s"></b></summary>
    <div class="tc-rows">
      <label><span>נסועה בשנה (ק״מ)</span><input type="number" step="1000" min="0" value="15000" data-cc="km" inputmode="numeric"></label>
      <label><span>${ev ? 'צריכה (קוט״ש ל-100 ק״מ)' : 'צריכה (ק״מ לליטר)'}</span><input type="number" step="0.5" min="1" value="${ev ? 16 : 14}" data-cc="use" inputmode="decimal"></label>
      <label><span>${ev ? 'מחיר לקוט״ש (₪)' : 'מחיר לליטר (₪)'}</span><input type="number" step="0.1" min="0" value="" placeholder="לפי המחיר בתחנה" data-cc="unit" inputmode="decimal"></label>
      <label><span>אגרת רישוי שנתית (₪)</span><input type="number" step="50" min="0" value="" placeholder="לפי שובר הרישוי" data-cc="lic" inputmode="numeric"></label>
      <label><span>ביטוח חובה + מקיף (₪)</span><input type="number" step="100" min="0" value="" placeholder="לפי הצעת ביטוח" data-cc="ins" inputmode="numeric"></label>
      <label><span>טיפולים ותיקונים (₪)</span><input type="number" step="100" min="0" value="" placeholder="לפי היצרן" data-cc="svc" inputmode="numeric"></label>
    </div><dl class="tc-out"></dl>
    <p class="sm tc-note" data-ev="${ev ? 1 : 0}">ממלאים את מה שידוע; שדה ריק לא נכנס לחישוב. אגרת הרישוי לפי קבוצת המחיר של הרכב — <a href="https://www.gov.il/he/pages/drivers-car-license-fee-boards" target="_blank" rel="noopener">באתר משרד התחבורה</a>. מימון: כפתור "חישוב מימון לרכב הזה".</p></details>`;
}
function ccCalc(box) {
  const v = k => +($(`[data-cc="${k}"]`, box).value || 0), ev = $('.tc-note', box).dataset.ev === '1';
  const fuel = v('unit') ? Math.round(ev ? v('km') / 100 * v('use') * v('unit') : v('km') / Math.max(v('use'), 1) * v('unit')) : 0;
  const parts = [['דלק / חשמל', fuel], ['אגרת רישוי', v('lic')], ['ביטוח', v('ins')], ['טיפולים', v('svc')]].filter(p => p[1] > 0);
  const total = parts.reduce((s, p) => s + p[1], 0);
  $('.tc-out', box).innerHTML = parts.map(([t, n]) => `<div><dt>${t}</dt><dd class="num">₪${nf.format(Math.round(n))}</dd></div>`).join('')
    + (total ? `<div class="tc-total"><dt>סה״כ בשנה (בערך ₪${nf.format(Math.round(total / 12))} לחודש)</dt><dd class="num">₪${nf.format(Math.round(total))}</dd></div>` : '<p class="sm">ממלאים מחיר לליטר (או לקוט״ש) ושאר הסכומים כדי לראות סה״כ.</p>');
  $('.tc-total-s', box).textContent = total ? '₪' + nf.format(Math.round(total)) : '';
}
document.addEventListener('input', e => { const b = e.target.closest('.tc-box'); if (!b || b.classList.contains('inv-box')) return; b.classList.contains('car-tc') ? ccCalc(b) : tcCalc(b); });
document.addEventListener('click', e => {
  const w = e.target.closest('[data-tc-who]'); if (!w) return;
  TC.who = w.dataset.tcWho; const b = w.closest('.tc-box');
  $$('[data-tc-who]', b).forEach(x => x.setAttribute('aria-pressed', String(x === w))); tcCalc(b);
});
document.addEventListener('toggle', e => { const b = e.target; if (b.classList && b.classList.contains('tc-box') && !b.classList.contains('inv-box') && b.open) b.classList.contains('car-tc') ? ccCalc(b) : tcCalc(b); }, true);
