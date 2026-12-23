/* =====================================================================
   תוספות איכות: מועדפים, השוואה, מיון, עמוד נכס עשיר, שכונות, שאלות נפוצות,
   סרגל התקדמות, סרגל ניווט למובייל. (כל הנתונים כאן לדוגמה.)
   ===================================================================== */
const FAV_KEY = 'nadlanplus_fav';
const FAV_WAIT = new Set();   // מודעות של משתמשים מגיעות מהשרת אחרי שהדף עלה: עד אז השמירות שלהן ממתינות כאן ולא נמחקות
function loadFav() {
  try { JSON.parse(localStorage.getItem(FAV_KEY) || '[]').forEach(id => { if (LISTINGS.some(l => l.id === id)) S.fav.add(id); else if (/^u\d+$/.test(id)) FAV_WAIT.add(id); }); } catch (e) { /* בלי שמירה */ }
}
function favArrived() {
  let n = 0; FAV_WAIT.forEach(id => { if (LISTINGS.some(l => l.id === id)) { FAV_WAIT.delete(id); S.fav.add(id); n++; } });
  if (n) { favSync(); if (S.favOnly) renderGrid(); if (view && view.type === 'html' && view.data.kind === 'favs') openFavs(); }
}
addEventListener('np:listings', favArrived);
function saveFav() { try { localStorage.setItem(FAV_KEY, JSON.stringify([...S.fav, ...[...FAV_WAIT].slice(-200)])); } catch (e) { /* בלי שמירה */ } }
function favSync() {
  const n = S.fav.size;
  $$('[data-favcount]').forEach(b => { b.textContent = n; b.hidden = !n; });
  $$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', String(S.fav.has(b.dataset.fav))));
}
function toggleFav(id) {
  const on = !S.fav.has(id); on ? S.fav.add(id) : S.fav.delete(id); saveFav(); favSync();
  if (S.favOnly) renderGrid();
  if (view && view.type === 'html' && view.data.kind === 'favs') openFavs();
  toast(on ? 'נשמר במועדפים (במכשיר זה)' : 'הוסר מהמועדפים');
}
function openFavs() {
  const ls = LISTINGS.filter(l => S.fav.has(l.id));
  const rows = ls.map(l => `<li><button class="fav-open" data-open-listing="${l.id}"><b class="num">${money(l)}</b>${l.unit === 'month' ? '<small>לחודש</small>' : ''}<span>${escH(l.street)}, ${escH(l.city)}</span></button><button class="fav-del" data-fav="${l.id}" aria-label="הסרה מהמועדפים"><i class="ti ti-x"></i></button></li>`).join('');
  openDlg('html', { kind: 'favs', html: `<h3 id="dlgTitle">המועדפים שלי</h3>${ls.length ? `<ul class="fav-list">${rows}</ul><p style="font-size:.82rem;color:var(--muted)">המועדפים נשמרים בדפדפן הזה בלבד.</p><button class="btn btn-line" data-show-favs><i class="ti ti-list-details"></i>הצג אותם ברשימה</button>` : '<div class="empty"><b>עוד לא שמרתם נכסים</b><br>לחצו על הלב בכרטיס נכס כדי לשמור אותו כאן.</div>'}` });
}

