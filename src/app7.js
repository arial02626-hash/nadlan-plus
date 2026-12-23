/* ===== v4: זמן נסיעה, כמה אפשר לקנות, חיפושים שמורים, נצפו לאחרונה ===== */
const COMMUTE_DEST = {
  azrieli:  { name: 'מגדלי עזריאלי, תל אביב', short: 'עזריאלי',       lat: 32.0745, lng: 34.7920 },
  hahayal:  { name: 'רמת החייל, תל אביב',     short: 'רמת החייל',     lat: 32.1110, lng: 34.8390 },
  bursa:    { name: 'הבורסה, רמת גן',          short: 'הבורסה',        lat: 32.0840, lng: 34.8030 },
  tau:      { name: 'אוניברסיטת תל אביב',      short: 'האוניברסיטה',   lat: 32.1133, lng: 34.8044 },
  ichilov:  { name: 'בית החולים איכילוב',      short: 'איכילוב',       lat: 32.0800, lng: 34.7895 },
  pituach:  { name: 'הרצליה פיתוח',            short: 'הרצליה פיתוח',  lat: 32.1620, lng: 34.8100 }
};
// מהירות ממוצעת משוערת בעיר (קמ"ש) + זמן קבוע (המתנה, חניה, הליכה)
const COMMUTE_MODES = {
  car:     { name: 'רכב',            icon: 'ti-car',     kmh: 24, fixed: 6 },
  transit: { name: 'תחבורה ציבורית', icon: 'ti-bus',     kmh: 15, fixed: 11 },
  bike:    { name: 'אופניים',        icon: 'ti-bike',    kmh: 14, fixed: 2 }
};
function commuteMin(l, c = S.commute) {
  if (!c) return 0;
  const d = COMMUTE_DEST[c.dest], m = COMMUTE_MODES[c.mode], R = 6371, rad = x => x * Math.PI / 180;
  const a = Math.sin(rad(d.lat - l.lat) / 2) ** 2 + Math.cos(rad(l.lat)) * Math.cos(rad(d.lat)) * Math.sin(rad(d.lng - l.lng) / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(a)) * 1.35;                      // תוספת לעיקולי הדרך
  return Math.max(4, Math.round(km / m.kmh * 60 + m.fixed));
}

function initCommute() {
  const btn = $('#commuteBtn'), panel = $('#commutePanel'), sel = $('#cpDest'), seg = $('#cpMode'), rng = $('#cpMax'), out = $('#cpMaxO');
  let mode = 'transit';
  sel.innerHTML = Object.entries(COMMUTE_DEST).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('');
  seg.innerHTML = Object.entries(COMMUTE_MODES).map(([k, m]) => `<button type="button" data-cm="${k}" aria-pressed="${k === mode}"><i class="ti ${m.icon}"></i>${m.name}</button>`).join('');
  seg.addEventListener('click', e => { const b = e.target.closest('[data-cm]'); if (!b) return; mode = b.dataset.cm; $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  rng.addEventListener('input', () => out.textContent = rng.value);
  btn.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; btn.setAttribute('aria-expanded', open); if (open) sel.focus(); });
  $('#cpApply').addEventListener('click', () => {
    S.commute = { dest: sel.value, mode, max: +rng.value }; S.limit = 6;
    btn.setAttribute('aria-pressed', 'true'); $('#commuteLbl').textContent = `עד ${rng.value} דק׳ ל${COMMUTE_DEST[sel.value].short}`;
    panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); renderAll();
    const n = filtered().length; toast(n ? `${n} נכסים בטווח של ${rng.value} דקות (הערכה)` : 'אין נכסים בטווח הזה. נסו להגדיל את זמן הנסיעה.');
  });
  $('#cpClear').addEventListener('click', () => {
    S.commute = null; btn.setAttribute('aria-pressed', 'false'); $('#commuteLbl').textContent = 'זמן נסיעה';
    panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); renderAll();
  });
}

