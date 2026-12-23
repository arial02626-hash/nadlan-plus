/* ---------- ציורי נכסים (במקום תמונות) ---------- */
function art(l, ctx) {
  const seed = [...l.id].reduce((a, c) => a + c.charCodeAt(0), 0), r = rng(seed * 31 + 7);
  const pals = [['var(--mint)', 'var(--mint-2)', 'var(--brand-3)', 'var(--brand)'], ['var(--sand)', 'var(--sk1)', 'var(--sk3)', 'var(--brand-2)'], ['var(--hero-3)', 'var(--stone)', 'var(--glow-2)', 'var(--brand)'], ['var(--hero-1)', 'var(--sk2)', 'var(--sk4)', 'var(--brand-d)']];
  const p = nonRes(l.mode) ? ['var(--blue-soft)', 'rgb(var(--blue-rgb) / .22)', 'rgb(var(--blue-rgb) / .55)', 'var(--blue)'] : pals[seed % 4];
  const id = `${ctx}${l.id}`;
  let s = `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient><pattern id="w${id}" width="16" height="18" patternUnits="userSpaceOnUse"><rect x="4" y="4" width="8" height="9" rx="1.5" fill="#fff" opacity=".7"/></pattern></defs>`;
  s += `<rect width="320" height="200" fill="url(#g${id})"/><circle cx="${50 + r() * 220}" cy="${36 + r() * 22}" r="${15 + r() * 9}" fill="#fff" opacity=".75"/>`;
  let x = -10; const bg = [];
  while (x < 330) { const w = 34 + r() * 40, h = 50 + r() * 70; bg.push(`<rect x="${x.toFixed(0)}" y="${(172 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3"/>`); x += w + 3; }
  s += `<g fill="${p[2]}" opacity=".45">${bg.join('')}</g>`;
  const mw = nonRes(l.mode) ? 92 : 78, mh = nonRes(l.mode) ? 130 : 108, mx = 120 + r() * 40 - mw / 2 + 24;
  s += `<g><rect x="${mx.toFixed(0)}" y="${172 - mh}" width="${mw}" height="${mh}" rx="5" fill="${p[3]}"/><rect x="${mx.toFixed(0)}" y="${172 - mh}" width="${mw}" height="${mh}" rx="5" fill="url(#w${id})" opacity=".85"/><rect x="${(mx + mw / 2 - 8).toFixed(0)}" y="150" width="16" height="22" rx="3" fill="#fff" opacity=".9"/></g>`;
  s += `<rect y="172" width="320" height="28" fill="${p[2]}" opacity=".55"/><rect y="172" width="320" height="3" fill="#fff" opacity=".6"/></svg>`;
  if (l.photos && l.photos.length) return s + phImg(l.photos[0], ctx === 'd' ? 'main' : 'card', 'lp');   // צילום אמיתי של המפרסם
  const ph = listingPhoto(l);                  // צילום להמחשה. אם לא נטען, נשאר האיור
  return ph ? s + `<img class="lp" src="${imgURL(ph, ctx === 'd' ? 1100 : 640, 68)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : s;
}
function factsHTML(l) {
  const k = kindOf(l), out = [];
  if (nonRes(l.mode)) {
    out.push(`<span><i class="ti ${l.mode === 'business' ? 'ti-building-store' : 'ti-building'}"></i>${escH(k)}</span>`);
    if (l.sqm) out.push(`<span><i class="ti ti-ruler-2"></i>${l.sqm} מ״ר</span>`);
    if (l.mode === 'commercial') out.push(`<span><i class="ti ti-stairs"></i>${l.floor ? 'קומה ' + l.floor : 'קומת קרקע'}</span>`);
    return out.join('');
  }
  if (k !== 'דירה') out.push(`<span><i class="ti ti-home"></i>${escH(k)}</span>`);
  if (l.rooms) out.push(`<span><i class="ti ti-bed"></i>${l.rooms} חד׳</span>`);
  if (l.sqm) out.push(`<span><i class="ti ti-ruler-2"></i>${l.sqm} מ״ר</span>`);
  if (l.floor != null && !NO_FLOOR.includes(k) && out.length < 3) out.push(`<span><i class="ti ti-stairs"></i>קומה ${l.floor}</span>`);
  return out.join('');
}
function cardHTML(l, ctx) {
  const [lab, hot] = dateLabel(l.days);
  return `<article class="card ${nonRes(l.mode) ? 'commercial' : ''}${l.premium ? ' prem' : ''}" data-id="${l.id}" tabindex="0" role="button" aria-label="${escH(l.street)}, ${escH(l.city)} — ${money(l)}">
    <div class="art">${art(l, ctx)}<span class="badge ${hot ? 'hot' : ''}">${hot ? '<i class="ti ti-bolt"></i>' : ''}${lab}</span>${l.premium ? '<span class="prem-tag" title="מודעה מקודמת של מנוי פרימיום"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}
      <button class="fav" aria-label="שמירה למועדפים" aria-pressed="${S.fav.has(l.id)}" data-fav="${l.id}"><i class="ti ti-heart"></i></button>
      ${shrBtn('l', l.id)}
      <button class="cmp" aria-label="הוספה להשוואה" title="הוספה להשוואה" aria-pressed="${S.cmp.includes(l.id)}" data-cmp="${l.id}"><i class="ti ti-scale"></i></button>
      ${l.match != null ? `<span class="match" title="התאמה לחיפוש שלך"><i class="ti ti-robot"></i><span class="num">${l.match}%</span></span>` : ''}</div>
    <div class="body"><div class="price"><span class="num">${money(l)}</span>${l.unit === 'month' ? '<small>לחודש</small>' : ''}${l.drop ? `<span class="drop" title="המחיר ירד בחודש האחרון (נתוני דוגמה)"><i class="ti ti-trending-down"></i>ירד ${l.drop}%</span>` : ''}</div>
      ${typeof priceChipHTML === 'function' ? priceChipHTML(l) : ''}${typeof invChipHTML === 'function' ? invChipHTML(l) : ''}<h3${UC(l.user)}>${escH(l.street)}</h3><div class="where">${whereTxt(l)}</div>${S.commute ? `<div class="commute"><i class="ti ${COMMUTE_MODES[S.commute.mode].icon}"></i>כ-${commuteMin(l)} דק׳ ל${COMMUTE_DEST[S.commute.dest].short}</div>` : ''}<div class="facts">${factsHTML(l)}</div>
      <div class="tags">${l.tags.map(tagHTML).join('')}</div></div></article>`;
}
const SORTS = { new: (a, b) => sortKey(b) - sortKey(a), match: (a, b) => (b.match || 0) - (a.match || 0), 'p-asc': (a, b) => a.price - b.price, 'p-desc': (a, b) => b.price - a.price, size: (a, b) => b.sqm - a.sqm };
function renderGrid() {
  let list = filtered(); if (S.favOnly) list = list.filter(l => S.fav.has(l.id));
  if (typeof invModeOk === 'function') list = list.filter(invModeOk);
  list = list.slice().sort(SORTS[S.sort] || SORTS.new);
  if (S.sort === 'new') list.sort((a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0));   // מיון ברירת מחדל: מודעות פרימיום ראשונות (מסומנות)
  const g = $('#grid'), shown = list.slice(0, S.limit);
  g.innerHTML = shown.length ? shown.map(l => cardHTML(l, 'g')).join('') : `<div class="empty"><b>${S.favOnly ? 'עוד לא שמרתם נכסים בקטגוריה הזו' : 'אין נכסים שמתאימים לסינון'}</b><br>${S.favOnly ? 'לחצו על הלב בכרטיס נכס כדי לשמור אותו.' : 'נסו להרחיב את התקציב או לנקות את החיפוש.'}</div>`;
  const rc = $('#resCount'); if (rc) rc.innerHTML = list.length ? (list.length === 1 ? (S.mode === 'business' ? '<b>עסק אחד</b>' : '<b>נכס אחד</b>') : `<b class="num">${list.length}</b> ${S.mode === 'business' ? 'עסקים' : 'נכסים'}`) + (list.length > shown.length ? ` <span>(מוצגים ${shown.length})</span>` : '') : '';
  const mb = $('#moreBtn'); if (mb) mb.hidden = list.length <= shown.length;
}

/* ---------- מפה ---------- */
const MAP = { map: null, layer: null, markers: new Map(), drawing: false, rect: null, follow: true, view: null, auto: 0 };   // follow/view: הרשימה לפי מה שרואים במפה (app35)
function resetAreaUI() { if (MAP.rect && MAP.map) { MAP.map.removeLayer(MAP.rect); MAP.rect = null; } const b = $('#drawBtn'); if (b) { b.setAttribute('aria-pressed', 'false'); $('span', b).textContent = 'סימון אזור'; } MAP.drawing = false; if (MAP.map) { MAP.map.dragging.enable(); MAP.map.getContainer().style.cursor = ''; } }
function pinHTML(l, extra) {
  if (S.layer === 'demand') { const sz = 36 + l.demand * 0.5, c = l.demand > 80 ? '226 90 60' : l.demand > 60 ? '232 163 61' : 'var(--blue-rgb)'; return `<div class="heat" data-id="${l.id}" style="width:${sz}px;height:${sz}px;background:radial-gradient(circle,rgb(${c} / .9),rgb(${c} / .5) 55%,rgb(${c} / 0) 74%)">${l.demand}</div>`; }
  if (S.layer === 'deals') { const good = l.deal <= -3; return `<div class="pin deal ${good ? '' : 'bad'} ${extra || ''}" data-id="${l.id}"><span>${l.deal > 0 ? '+' : ''}${l.deal}%</span></div>`; }
  return `<div class="pin ${nonRes(l.mode) ? 'blue' : ''} ${extra || ''}" data-id="${l.id}"><span>${money(l)}</span></div>`;
}
function renderPins() {
  const m = MAP.map; if (!m) return;
  MAP.layer.clearLayers(); MAP.markers.clear();
  const list = filtered(), clusters = [];
  if (S.layer === 'demand') { list.forEach(l => clusters.push({ pts: [l] })); }
  else list.forEach(l => {
    const p = m.latLngToContainerPoint([l.lat, l.lng]);
    const c = clusters.find(c => c.p.distanceTo(p) < 50);
    if (c) { c.pts.push(l); } else clusters.push({ p, pts: [l] });
  });
  clusters.forEach(c => {
    if (c.pts.length === 1) {
      const l = c.pts[0], mk = L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: pinHTML(l), iconSize: [0, 0] }), keyboard: false, riseOnHover: true });
      mk.on('mouseover', () => highlight(l.id, true)).on('mouseout', () => highlight(l.id, false)).on('click', () => openListing(l.id));
      mk.addTo(MAP.layer); MAP.markers.set(l.id, mk);
    } else {
      const lat = c.pts.reduce((a, l) => a + l.lat, 0) / c.pts.length, lng = c.pts.reduce((a, l) => a + l.lng, 0) / c.pts.length;
      const mk = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: `<div class="cluster" role="button" aria-label="${c.pts.length} נכסים — לחצו להתקרבות">${c.pts.length}</div>`, iconSize: [0, 0] }), keyboard: false });
      mk.on('click', () => m.fitBounds(L.latLngBounds(c.pts.map(l => [l.lat, l.lng])), { padding: [70, 70], maxZoom: 16 }));
      mk.addTo(MAP.layer);
    }
  });
  if (MAP.m3) m3Pins();   // תצוגת תלת־ממד פתוחה (app35)
}
function highlight(id, on) {
  $$(`.map-list .card[data-id="${id}"]`).forEach(c => { c.classList.toggle('sel', on); if (on) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  const mk = MAP.markers.get(id); const el = mk && mk.getElement(); const pin = el && $('.pin', el); if (pin) pin.classList.toggle('on', on);
}
function renderMapList() {
  const all = filtered(), host = $('#mapList'), vb = MAP.follow && MAP.view && !S.area ? MAP.view : null;
  const list = vb ? all.filter(l => vb.contains([l.lat, l.lng])) : all;
  host.innerHTML = `<div class="map-list-head"><span>${list.length} נכסים</span><small>${S.area ? 'באזור שסימנתם' : vb ? 'בתחום המפה' : 'לפי הסינון'}</small></div>
    <div class="map-follow"><label class="chk"><input type="checkbox" id="mapFollow"${MAP.follow ? ' checked' : ''}><span>לעדכן את הרשימה כשמזיזים את המפה</span></label>${vb && list.length < all.length ? `<button type="button" class="lnk" data-map-all>הצגת כל ה-${all.length}</button>` : ''}</div>` + (list.length ? list.map(l => cardHTML(l, 'm')).join('') : '<div class="empty">אין נכסים בתצוגה.<br>הזיזו את המפה או נקו סינון.</div>');
}
function fitMap() {
  if (!MAP.map) return; const list = filtered(); MAP.view = null;
  if (list.length) { MAP.auto = Date.now(); MAP.map.fitBounds(L.latLngBounds(list.map(l => [l.lat, l.lng])), { padding: [80, 80], maxZoom: 14, animate: !reduce }); }
}
function initMap() {
  const el = $('#map');
  if (!window.L) { el.innerHTML = '<div class="map-fallback"><div><i class="ti ti-map-2" style="font-size:42px;color:var(--brand-2)"></i><p style="margin-top:10px;font-weight:700">המפה לא נטענה</p><p style="font-size:.9rem">בדקו את החיבור לאינטרנט ורענו את הדף.</p></div></div>'; return; }
  const m = MAP.map = L.map(el, { center: [32.07, 34.78], zoom: 12, zoomControl: true, scrollWheelZoom: false, attributionControl: true });
  addBaseMap(m);
  MAP.layer = L.layerGroup().addTo(m);
  m.on('zoomend', renderPins);
  m.on('moveend', () => {   // תזוזה של הגולש (לא של fitMap) → הרשימה לפי תחום המפה
    if (Date.now() - MAP.auto < 1200) return;
    MAP.view = m.getBounds(); if (MAP.follow) renderMapList();
  });
  m.on('click', () => { if (!m.scrollWheelZoom.enabled()) m.scrollWheelZoom.enable(); });
  m.on('mouseout', () => m.scrollWheelZoom.disable());
  // סימון אזור
  const cont = m.getContainer(); let start = null;
  cont.addEventListener('pointerdown', e => {
    if (!MAP.drawing) return; start = m.mouseEventToLatLng(e);
    MAP.rect = L.rectangle([start, start], { color: 'var(--brand)', weight: 2, fillColor: 'var(--brand-2)', fillOpacity: .15, className: 'draw-rect', interactive: false }).addTo(m);
    cont.setPointerCapture(e.pointerId); e.preventDefault();
  });
  cont.addEventListener('pointermove', e => { if (MAP.drawing && start && MAP.rect) MAP.rect.setBounds(L.latLngBounds(start, m.mouseEventToLatLng(e))); });
  cont.addEventListener('pointerup', () => {
    if (!MAP.drawing || !start || !MAP.rect) return; start = null;
    S.area = MAP.rect.getBounds(); MAP.drawing = false; m.dragging.enable(); cont.style.cursor = ''; cont.style.touchAction = '';
    const b = $('#drawBtn'); b.setAttribute('aria-pressed', 'true'); $('span', b).textContent = 'נקה אזור'; renderAll(false, true);
  });
  $('#drawBtn').addEventListener('click', () => {
    if (S.area || MAP.rect) { resetAreaUI(); S.area = null; renderAll(false, true); return; }
    MAP.drawing = true; m.dragging.disable(); cont.style.cursor = 'crosshair'; cont.style.touchAction = 'none';
    const b = $('#drawBtn'); b.setAttribute('aria-pressed', 'true'); $('span', b).textContent = 'גררו על המפה…'; toast('גררו על המפה כדי לסמן אזור');
  });
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; S.layer = b.dataset.l; $$('#layers button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderPins(); });
  fitMap(); renderPins();
}

/* ---------- רינדור כללי ---------- */
function renderAll(refit, keepView) {
  searchMark(); renderSmartChips(); renderGrid(); renderMapList(); if (MAP.map) { if (refit) fitMap(); renderPins(); }
}
document.addEventListener('mouseover', e => { const c = e.target.closest('.map-list .card'); if (c && !c.dataset.hv) { c.dataset.hv = 1; const mk = MAP.markers.get(c.dataset.id), el = mk && mk.getElement(), pin = el && $('.pin', el); if (pin) pin.classList.add('on'); } });
document.addEventListener('mouseout', e => { const c = e.target.closest('.map-list .card'); if (c && !c.contains(e.relatedTarget)) { delete c.dataset.hv; const mk = MAP.markers.get(c.dataset.id), el = mk && mk.getElement(), pin = el && $('.pin', el); if (pin) pin.classList.remove('on'); } });

/* ---------- מידע וכלים ---------- */
function initInsights() {
  // גרף מחיר למ״ר
  const data = [52, 53, 52.5, 54, 55.5, 55, 57, 58.5, 58, 60, 61.5, 63], W = 400, Hh = 120, mn = 48, mx = 66;
  const pts = data.map((v, i) => [i / (data.length - 1) * (W - 16) + 8, Hh - 10 - (v - mn) / (mx - mn) * (Hh - 28)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const ch = $('#chart');
  ch.insertAdjacentHTML('beforeend', `<path class="area" d="${d}L${pts.at(-1)[0]} ${Hh}L${pts[0][0]} ${Hh}Z"/><path class="line" d="${d}"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="5"/>`);
  const line = $('.line', ch); line.style.setProperty('--len', Math.ceil(line.getTotalLength()) + 2);
  // עסקאות
  const tx = [['11/2026', 'שינקין 18', 3, 3050000, 62], ['09/2026', 'שינקין 7', 4, 4100000, 88], ['08/2026', 'שינקין 41', 2, 2480000, 48], ['06/2026', 'שינקין 26', 3, 3300000, 66], ['04/2026', 'שינקין 12', 3, 2990000, 61], ['02/2026', 'שינקין 33', 4, 3900000, 85]];
  $('#txBody').innerHTML = tx.map(r => `<tr><td><span class="num">${r[0]}</span></td><td>${r[1]}</td><td>${r[2]}</td><td><span class="num">${short(r[3])}</span></td><td><span class="num">${fmtPrice(Math.round(r[3] / r[4] / 1000) * 1000)}</span></td></tr>`).join('');
  // תשואה
  const yP = $('#yPrice'), yR = $('#yRent');
  function y() {
    const p = +yP.value, r = +yR.value, g = r * 12 / p * 100;
    $('#yPriceO').textContent = short(p); $('#yRentO').textContent = fmtPrice(r);
    $('#yOut').textContent = g.toFixed(1) + '%'; $('#yGauge').style.insetInlineStart = clamp((g - 2) / 4 * 100, 0, 100) + '%';
    $('#yKv').innerHTML = `<div><span>שכירות שנתית</span><b class="num">${fmtPrice(r * 12)}</b></div><div><span>שנות החזר (ברוטו)</span><b class="num">${(p / (r * 12)).toFixed(1)}</b></div>${DEMO_MODE ? '<div><span>טווח שכירות באזור (דוגמה)</span><b class="num">₪7,200–8,900</b></div>' : ''}`;
  }
  yP.addEventListener('input', y); yR.addEventListener('input', y); y();
  // משכנתא
  const mA = $('#mAmt'), mR = $('#mRate'), mY = $('#mYrs');
  function mm() {
    const A = +mA.value, rate = +mR.value, yrs = +mY.value, r = rate / 1200, n = yrs * 12, pm = A * r / (1 - Math.pow(1 + r, -n)), tot = pm * n;
    $('#mAmtO').textContent = short(A); $('#mRateO').textContent = rate.toFixed(2) + '%'; $('#mYrsO').textContent = yrs;
    $('#mOut').textContent = fmtPrice(Math.round(pm));
    $('#mKv').innerHTML = `<div><span>סה״כ תשלום</span><b class="num">${short(Math.round(tot))}</b></div><div><span>מזה ריבית</span><b class="num">${short(Math.round(tot - A))}</b></div>${DEMO_MODE ? '<div><span>ריבית בנק ישראל · פריים (דוגמה)</span><b class="num"><bdi>3.75%</bdi> · <bdi>5.25%</bdi></b></div>' : ''}`;
  }
  [mA, mR, mY].forEach(i => i.addEventListener('input', mm)); mm();
}