/* ----- השוואה ----- */
function toggleCmp(id) {
  const l = LISTINGS.find(x => x.id === id), i = S.cmp.indexOf(id); if (!l) return;
  if (i >= 0) S.cmp.splice(i, 1);
  else {
    const f = LISTINGS.find(x => x.id === S.cmp[0]);
    if (f && (f.mode !== l.mode || f.sub !== l.sub)) { toast('אפשר להשוות רק נכסים מאותו סוג'); return; }
    if (S.cmp.length >= 3) { toast('אפשר להשוות עד 3 נכסים'); return; }
    S.cmp.push(id);
  }
  cmpSync();
}
function cmpSync() {
  $$('[data-cmp][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', String(S.cmp.includes(b.dataset.cmp))));
  const tray = $('#cmpTray'); if (!tray) return;
  tray.hidden = !S.cmp.length;
  $('#cmpItems').innerHTML = S.cmp.map(id => { const l = LISTINGS.find(x => x.id === id); return `<span class="cmp-chip">${escH(l.street)}<button type="button" data-cmp="${id}" aria-label="הסרה מההשוואה: ${escH(l.street)}"><i class="ti ti-x"></i></button></span>`; }).join('');
  const go = $('#cmpGo'); go.disabled = S.cmp.length < 2; go.textContent = S.cmp.length < 2 ? 'בחרו עוד נכס' : `השוואה (${S.cmp.length})`;
}
function openCompare() {
  const ls = S.cmp.map(id => LISTINGS.find(x => x.id === id)); if (ls.length < 2) return;
  const rent = ls[0].unit === 'month', com = nonRes(ls[0].mode), ppm = l => Math.round(l.price / l.sqm);
  const rows = [
    ['מחיר', l => money(l) + (rent ? ' לחודש' : ''), l => l.price, -1],
    ['מחיר למ״ר', l => fmtPrice(ppm(l)), ppm, -1],
    ['שטח', l => l.sqm + ' מ״ר', l => l.sqm, 1],
    ...(com ? [['סוג', l => l.kind, null, 0]] : [['חדרים', l => l.rooms, l => l.rooms, 1]]),
    ['קומה', l => l.floor ? l.floor : 'קרקע', null, 0],
    ['התאמה לחיפוש', l => l.match + '%', l => l.match, 1],
    ['פורסם', l => dateLabel(l.days)[0], l => -l.days, 1]
  ];
  const body = rows.map(([lab, show, val, dir]) => {
    const v = val ? ls.map(val) : [], best = val && dir ? (dir > 0 ? Math.max(...v) : Math.min(...v)) : null, tie = val && v.every(x => x === v[0]);
    return `<tr><th scope="row">${lab}</th>${ls.map((l, i) => `<td class="${best !== null && !tie && v[i] === best ? 'best' : ''}"><span class="num">${show(l)}</span></td>`).join('')}</tr>`;
  }).join('');
  openDlg('html', { wide: true, kind: 'cmp', html: `<h3 id="dlgTitle">השוואת נכסים</h3><div class="cmp-wrap"><table class="cmp-table"><thead><tr><td></td>${ls.map(l => `<th scope="col"><button data-open-listing="${l.id}">${escH(l.street)}<small>${escH(l.hood)}, ${escH(l.city)}</small></button></th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><p style="font-size:.82rem;color:var(--muted)">הערך הטוב ביותר בכל שורה מסומן. נתוני הדגמה.</p>` });
}

/* ----- עמוד נכס: תכנית, מחיר באזור ושכונה במספרים (דוגמה) ----- */
function planSVG(l) {
  const beds = Math.max(1, Math.min(4, Math.round(l.rooms) - 1)), rc = [], tx = [];
  const R = (x, y, w, h, t) => { rc.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`); tx.push(`<text x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle">${t}</text>`); };
  const cb = Math.min(beds, 3), bh = 170 / cb;
  for (let i = 0; i < cb; i++) R(10, 10 + i * bh, 96, bh, i ? 'חדר שינה' : 'חדר שינה ראשי');
  R(106, 10, 184, 100, 'סלון'); R(106, 110, 84, 70, 'מטבח'); R(190, 110, 46, 70, 'שירותים'); R(236, 110, 54, 70, beds > 3 ? 'חדר נוסף' : 'מרפסת');
  return `<svg viewBox="0 0 300 190" class="fplan" role="img" aria-label="תכנית דירה סכמטית"><g style="fill:rgb(var(--brand-rgb) / .05);stroke:var(--ink-2)" stroke-width="2.2">${rc.join('')}</g><g class="pt">${tx.join('')}</g></svg>`;
}
function listingExtras(l) {
  if (l.user) return listingPlanHTML(l);   // מודעה אמיתית: רק תוכנית אם המפרסם הוסיף, בלי גרפים לדוגמה
  const r = rng([...l.id].reduce((a, c) => a + c.charCodeAt(0), 0) * 13 + 5), res = !nonRes(l.mode), n = 9, pts = []; let v = l.price * (.93 + r() * .05);
  for (let i = 0; i < n; i++) { v *= 1 + (r() - .42) * .02 + .004; pts.push(v); } pts[n - 1] = l.price;
  const mn = Math.min(...pts), mx = Math.max(...pts), X = i => 8 + i * 264 / (n - 1), Y = p => 60 - (p - mn) / (mx - mn || 1) * 46, line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(' '), chg = (pts[n - 1] / pts[0] - 1) * 100;
  const hist = `<svg viewBox="0 0 280 72" class="spark" role="img" aria-label="גרף מחיר דומה באזור ב-12 החודשים האחרונים (דוגמה)"><polygon points="8,68 ${line} 272,68" style="fill:rgb(var(--brand-rgb) / .12)"/><polyline points="${line}" fill="none" style="stroke:var(--brand)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="272" cy="${Y(l.price).toFixed(1)}" r="4.5" style="fill:var(--brand)" stroke="#fff" stroke-width="2"/></svg>`;
  const sc = [['תחבורה', 'ti-bus'], ['בתי ספר', 'ti-school'], ['שקט', 'ti-volume-3'], ['קניות ומסעדות', 'ti-shopping-bag']].map(([t, ic]) => `<div class="score"><i class="ti ${ic}"></i><span>${t}</span><div class="bar"><i style="width:${52 + Math.round(r() * 42)}%"></i></div></div>`).join('');
  return `<div class="ld-more">
    <section><h4>מחיר דומה באזור, 12 חודשים</h4>${hist}<div class="ld-chg"><b class="num">${chg >= 0 ? '+' : ''}${chg.toFixed(1)}%</b><small>נתוני דוגמה</small></div></section>
    <section><h4>השכונה במספרים</h4><div class="scores">${sc}</div><small>הערכות לדוגמה, בסקאלה של 0 עד 100.</small></section></div>`;
}