/* ----- כמה אפשר לקנות (בתוך מחשבון המשכנתא) ----- */
function initAfford() {
  const seg = $('#mMode'), eq = $('#aEq'), inc = $('#aInc'), sh = $('#aShare'), rate = $('#mRate'), yrs = $('#mYrs');
  let maxPrice = 0;
  seg.addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('#calc .m-pay').forEach(x => x.hidden = b.dataset.m !== 'pay'); $$('#calc .m-aff').forEach(x => x.hidden = b.dataset.m !== 'aff');
    calc();
  });
  function calc() {
    const E = +eq.value, I = +inc.value, share = +sh.value, r = +rate.value / 1200, n = +yrs.value * 12;
    const pm = I * share / 100, loanByPay = pm * (1 - Math.pow(1 + r, -n)) / r;
    const byEquity = E / .25, byPay = E + loanByPay;
    maxPrice = Math.floor(Math.min(byEquity, byPay) / 10000) * 10000;
    const loan = Math.max(0, maxPrice - E), limit = byEquity < byPay ? 'ההון העצמי (מימון עד 75%)' : 'ההחזר החודשי';
    $('#aEqO').textContent = short(E); $('#aIncO').textContent = fmtPrice(I); $('#aShareO').textContent = share + '%';
    $('#aOut').textContent = short(maxPrice);
    $('#aKv').innerHTML = `<div><span>משכנתא</span><b class="num">${short(Math.round(loan / 1000) * 1000)}</b></div><div><span>החזר חודשי</span><b class="num">${fmtPrice(Math.round(Math.min(pm, loan * r / (1 - Math.pow(1 + r, -n)))))}</b></div><div><span>מה מגביל אתכם</span><b>${limit}</b></div>`;
  }
  [eq, inc, sh, rate, yrs].forEach(i => i.addEventListener('input', calc)); calc();
  $('#aGo').addEventListener('click', () => {
    if (S.mode !== 'buy') setMode('buy');
    const R = RANGES[rkey()].price; S.src.price = 'own'; rPrice.val(R[0], Math.min(maxPrice, R[1]));   // גם המינימום מתאפס: "מעל 3 מיליון" מחיפוש קודם לא נשאר
    goTo('listings');
    toast(`מוצגות דירות עד ${short(maxPrice)}`);
  });
}