/* ----- שכונות ----- */
const HOODS = [
  { n: 'פלורנטין', c: 'תל אביב-יפו', ppm: 40000, yoy: 3.1, dem: 92 },
  { n: 'נווה צדק', c: 'תל אביב-יפו', ppm: 61000, yoy: 1.8, dem: 78 },
  { n: 'לב העיר', c: 'תל אביב-יפו', ppm: 55000, yoy: 2.4, dem: 88 },
  { n: 'רמת אביב', c: 'תל אביב-יפו', ppm: 44600, yoy: 4.2, dem: 74 },
  { n: 'הבורסה', c: 'רמת גן', ppm: 31400, yoy: 5.0, dem: 83 },
  { n: 'גבעתיים', c: 'גבעתיים', ppm: 36000, yoy: 2.9, dem: 70 }
];
function initHoods() {
  const host = $('#hoods'); if (!host) return;
  host.innerHTML = HOODS.map(h => `<div class="hood reveal"><div class="h-name"><b>${h.n}</b><span>${h.c}</span></div><div class="h-price"><b class="num">${fmtPrice(h.ppm)}</b><span>למ״ר</span></div><div class="h-yoy"><i class="ti ti-trending-up"></i><b class="num">+${h.yoy}%</b><span>בשנה האחרונה</span></div><div class="h-dem"><div class="bar"><i style="width:${h.dem}%"></i></div><span>ביקוש <b class="num">${h.dem}</b></span></div><button class="btn btn-line" data-hood="${h.n}">נכסים בשכונה</button></div>`).join('');
}
function showHood(n) {
  if (S.mode !== 'buy') setMode('buy');
  smartApply(smartParse(n), n); S.q = n; S.limit = 6; S.area = null; resetAreaUI(); renderAll();
  goTo('listings');
  const k = filtered().length; toast(k ? `נמצאו ${k} נכסים ב${n}` : `אין כרגע נכסים לדוגמה ב${n}`);
}

/* ----- אתחול ----- */
function initExtras() {
  loadFav(); favSync(); cmpSync(); initHoods(); renderGrid();
  $('#sortSel').addEventListener('change', e => { S.sort = e.target.value; S.limit = 6; renderGrid(); });
  $('#favOnly').addEventListener('click', e => { S.favOnly = !S.favOnly; e.currentTarget.setAttribute('aria-pressed', String(S.favOnly)); S.limit = 6; renderGrid(); });
  $('#moreBtn').addEventListener('click', () => { S.limit += 6; renderGrid(); });
  $('#cmpGo').addEventListener('click', openCompare);
  $('#cmpClear').addEventListener('click', () => { S.cmp = []; cmpSync(); });
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#favBtn,#mbFav,#navFav')) { const nv = $('#nav'); if (nv && nv.classList.contains('open')) $('#navClose').click(); openFavs(); return; }   // #navFav — בתפריט ☰ באתר בטלפון
    const ol = t.closest('[data-open-listing]'); if (ol) { openListing(ol.dataset.openListing); return; }
    if (t.closest('[data-show-favs]')) { closeDlg(); S.favOnly = true; $('#favOnly').setAttribute('aria-pressed', 'true'); renderGrid(); goTo('listings'); return; }
    const hd = t.closest('[data-hood]'); if (hd) { showHood(hd.dataset.hood); return; }
    const ask = t.closest('[data-ask]'); if (ask) { openDlg('contact', { l: LISTINGS.find(x => x.id === ask.dataset.ask) }); return; }
    const cc = t.closest('[data-calc]'); if (cc) {
      const l = LISTINGS.find(x => x.id === cc.dataset.calc), inp = $('#mAmt'); closeDlg();
      if (inp) { inp.value = clamp(Math.round(l.price * .7 / 50000) * 50000, +inp.min, +inp.max); inp.dispatchEvent(new Event('input', { bubbles: true })); }
      goTo('calc'); toast('סכום ההלוואה הוגדר ל-70% ממחיר הנכס. אפשר לשנות.'); return;
    }
  });
  // זרקור על כרטיסים
  const grid = $('#grid');
  if (matchMedia('(hover:hover)').matches) grid.addEventListener('pointermove', e => { const c = e.target.closest('.card'); if (!c) return; const b = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - b.left) + 'px'); c.style.setProperty('--my', (e.clientY - b.top) + 'px'); });
  // סרגל התקדמות ופרלקסה לרקע העיר
  const bar = $('#progress'), sky = $('#skyline'); let ticking = false;
  const onScroll = () => { ticking = false; const h = document.documentElement.scrollHeight - innerHeight; if (bar) bar.style.transform = `scaleX(${h > 0 ? clamp(scrollY / h, 0, 1) : 0})`; if (sky && !reduce && scrollY < 900) sky.style.transform = `translateY(${(scrollY * .14).toFixed(1)}px)`; };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();
}