/* ----- חיפושים שמורים ----- */
const SAVED_KEY = 'nadlanplus_saved';
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || []; } catch (e) { return []; } };
const storeSaved = v => { try { localStorage.setItem(SAVED_KEY, JSON.stringify(v.slice(0, 5))); } catch (e) { /* בלי שמירה */ } };
/* חיפוש שמור = הטקסט + הסינון המלא שהיה פעיל (סוג נכס, תקציב ושטח משני הצדדים, חדרים). שמירה ישנה (לפני 23.12.2026, בלי kind) משלימה את החסר מהטקסט */
function savedVals(x) {   // S.mode ו-S.sub כבר של החיפוש
  const t = smartVals(smartParse(x.q)), old = x.kind === undefined;
  return { kind: old ? t.kind : x.kind, price: x.price || (old && t.price) || null, size: x.size || (old && t.size) || null, rooms: x.rooms || [] };
}
function withSaved(x, fn) {   // כאילו החיפוש השמור פעיל עכשיו, ובסוף הכול חוזר למקום
  const keep = { mode: S.mode, sub: S.sub, q: S.q, kind: S.kind, price: S.price, size: S.size, rooms: S.rooms, area: S.area, commute: S.commute };
  Object.assign(S, { mode: x.mode, sub: x.sub || S.sub, q: x.q, area: null, commute: x.commute });
  try { const v = savedVals(x); Object.assign(S, v, { rooms: new Set(v.rooms) }); return fn(v); } finally { Object.assign(S, keep); }
}
const sameRooms = (a, b) => [...(a || [])].sort().join() === [...(b || [])].sort().join();
const sameRng = (k, a, b) => (!a && !b) || (!!a && !!b && [0, 1].every(i => Math.abs(a[i] - b[i]) < RANGES[rkey()][k][2]));   // המחוון מעגל לפי הצעד שלו
const searchParts = x => withSaved(x, v => {   // מה שכבר כתוב בטקסט לא חוזר פעמיים. כל חלק ב-span משלו, כדי שיתורגם לאנגלית ולערבית
  const t = smartVals(smartParse(x.q)), m = { buy: 'למכירה', rent: 'להשכרה', commercial: S.sub === 'sale' ? 'מסחרי למכירה' : 'מסחרי להשכרה', business: 'עסקים למכירה' }[x.mode], parts = x.q.includes(m) ? [] : [m]; if (x.q) parts.push(x.q);
  if (v.kind && v.kind !== t.kind) parts.push(v.kind);
  ['price', 'size'].forEach(k => { if (v[k] && !sameRng(k, v[k], t[k])) parts.push(rngTxt(k, ...openRng(k, v[k]))); });
  if (v.rooms.length && !sameRooms(v.rooms, t.rooms)) parts.push(x.rooms.map(r => ({ 1: '1-2', 5: '5+' })[r] || r).join('/') + ' חד׳');
  if (x.commute) parts.push(`עד ${x.commute.max} דק׳ ל${COMMUTE_DEST[x.commute.dest].short}`);
  return parts;
}), searchLabel = x => searchParts(x).join(', ');
function snapshot() {
  const rng = k => narrowed(k) ? S[k] : null;
  return { id: Date.now().toString(36), mode: S.mode, sub: S.sub, q: S.q.trim(), kind: S.kind || '', price: rng('price'), size: rng('size'), rooms: [...S.rooms], commute: S.commute, seen: filtered().map(l => l.id) };
}
const matchesFor = x => withSaved(x, () => filtered().map(l => l.id));
function renderSaved() {
  const host = $('#savedStrip'), list = loadSaved();
  host.hidden = !list.length; if (!list.length) return;
  host.innerHTML = `<i class="ti ti-bell"></i><span class="ss-t">החיפושים השמורים שלך:</span>` + list.map(x => {
    const ids = matchesFor(x), fresh = ids.filter(id => !x.seen.includes(id)).length;
    return `<span class="ss-chip"><button type="button" data-run="${x.id}"><span>${searchParts(x).map(p => `<span>${escH(p)}</span>`).join(', ')}</span> <b class="num">${ids.length}</b>${fresh ? `<em>${fresh} חדשים</em>` : ''}</button><button type="button" class="ss-x" data-del="${x.id}" aria-label="מחיקת החיפוש"><i class="ti ti-x"></i></button></span>`;
  }).join('');
}
function initSaved() {
  $('#saveSearch').addEventListener('click', () => {
    const snap = snapshot(), list = loadSaved().filter(x => searchLabel(x) !== searchLabel(snap));
    list.unshift(snap); storeSaved(list); renderSaved();
    toast('החיפוש נשמר. בביקור הבא נסמן כאן נכסים חדשים שמתאימים לו.');
  });
  $('#savedStrip').addEventListener('click', e => {
    const del = e.target.closest('[data-del]'), run = e.target.closest('[data-run]');
    if (del) { storeSaved(loadSaved().filter(x => x.id !== del.dataset.del)); renderSaved(); return; }
    if (!run) return;
    const list = loadSaved(), x = list.find(y => y.id === run.dataset.run); if (!x) return;
    if (x.sub && x.mode === 'commercial' && x.sub !== S.sub) { S.sub = x.sub; $$('#subWrap [data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === x.sub)); setMode(x.mode); }
    else if (S.mode !== x.mode) setMode(x.mode);
    const v = savedVals(x), t = smartVals(smartParse(x.q)), R = RANGES[rkey()];   // קובעים את כל המסננים, כך ששום דבר מחיפוש קודם לא נשאר
    S.q = x.q; $$('#q, #q2').forEach(i => { i.value = x.q; }); S.commute = x.commute; S.area = null; resetAreaUI(); S.kind = v.kind; fillKindSel(); setRooms(v.rooms);
    rPrice.val(...(v.price || R.price)); rSize.val(...(v.size || R.size));
    S.src = { rooms: sameRooms(v.rooms, t.rooms) ? 'text' : 'own', price: sameRng('price', v.price, t.price) ? 'text' : 'own', size: sameRng('size', v.size, t.size) ? 'text' : 'own' }; renderAll();
    $('#commuteBtn').setAttribute('aria-pressed', String(!!x.commute)); $('#commuteLbl').textContent = x.commute ? `עד ${x.commute.max} דק׳ ל${COMMUTE_DEST[x.commute.dest].short}` : 'זמן נסיעה';
    x.seen = matchesFor(x); storeSaved(list); renderSaved();
  });
  renderSaved();
}

/* ----- נצפו לאחרונה ----- */
const RECENT_KEY = 'nadlanplus_recent';
const loadRecent = () => { try { return (JSON.parse(localStorage.getItem(RECENT_KEY)) || []).filter(id => LISTINGS.some(l => l.id === id)); } catch (e) { return []; } };
function renderRecent() {
  const ids = loadRecent(), wrap = $('#recentWrap'); wrap.hidden = !ids.length; if (!ids.length) return;
  $('#recentRow').innerHTML = ids.map(id => { const l = LISTINGS.find(x => x.id === id);
    return `<button type="button" class="rc" data-open="${l.id}"><span class="rc-art">${art(l, 'rc')}</span><span class="rc-t"><b class="num">${money(l)}</b><span>${escH(l.street)}</span><small>${escH(l.hood)}</small></span></button>`; }).join('');
}
function noteRecent(id) {
  const ids = [id, ...loadRecent().filter(x => x !== id)].slice(0, 8);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)); } catch (e) { /* בלי שמירה */ }
  renderRecent();
}
function initRecent() {
  const orig = openListing;
  openListing = function (id) { orig(id); if (LISTINGS.some(l => l.id === id)) noteRecent(id); };
  $('#recentRow').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openListing(b.dataset.open); });
  $('#recentClear').addEventListener('click', () => { try { localStorage.removeItem(RECENT_KEY); } catch (e) { /* */ } renderRecent(); });
  renderRecent();
}

function initV4() { initCommute(); initAfford(); initSaved(); initRecent(); }
