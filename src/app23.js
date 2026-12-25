/* =====================================================================
   פרויקטים חדשים (#projects): טבלת דירות פנויות, השוואת דירות ושליחה בוואטסאפ
   - יזם/קבלן (role=developer) מפרסם פרויקט ב"החשבון שלי" → מנהל מאשר → הפרויקט עולה.
   - את מצב הדירות (פנוי / בהרשמה / נמכר) והמחירים היזם מעדכן בכל רגע, בלי אישור מחדש.
   - שני פרויקטים לדוגמה מסומנים "דוגמה". תוכנית דירה לדוגמה היא סכמה שמצוירת בקוד.
   מסד הנתונים: supabase/migrations/004_projects_units.sql
   ===================================================================== */
VIEWS.projects = 'פרויקטים חדשים';
const UNIT_ST = { available: ['פנוי', 'ok'], reserved: ['בהרשמה', 'mid'], sold: ['נמכר', 'no'] };
const OUTDOOR = ['מרפסת', 'גינה', 'גג'];
const DIRS = ['צפון', 'דרום', 'מזרח', 'מערב', 'צפון-מערב', 'דרום-מערב', 'צפון-מזרח', 'דרום-מזרח'];
function sampleUnits(seed, perSqm) {
  const r = rng(seed), out = []; let id = 1;
  for (const b of ['A', 'B']) for (let fl = 0; fl <= 5; fl++) for (let k = 0; k < 2; k++) {
    const top = fl === 5, ground = fl === 0, rooms = top || ground ? 5 : k ? 3 : 4;
    const sqm = top ? 150 + Math.round(r() * 20) : rooms === 5 ? 124 + Math.round(r() * 12) : rooms === 4 ? 104 + Math.round(r() * 8) : 82 + Math.round(r() * 8);
    const x = r(), status = x < .5 ? 'available' : x < .68 ? 'reserved' : 'sold';
    out.push({ id: seed * 100 + id++, building: b, number: String(fl * 2 + k + 1), floor: fl, rooms, sqm, outdoor_type: ground ? 'גינה' : top ? 'גג' : 'מרפסת',
      outdoor_sqm: ground ? 55 + Math.round(r() * 25) : top ? 60 + Math.round(r() * 20) : 11 + Math.round(r() * 6), direction: DIRS[(fl + k * 3 + (b === 'B' ? 1 : 0)) % DIRS.length],
      price: Math.round((sqm * perSqm * (1 + fl * .015) + (top ? 600000 : 0)) / 10000) * 10000, status, plan: null });
  }
  return out;
}
const SAMPLE_PROJECTS = [
  { id: 'demo1', sample: true, name: 'פרויקט לדוגמה בהרצליה', city: 'הרצליה', hood: 'מרכז העיר', address: '', company: 'יזם לדוגמה', delivery: 'סוף 2027',
    description: 'שני בניינים בני 6 קומות, דירות 3–5 חדרים, דירות גן ופנטהאוזים. פרויקט לדוגמה בלבד: הנתונים והמחירים להמחשה.', photos: [imgURL(CONFIG.buildings[0].image, 900)], units: sampleUnits(7, 32000) },
  { id: 'demo2', sample: true, name: 'פרויקט לדוגמה בראשון לציון', city: 'ראשון לציון', hood: 'מערב העיר', address: '', company: 'קבלן לדוגמה', delivery: 'אמצע 2028',
    description: 'שכונה חדשה ליד פארק. פרויקט לדוגמה בלבד: הנתונים והמחירים להמחשה.', photos: [imgURL(CONFIG.buildings[1].image, 900)], units: sampleUnits(11, 24000) }
];
const PRJ = { list: SAMPLE_PROJECTS.slice(), cur: null, f: { b: 'all', r: 'all', s: 'all', min: 0, q: '' }, cmp: [], diff: false };
const prjById = id => PRJ.list.find(p => String(p.id) === String(id));
const unitTitle = u => `דירה ${escH(u.number)} · בניין ${escH(u.building)}`;
const CUR_SYM = { ILS: '₪', EUR: '€', USD: '$', AED: 'AED ', GBP: '£' };
const curSym = c => CUR_SYM[c || 'ILS'] || '₪';
// סוג נכס בפרויקט (חבילה 8). 'mixed' = כמה סוגים באותו פרויקט. העמודה ב-DB: projects.prop_type (מיגרציה 027)
const PRJ_TYPES = [['apartment', 'דירות'], ['studio', 'סטודיו'], ['penthouse', 'פנטהאוזים'], ['villa', 'וילות / בתים'], ['mixed', 'כמה סוגים']];
const prjTypeName = k => (PRJ_TYPES.find(t => t[0] === k) || [])[1] || '';
function moneyIn(cur, n) { if (!cur || cur === 'ILS') return short(n); const s = curSym(cur); return n >= 1e6 ? s + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : s + nf.format(n); }
const curOf = () => ((typeof PRJ !== 'undefined' && prjById(PRJ.cur)) || {}).currency;
const unitPrice = u => u.price ? moneyIn(curOf(), u.price) : 'מחיר בפנייה';
const unitOut = u => u.outdoor_sqm ? `${u.outdoor_type || 'מרפסת'} ${u.outdoor_sqm} מ״ר` : '';

/* ----- סכמת תוכנית לדוגמה (כשהיזם לא העלה תוכנית) ----- */
function planSVG(u) {
  const beds = Math.max(1, Math.floor(u.rooms || 3) - 2), W = 320, H = 210, out = u.outdoor_sqm ? 46 : 0, iw = W - out - 8;
  const cell = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" style="fill:var(--paper);stroke:var(--ink-3);stroke-width:2"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" style="fill:var(--ink-2);font:700 11px var(--font)">${t}</text>`;
  let s = cell(4, 4, iw * .55, 100, 'סלון') + cell(4 + iw * .55, 4, iw * .25, 100, 'מטבח') + cell(4 + iw * .8, 4, iw * .2, 100, 'ממ״ד');
  const bw = (iw * .8) / beds; for (let i = 0; i < beds; i++) s += cell(4 + i * bw, 104, bw, 102, i === 0 ? 'הורים' : 'חדר');
  s += cell(4 + iw * .8, 104, iw * .2, 102, 'רחצה');
  if (out) s += `<rect x="${W - out}" y="4" width="${out - 4}" height="202" rx="3" style="fill:rgb(var(--brand-rgb) / .12);stroke:var(--brand-2);stroke-dasharray:4 3"/><text x="${W - out / 2 - 2}" y="110" text-anchor="middle" transform="rotate(-90 ${W - out / 2 - 2} 110)" style="fill:var(--brand-d);font:700 11px var(--font)">${u.outdoor_type || 'מרפסת'}</text>`;
  return `<svg class="plan-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="סכמה להמחשה של דירת ${u.rooms} חדרים">${s}</svg>`;
}
const planHTML = u => u.plan ? `<img class="unit-plan" src="${escH(u.plan)}" alt="תוכנית ${unitTitle(u)}">` : ((PRJ.list.find(p => p.id === PRJ.cur) || {}).sample ? `<div class="unit-plan sch">${planSVG(u)}<small>סכמה להמחשה — לא התוכנית האמיתית</small></div>` : '');   // פרויקט אמיתי בלי תוכנית: בלי סכמה

/* ----- רשימת פרויקטים ----- */
function prjCounts(p) { const c = { total: p.units.length, available: 0, reserved: 0, sold: 0 }; p.units.forEach(u => c[u.status]++); return c; }
function prjCardHTML(p) {
  const c = prjCounts(p), av = p.units.filter(u => u.status === 'available' && u.price), min = av.length ? Math.min(...av.map(u => u.price)) : 0;
  return `<article class="card prj-card${p.premium ? ' prem' : ''}" data-prj="${escH(p.id)}" tabindex="0" role="button" aria-label="${escH(p.name)}">
    <div class="prj-ph">${p.photos && p.photos[0] ? phImg(p.photos[0], "card") : '<i class="ti ti-building-skyscraper"></i>'}${p.sample ? '<span class="rl-chip dark">דוגמה</span>' : ''}${p.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}</div>
    <div class="prj-body"><h3>${escH(p.name)}</h3><p class="where">${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)}${p.delivery ? ' · אכלוס <span>' + escH(p.delivery) + '</span>' : ''}</p>
      <div class="prj-stats"><span class="st-dot ok">${c.available} פנויות</span><span class="st-dot mid">${c.reserved} בהרשמה</span><span class="st-dot no">${c.sold} נמכרו</span></div>
      <div class="prj-foot"><small>${escH(p.company || '')}</small>${min ? `<b>החל מ-${moneyIn(p.currency, min)}</b>` : ''}</div></div></article>`;
}
function renderProjects() {
  const root = $('#projectsRoot'); if (!root) return;
  const p = PRJ.cur && prjById(PRJ.cur);
  if (!p) {
    PRJ.cur = null;
    root.innerHTML = `<div class="page-head"><p class="crumbs"><a href="#top">דף הבית</a><i class="ti ti-chevron-left"></i>פרויקטים חדשים</p>
        <h1>פרויקטים חדשים</h1><p class="lead">דירות חדשות מיזמים וקבלנים: מה פנוי, מה בהרשמה ומה נמכר — בטבלה אחת, עם השוואה בין דירות.</p>
        <button type="button" class="btn btn-primary btn-lg" data-prj-publish><i class="ti ti-building-plus"></i>יזמים וקבלנים: פרסום פרויקט</button>
        <button type="button" class="btn btn-line btn-lg" data-prj-quote><i class="ti ti-speakerphone"></i>הצעת מחיר לפרסום</button></div>
      <div class="prj-grid">${PRJ.list.filter(p => !p.country || p.country === 'IL').slice().sort((a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0) || (a.sample ? 1 : 0) - (b.sample ? 1 : 0)).map(prjCardHTML).join('')}</div>`;
    return;
  }
  const c = prjCounts(p), f = PRJ.f, rooms = [...new Set(p.units.map(u => +u.rooms).filter(Boolean))].sort((a, b) => a - b), blds = [...new Set(p.units.map(u => u.building))].sort();
  const maxSqm = Math.max(50, ...p.units.map(u => u.sqm || 0)), last = p.units.map(u => u.updated_at).filter(Boolean).sort().pop();
  const seg = (k, vals, lab) => `<div class="uf-row"><span class="uf-lab">${lab}</span><div class="uf-chips" role="group" aria-label="${lab.replace(/<[^>]*>/g, "")}"><button type="button" data-uf="${k}:all" aria-pressed="${f[k] === 'all'}">הכול</button>${vals.map(([v, t]) => `<button type="button" data-uf="${k}:${v}" aria-pressed="${String(f[k]) === String(v)}">${t}</button>`).join('')}</div></div>`;
  root.innerHTML = `<div class="page-head prj-head"><p class="crumbs"><a href="#projects" data-prj-back>פרויקטים חדשים</a><i class="ti ti-chevron-left"></i>${escH(p.name)}</p>
      <h1>${escH(p.name)}${p.sample ? ' <span class="sample">דוגמה</span>' : ''}</h1>
      <p class="lead">${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)}${p.country && p.country !== 'IL' ? ', ' + escH((AB.find(c => c.code === p.country) || {}).name || '') : ''}${p.address ? ' · ' + escH(p.address) : ''}${p.delivery ? ' · אכלוס משוער ' + escH(p.delivery) : ''}${p.company ? ' · ' + escH(p.company) : ''}</p>
      <div class="prj-acts">${!p.sample && typeof msgBtnHTML === 'function' ? msgBtnHTML('project', String(p.id).slice(1), p.name) : ''}<button type="button" class="btn btn-line" data-shr="p:${escH(p.id)}"><i class="ti ti-share-3"></i>שיתוף הפרויקט</button></div>${!p.sample && typeof agCardSlot === 'function' ? agCardSlot('project', String(p.id).slice(1)) : ''}
      ${p.description ? `<p class="prj-desc"${UC(!p.sample)}>${escH(p.description)}</p>` : ''}
      ${p.photos && p.photos.length ? `<div class="prj-strip">${p.photos.map(ph => `<img src="${escH(ph)}" alt="" loading="lazy">`).join('')}</div>` : ''}${p.video ? vidHTML(p) : ''}</div>
    <div class="unit-board panel">
      <div class="ub-top"><div class="ub-counts"><span class="ub-c"><i class="ti ti-list"></i>סה״כ <b>${c.total}</b></span><span class="ub-c st-dot ok">פנוי <b>${c.available}</b></span><span class="ub-c st-dot mid">בהרשמה <b>${c.reserved}</b></span><span class="ub-c st-dot no">נמכר <b>${c.sold}</b></span></div>
        <span class="ub-live">${p.sample ? 'נתוני דוגמה' : `<i class="ti ti-point-filled"></i>מתעדכן על ידי היזם${last ? ' · עודכן ' + new Date(last).toLocaleDateString(LOCALE) : ''}`}</span></div>
      <div class="ub-filters">
        ${blds.length > 1 ? seg('b', blds.map(b => [b, b]), '<i class="ti ti-building"></i>בניין') : ''}
        ${seg('r', rooms.map(r => [r, r]), '<i class="ti ti-bed"></i>חדרים')}
        ${seg('s', [['available', 'פנוי'], ['reserved', 'בהרשמה'], ['sold', 'נמכר']], '<i class="ti ti-tag"></i>סטטוס')}
        <div class="uf-row"><label class="uf-lab" for="ufMin"><i class="ti ti-ruler-measure"></i>משטח</label><input type="range" id="ufMin" min="0" max="${maxSqm}" step="5" value="${f.min}"><output id="ufMinO">${f.min ? f.min + '+ מ״ר' : 'הכול'}</output></div>
        <label class="car-q"><i class="ti ti-search"></i><input id="ufQ" type="search" placeholder="מספר דירה, כיוון…" value="${escH(f.q)}" aria-label="חיפוש דירה"></label>
      </div>
      <div class="unit-list" id="unitList"></div></div>
    <div class="cmp-bar" id="uCmpBar" hidden><span id="uCmpTxt"></span><button type="button" class="btn btn-primary" data-ucmp-go><i class="ti ti-columns"></i>השוואה</button><button type="button" class="btn btn-ghost" data-ucmp-clear>ניקוי</button></div>`;
  renderUnits();
}
function filteredUnits(p) {
  const f = PRJ.f, q = f.q.trim();
  return p.units.filter(u => (f.b === 'all' || u.building === f.b) && (f.r === 'all' || +u.rooms === +f.r) && (f.s === 'all' || u.status === f.s) && (!f.min || (u.sqm || 0) >= f.min)
    && (!q || [u.number, u.building, u.direction, u.outdoor_type].join(' ').includes(q)))
    .sort((a, b) => a.building.localeCompare(b.building) || (a.floor - b.floor) || String(a.number).localeCompare(String(b.number), 'he', { numeric: true }));
}
function renderUnits() {
  const p = prjById(PRJ.cur), box = $('#unitList'); if (!p || !box) return;
  const list = filteredUnits(p);
  box.innerHTML = list.length ? list.map(u => `<article class="unit-row st-${u.status}" data-unit="${u.id}" tabindex="0" role="button" aria-label="${unitTitle(u)} — ${UNIT_ST[u.status][0]}">
      <span class="u-num">${escH(u.number)}</span>
      <div class="u-main"><b>${unitTitle(u)}</b><span>${u.rooms ? u.rooms + ' חדרים' : ''}${u.sqm ? ' · ' + u.sqm + ' מ״ר' : ''}${u.floor != null ? ' · קומה ' + u.floor : ''}${unitOut(u) ? ' · ' + unitOut(u) : ''}</span></div>
      <span class="u-st ${UNIT_ST[u.status][1]}">${UNIT_ST[u.status][0]}</span>
      <span class="u-price">${u.status === 'sold' ? '' : unitPrice(u)}</span>
      <button type="button" class="u-cmp" data-ucmp="${u.id}" aria-pressed="${PRJ.cmp.includes(u.id)}" aria-label="הוספה להשוואה"><i class="ti ${PRJ.cmp.includes(u.id) ? 'ti-check' : 'ti-plus'}"></i></button></article>`).join('')
    : '<p class="empty">אין דירות שמתאימות לסינון.</p>';
  const bar = $('#uCmpBar'); if (bar) { bar.hidden = !PRJ.cmp.length; $('#uCmpTxt').textContent = PRJ.cmp.length === 1 ? 'נבחרה דירה אחת — בחרו עוד אחת' : `נבחרו ${PRJ.cmp.length} דירות`; $('[data-ucmp-go]').disabled = PRJ.cmp.length < 2; }
}
function openUnit(id) {
  const p = prjById(PRJ.cur), u = p && p.units.find(x => String(x.id) === String(id)); if (!u) return;
  openDlg('html', { wide: true, html: `<div class="unit-dlg">${planHTML(u)}
    <div><p class="eyebrow">${escH(p.name)}</p><h3 id="dlgTitle">${unitTitle(u)}</h3>
      <div class="unit-dlg-top"><span class="u-st ${UNIT_ST[u.status][1]}">${UNIT_ST[u.status][0]}</span><b class="car-price num">${u.status === 'sold' ? '' : unitPrice(u)}</b></div>
      <dl class="car-spec"><div><dt>חדרים</dt><dd>${u.rooms || '—'}</dd></div><div><dt>שטח</dt><dd>${u.sqm ? u.sqm + ' מ״ר' : '—'}</dd></div><div><dt>קומה</dt><dd>${u.floor != null ? u.floor : '—'}</dd></div>
        ${u.outdoor_sqm ? `<div><dt>${escH(u.outdoor_type || 'מרפסת')}</dt><dd>${u.outdoor_sqm} מ״ר</dd></div>` : ''}${u.direction ? `<div><dt>כיוון</dt><dd>${escH(u.direction)}</dd></div>` : ''}${u.price && u.sqm ? `<div><dt>מחיר למ״ר</dt><dd>${curSym(p.currency)}${nf.format(Math.round(u.price / u.sqm))}</dd></div>` : ''}</dl>
      ${p.sample ? '<p class="demo-note"><i class="ti ti-info-circle"></i>דירה לדוגמה. הנתונים והמחיר להמחשה בלבד.</p>' : ''}
      <div class="tv-actions">${u.status !== 'sold' ? `<button class="btn btn-primary" data-unit-lead="${u.id}"><i class="ti ti-message"></i>אני מעוניין/ת בדירה</button>` : ''}
        <button class="btn btn-line" data-ucmp="${u.id}" aria-pressed="${PRJ.cmp.includes(u.id)}"><i class="ti ti-columns"></i>${PRJ.cmp.includes(u.id) ? 'בהשוואה' : 'להשוואה'}</button>
        ${u.price && (!p.currency || p.currency === 'ILS') ? `<button class="btn btn-line" data-unit-mort="${u.id}"><i class="ti ti-calculator"></i>מחשבון משכנתא</button>` : ''}
        <a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(unitShareText(p, [u]))}"><i class="ti ti-brand-whatsapp"></i>שליחה בוואטסאפ</a></div></div></div>` });
}
function unitShareText(p, units) {
  const line = u => `• ${u.number ? 'דירה ' + u.number : ''} בניין ${u.building}: ${u.rooms || '?'} חד׳, ${u.sqm || '?'} מ״ר, קומה ${u.floor != null ? u.floor : '?'}${unitOut(u) ? ', ' + unitOut(u) : ''} — ${UNIT_ST[u.status][0]}${u.price && u.status !== 'sold' ? ', ' + moneyIn(p.currency, u.price) : ''}`;
  return `${p.name} (${p.city})${p.sample ? ' — דוגמה' : ''}\n${units.map(line).join('\n')}\n${location.origin + location.pathname}#projects`;
}
function openUnitCompare() {
  const p = prjById(PRJ.cur); if (!p) return;
  const us = PRJ.cmp.map(id => p.units.find(u => u.id === id)).filter(Boolean); if (us.length < 2) return;
  const rows = [['בניין', u => u.building], ['מצב', u => UNIT_ST[u.status][0]], ['חדרים', u => u.rooms || '—'], ['שטח', u => u.sqm ? u.sqm + ' מ״ר' : '—', u => u.sqm || 0],
    ['מרפסת / גינה', u => unitOut(u) || '—', u => u.outdoor_sqm || 0], ['קומה', u => u.floor != null ? u.floor : '—'], ['כיוון', u => u.direction || '—'],
    ['מחיר', u => u.status === 'sold' ? '—' : unitPrice(u)], ['מחיר למ״ר', u => u.price && u.sqm ? curSym(p.currency) + nf.format(Math.round(u.price / u.sqm)) : '—', u => u.price && u.sqm ? -u.price / u.sqm : -Infinity]];
  const body = () => rows.map(([t, fmt, best]) => {
    const vals = us.map(fmt); if (PRJ.diff && vals.every(v => String(v) === String(vals[0]))) return '';
    const b = best ? Math.max(...us.map(best)) : null;
    return `<tr><th>${t}</th>${us.map((u, i) => `<td class="${best && best(u) === b && b !== 0 && b !== -Infinity && us.filter(x => best(x) === b).length < us.length ? 'best' : ''}">${escH(String(vals[i]))}${best && best(u) === b && b !== 0 && b !== -Infinity && us.filter(x => best(x) === b).length < us.length ? ' <i class="ti ti-star-filled" aria-label="הכי טוב"></i>' : ''}</td>`).join('')}</tr>`;
  }).join('');
  openDlg('html', { wide: true, html: `<h3 id="dlgTitle">השוואת דירות · ${escH(p.name)}</h3>
    <div class="ucmp-top"><label class="chk"><input type="checkbox" id="uDiff"${PRJ.diff ? ' checked' : ''}><span>רק הבדלים</span></label>
      <a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(unitShareText(p, us))}"><i class="ti ti-brand-whatsapp"></i>שליחה בוואטסאפ</a></div>
    <div class="cp-wrap"><table class="ucmp-table"><thead><tr><th></th>${us.map(u => `<th><div class="ucmp-plan">${u.plan ? `<img src="${escH(u.plan)}" alt="">` : planSVG(u)}</div>דירה ${escH(u.number)}</th>`).join('')}</tr></thead><tbody id="uCmpBody">${body()}</tbody></table></div>
    ${p.sample ? '<p class="sm">נתוני דוגמה. התוכניות הן סכמות להמחשה.</p>' : ''}`,
    after() { $('#uDiff').addEventListener('change', e => { PRJ.diff = e.target.checked; $('#uCmpBody').innerHTML = body(); }); } });
}
function toggleUnitCmp(id) {
  id = +id || id; const i = PRJ.cmp.indexOf(id);
  if (i >= 0) PRJ.cmp.splice(i, 1); else { if (PRJ.cmp.length >= 3) { toast('אפשר להשוות עד 3 דירות'); return; } PRJ.cmp.push(id); }
  renderUnits(); $$('#dlgBody [data-ucmp]').forEach(b => { const on = PRJ.cmp.includes(+b.dataset.ucmp || b.dataset.ucmp); b.setAttribute('aria-pressed', on); b.innerHTML = `<i class="ti ti-columns"></i>${on ? 'בהשוואה' : 'להשוואה'}`; });
}
function openUnitLead(u) {
  const p = prjById(PRJ.cur);
  openDlg('html', { html: `<h3 id="dlgTitle">התעניינות: ${unitTitle(u)}</h3><p class="tv-sub">${escH(p.name)}. הפרטים יועברו ליזם${p.sample ? ' (בפרויקט לדוגמה — לא נשלח לאף יזם)' : ''}.</p>
    <form id="unitLeadForm" class="adv-form" novalidate><label>שם *<input name="name" required maxlength="80" autocomplete="name"></label>
      <label>טלפון *<input name="phone" type="tel" required inputmode="tel" dir="ltr" maxlength="30" autocomplete="tel"></label><label>הודעה<textarea name="msg" rows="3" maxlength="1000"></textarea></label>${HONEY}
      <label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>
      <div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit">שליחה</button></form>`,
    after() {
      const f = $('#unitLeadForm'), valid = bindValidation(f), opened = Date.now();
      f.addEventListener('submit', async e => {
        e.preventDefault(); if (!valid()) { $('[aria-invalid=true]', f)?.focus(); return; }
        const b = $('button[type=submit]', f); b.disabled = true;
        const d = Object.fromEntries(new FormData(f)); d.project = p.name; d.unit = `דירה ${u.number}, בניין ${u.building}, ${u.rooms} חד׳, ${u.sqm} מ״ר`;
        const r = await submitLead('unit', d, opened);
        if (FAIL[r]) { const err = $('.form-err', f); err.textContent = FAIL[r]; err.hidden = false; b.disabled = false; return; }
        f.outerHTML = `<p class="form-ok"><i class="ti ti-circle-check"></i>${OK[r] || OK.sent}</p>`;
      });
    } });
}
async function loadProjects() {
  try {
    const rows = await Backend.publicProjects();
    PRJ.list = [...rows.map(p => ({ ...noTags(p), id: 'p' + p.id, sample: false, country: p.country || 'IL', currency: p.currency || 'ILS', units: (p.units || []).map(u => ({ ...noTags(u), rooms: u.rooms != null ? +u.rooms : null })) })), ...SAMPLE_PROJECTS, ...SAMPLE_ABROAD];   // SAMPLE_ABROAD מוגדר ב-app28.js (נטען לפני שהפונקציה רצה)
    dispatchEvent(new Event('np:projects'));
    if (curView === 'projects') renderProjects();
  } catch (e) { console.warn('טעינת פרויקטים נכשלה', e); }
}
function startProjectPublish() {
  const u = Backend.user();
  if (!u) { openAuth({ role: 'developer', title: 'הצטרפות יזמים וקבלנים', next: 'project' }); return; }
  if (!['developer', 'admin'].includes(u.role)) { toast('פרסום פרויקטים פתוח ליזמים וקבלנים. אפשר לשנות את התפקיד בפרופיל.'); goTo('account'); return; }
  goTo('account'); setTimeout(() => openProjectEditor(), 200);
}

/* ===================== צד היזם: "הפרויקטים שלי" ===================== */
async function renderMyProjects(root) {
  const u = Backend.user(); if (!u || !['developer', 'admin'].includes(u.role) || !Backend.myProjects) return;
  const list = await Backend.myProjects().catch(() => []);
  const units = await Promise.all(list.map(p => Backend.projectUnits(p.id).catch(() => [])));
  const sec = document.createElement('section'); sec.className = 'panel prj-acc';
  sec.innerHTML = `<div class="prj-acc-head"><h2 class="acc-h2"><i class="ti ti-building-skyscraper"></i> הפרויקטים שלי <small>${list.length}</small></h2><button class="btn btn-primary" data-prj-new><i class="ti ti-building-plus"></i>פרויקט חדש</button></div>
    ${list.length ? `<div class="acc-list">${list.map((p, i) => { const us = units[i], av = us.filter(x => x.status === 'available').length;
      return `<article class="acc-row"><div class="acc-ph"><i class="ti ti-building"></i></div><div class="acc-main"><b>${escH(p.name)}</b><span>${escH(p.city)} · ${us.length} דירות · ${av} פנויות</span>
        <span class="st st-${p.status}">${STATUS_LABEL[p.status]}</span>${p.status === 'rejected' && p.reject_reason ? `<small class="tv-err">סיבה: ${escH(p.reject_reason)}</small>` : ''}</div>
        <div class="acc-btns"><button class="tl" data-prj-units="${p.id}"><i class="ti ti-table"></i>דירות ומצב</button><button class="tl" data-prj-edit="${p.id}"><i class="ti ti-pencil"></i>פרטי הפרויקט</button>${p.status === 'approved' ? `<button class="tl" data-prj-view="p${p.id}"><i class="ti ti-eye"></i>צפייה</button>` : ''}${p.status !== 'removed' ? `<button class="tl" data-prj-remove="${p.id}"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : ''}</div></article>`; }).join('')}</div>`
      : '<p class="tv-hint">עוד אין פרויקטים. פותחים פרויקט, מוסיפים את הדירות, ומעדכנים מה פנוי ומה נמכר — הגולשים רואים את זה מיד.</p>'}
    <p class="prj-quote-line">רוצים חשיפה גדולה יותר? <button type="button" class="tl" data-prj-quote>הצעת מחיר לפרסום</button></p>
    <div id="prjEditor"></div>`;
  const grid = $('.acc-grid', root); if (grid) grid.after(sec); else root.append(sec);
}
/* טופס הפרויקט וטופס המודעה (נכס/רכב) משתמשים באותם ACC.newPhotos / ACC.video ובאותם מזהים, לכן לא פותחים אחד מעל השני:
   בלי זה שמירת הפרויקט אחרי טופס מודעה מחקה את התמונות והסרטון שלו */
function closePrjForm() {
  const f = $('#prjForm'); if (!f) return true;
  const changed = formDirty(f) || ACC.newPhotos.length || ACC.newVideo || f._was !== JSON.stringify([ACC.keptPhotos, ACC.video]);
  if (changed && !confirm('בטופס הפרויקט יש שינויים שלא נשמרו. לסגור אותו בלי לשמור?')) return false;
  $('#prjEditor').innerHTML = ''; return true;
}
async function openProjectEditor(id) {
  const box = $('#prjEditor'); if (!box) return;
  const u = Backend.user(); if (profileIncomplete(u)) { toast('קודם משלימים את הפרופיל'); return; }
  const p = id ? (await Backend.myProjects()).find(x => String(x.id) === String(id)) : null;
  ACC.editing = null; const le = $('#lstEditor'); if (le) le.innerHTML = '';
  ACC.newPhotos = []; ACC.keptPhotos = p ? [...(p.photos || [])] : []; ACC.video = p && p.video || null; ACC.newVideo = null;
  const v = k => escH(p && p[k] != null ? p[k] : '');
  box.innerHTML = `<form id="prjForm" class="adv-form adv-req lst-form" novalidate><h3 class="acc-h2">${p ? 'פרטי הפרויקט' : 'פרויקט חדש'}</h3>
    ${p && p.status === 'approved' ? '<p class="demo-note"><i class="ti ti-info-circle"></i>הפרויקט באוויר. שינוי בפרטים מחזיר אותו לבדיקה קצרה. עדכון מצב דירות ומחירים — לא.</p>' : ''}
    <label><span>שם הפרויקט *</span><input name="name" required maxlength="80" value="${v('name')}"></label>
    <div class="adv-2"><label><span>עיר *</span><input name="city" required maxlength="40" data-ac="city" value="${v('city')}" autocomplete="off"></label><label><span>שכונה</span><input name="hood" maxlength="60" value="${v('hood')}"></label></div>
    <datalist id="carCitiesP">${Object.keys(CITY_CENTER).map(x => `<option value="${x}">`).join('')}</datalist>
    <div class="adv-2"><label><span>מדינה</span><select name="country">${[['IL', 'ישראל'], ...AB.map(c => [c.code, c.name])].map(([k, t]) => `<option value="${k}"${(p ? p.country || 'IL' : 'IL') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>מטבע המחירים</span><select name="currency">${Object.keys(CUR_SYM).map(k => `<option value="${k}"${(p ? p.currency || 'ILS' : 'ILS') === k ? ' selected' : ''}>${k} ${CUR_SYM[k].trim()}</option>`).join('')}</select></label></div>
    <div class="adv-2"><label><span>סוג נכס</span><select name="prop_type"><option value="">לא צוין</option>${PRJ_TYPES.map(([k, t]) => `<option value="${k}"${p && p.prop_type === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>תשואה צפויה לפי היזם (%)</span><input name="exp_yield" type="number" min="0" max="30" step="0.1" inputmode="decimal" placeholder="לא חובה" value="${p && p.exp_yield != null ? escH(p.exp_yield) : ''}"></label></div>
    <div class="adv-2"><label><span>כתובת / מתחם</span><input name="address" maxlength="100" value="${v('address')}"></label><label><span>אכלוס משוער</span><input name="delivery" maxlength="40" placeholder="למשל: סוף 2027" value="${v('delivery')}"></label></div>
    <label><span>תיאור</span><textarea name="description" rows="4" maxlength="3000">${v('description')}</textarea></label>
    <fieldset><legend>הדמיות ותמונות (עד 8)</legend><div class="lst-photos" id="lstPhotos"></div>
      <label class="ed-drop"><input type="file" id="lstFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-photo-plus"></i><b>הוספת תמונות</b><span>הדמיות של הפרויקט מסומנות באתר כ"הדמיה" על ידיכם בתיאור.</span></label></fieldset>
    <fieldset><legend>סרטון קצר ל-Reels (לא חובה)</legend><div id="lstVideo"></div>
      <label class="ed-drop"><input type="file" id="lstVid" accept="video/mp4,video/webm,video/quicktime"><i class="ti ti-video-plus"></i><b>הוספת סרטון</b><span>סרטון אנכי מהטלפון, עד 60 שניות ועד 50MB. מופיע ב-Reels, בדף הבית ובעמוד הפרויקט.</span></label></fieldset>
    <label class="chk"><input type="checkbox" name="consent" required><span>אני מורשה לשווק את הפרויקט, הפרטים נכונים, ויש לי זכות להשתמש בתמונות *</span></label>
    <div class="form-err" role="alert" hidden></div>
    <div class="tv-actions"><button class="btn btn-primary btn-lg" type="submit"><i class="ti ti-send"></i>${p ? 'שמירה ושליחה לאישור' : 'שליחה לאישור'}</button><button class="btn btn-line" type="button" data-prj-cancel>ביטול</button></div></form>`;
  const f = $('#prjForm'), valid = bindValidation(f); f._was = JSON.stringify([ACC.keptPhotos, ACC.video]); renderEditorPhotos(); renderEditorVideo();
  $('#lstVid').addEventListener('change', async e => { const file = e.target.files[0]; e.target.value = ''; if (file) await pickEditorVideo(file); });
  f.country.addEventListener('change', () => { f.currency.value = { IL: 'ILS', AE: 'AED', US: 'USD', GE: 'USD' }[f.country.value] || 'EUR'; });
  $('#lstFiles').addEventListener('change', async e => {
    const files = [...e.target.files], room = 8 - ACC.keptPhotos.length - ACC.newPhotos.length;
    for (const file of files.slice(0, Math.max(0, room))) { try { const bm = await toBitmap(file), b = await encode(bm, 1800); if (bm.close) bm.close(); ACC.newPhotos.push(b); } catch (ex) { toast('תמונה אחת לא נקראה'); } }
    e.target.value = ''; renderEditorPhotos();
  });
  f.addEventListener('submit', async e => {
    e.preventDefault(); const err = $('.form-err', f); err.hidden = true;
    if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
    const fd = new FormData(f), b = $('button[type=submit]', f), label = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
    const row = { name: fd.get('name').trim(), city: fd.get('city').trim(), hood: fd.get('hood').trim() || null, address: fd.get('address').trim() || null, delivery: fd.get('delivery').trim() || null, description: fd.get('description').trim() || null, country: fd.get('country') || 'IL', currency: fd.get('currency') || 'ILS' };
    const pt = fd.get('prop_type') || null, ey = fd.get('exp_yield') === '' ? null : Math.min(30, Math.max(0, Math.round(+fd.get('exp_yield') * 10) / 10));
    if (pt || (p && 'prop_type' in p)) row.prop_type = pt;   // נשלח רק כשיש ערך או כשהעמודה כבר קיימת (לפני מיגרציה 027 השרת לא מכיר אותה)
    if (ey != null || (p && 'exp_yield' in p)) row.exp_yield = ey;
    try {
      if (ACC.newVideo || ACC.video || (p && p.video)) row.video = ACC.newVideo ? await Backend.uploadVideo(ACC.newVideo) : ACC.video;   // כמו למעלה: נשלח רק כשיש מה לשמור (עמודה מ-033)
      const up = ACC.newPhotos.length ? await Backend.uploadPhotos(ACC.newPhotos) : []; row.photos = [...ACC.keptPhotos, ...up]; if (p) row.id = p.id;
      let saved = null; const lost = [];
      while (!saved) {
        try { saved = await Backend.saveProject(row); }
        catch (e1) {   // השרת עוד לא מכיר עמודה (לפני 027 / 033): מוותרים רק עליה
          const k = ['video', 'prop_type', 'exp_yield'].find(x => x in row && String(e1 && e1.message).includes(`'${x}'`)); if (!k) throw e1;
          if (k === 'video' && ACC.newVideo && Backend._rmFiles) { await Backend._rmFiles([row.video]); UP_DONE.delete(ACC.newVideo); }
          delete row[k]; lost.push(k);
        }
      }
      toast((p ? 'נשמר ונשלח לאישור' + (lost.length ? '.' : '') : 'הפרויקט נשלח לאישור. עכשיו מוסיפים את הדירות.') + (lost.includes('video') ? ' הסרטון עוד לא נשמר. אפשר להוסיף אותו מאוחר יותר.' : lost.length ? ' סוג הנכס והתשואה עוד לא נשמרים בשרת.' : ''));
      await renderAccount(); if (!p) setTimeout(() => openUnitsEditor(saved.id), 150);
    } catch (ex) { console.warn(ex); b.disabled = false; b.innerHTML = label; err.textContent = 'השמירה נכשלה. בדקו חיבור ונסו שוב.'; err.hidden = false; }
  });
  box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
const UE = { pid: null, rows: [], plans: new Map(), live: false };   // live: הפרויקט באוויר, ותוכנית חדשה תחזיר אותו לאישור
const unitRowHTML = (r, i) => `<tr data-ue="${i}">
  <td><input name="building" maxlength="10" value="${escH(r.building || 'A')}" aria-label="בניין"></td><td><input name="number" maxlength="10" value="${escH(r.number || '')}" aria-label="מספר דירה" required></td>
  <td><input name="floor" type="number" min="-3" max="120" value="${r.floor != null ? r.floor : ''}" aria-label="קומה"></td><td><input name="rooms" type="number" min="1" max="20" step="0.5" value="${r.rooms || ''}" aria-label="חדרים"></td>
  <td><input name="sqm" type="number" min="1" max="9999" value="${r.sqm || ''}" aria-label="שטח"></td><td><input name="outdoor_sqm" type="number" min="0" max="9999" value="${r.outdoor_sqm || ''}" aria-label="שטח חוץ"></td>
  <td><select name="outdoor_type" aria-label="סוג שטח חוץ"><option value="">—</option>${OUTDOOR.map(o => `<option${r.outdoor_type === o ? ' selected' : ''}>${o}</option>`).join('')}</select></td>
  <td><select name="direction" aria-label="כיוון"><option value="">—</option>${DIRS.map(o => `<option${r.direction === o ? ' selected' : ''}>${o}</option>`).join('')}</select></td>
  <td><input name="price" type="number" min="0" max="999999999" step="1000" value="${r.price || ''}" aria-label="מחיר"></td>
  <td><select name="status" class="ue-st ${r.status || 'available'}" aria-label="מצב">${Object.entries(UNIT_ST).map(([k, [t]]) => `<option value="${k}"${(r.status || 'available') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
  <td><label class="ue-plan" title="תוכנית הדירה"><input type="file" accept="image/jpeg,image/png,image/webp" hidden data-ue-plan="${i}"><i class="ti ${r.plan || UE.plans.has(i) ? 'ti-photo-check' : 'ti-photo-plus'}"></i></label></td>
  <td><button type="button" class="tl" data-ue-del="${i}" aria-label="מחיקת שורה"><i class="ti ti-trash"></i></button></td></tr>`;
async function openUnitsEditor(pid) {
  const box = $('#prjEditor'); if (!box) return;
  const p = (await Backend.myProjects()).find(x => String(x.id) === String(pid)); if (!p) return;
  UE.live = p.status === 'approved' && (Backend.user() || {}).role !== 'admin'; UE.pid = p.id; UE.rows = (await Backend.projectUnits(p.id)).map(u => ({ ...u })); UE.plans = new Map();
  box.innerHTML = `<div class="ue"><h3 class="acc-h2"><i class="ti ti-table"></i> דירות ומצב · ${escH(p.name)}</h3>
    <p class="tv-hint">שינוי <b>מצב</b> של דירה קיימת נשמר מיד ומופיע לגולשים. שאר השינויים — בכפתור "שמירה". מחיר ריק = "מחיר בפנייה". תוכנית דירה חדשה עוברת אישור לפני שהיא מופיעה באתר.</p>
    <details class="ue-bulk"><summary><i class="ti ti-wand"></i>הוספה מהירה של קומות</summary><div class="ue-bulk-f">
      <label>בניין<input id="ubB" value="A" maxlength="10"></label><label>מקומה<input id="ubF1" type="number" value="1"></label><label>עד קומה<input id="ubF2" type="number" value="5"></label>
      <label>דירות בקומה<input id="ubN" type="number" value="4" min="1" max="20"></label><label>חדרים<input id="ubR" type="number" value="4" step="0.5"></label><label>מ״ר<input id="ubS" type="number" value="100"></label>
      <button type="button" class="btn btn-line" data-ue-bulk>הוספה</button></div></details>
    <div class="cp-wrap"><table class="ue-table"><thead><tr><th>בניין</th><th>מס׳</th><th>קומה</th><th>חדרים</th><th>מ״ר</th><th>חוץ מ״ר</th><th>סוג</th><th>כיוון</th><th>מחיר ₪</th><th>מצב</th><th>תוכנית</th><th></th></tr></thead><tbody id="ueBody"></tbody></table></div>
    <div class="form-err" role="alert" hidden id="ueErr"></div>
    <div class="tv-actions"><button type="button" class="btn btn-line" data-ue-add><i class="ti ti-plus"></i>הוספת דירה</button><button type="button" class="btn btn-primary btn-lg" data-ue-save><i class="ti ti-device-floppy"></i>שמירה</button><button type="button" class="btn btn-line" data-prj-cancel>סגירה</button></div></div>`;
  ueRender(); box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
function ueRender() { const b = $('#ueBody'); if (b) b.innerHTML = UE.rows.length ? UE.rows.map(unitRowHTML).join('') : '<tr><td colspan="12" class="tv-hint">עוד אין דירות. "הוספה מהירה של קומות" חוסכת הקלדה.</td></tr>'; }
function ueCollect() {   // קורא את הטבלה חזרה ל-UE.rows
  $$('#ueBody tr[data-ue]').forEach(tr => {
    const r = UE.rows[+tr.dataset.ue], g = n => $(`[name=${n}]`, tr).value.trim(), num = n => g(n) === '' ? null : +g(n);
    Object.assign(r, { building: g('building') || 'A', number: g('number'), floor: num('floor'), rooms: num('rooms'), sqm: num('sqm'), outdoor_sqm: num('outdoor_sqm'), outdoor_type: g('outdoor_type') || null, direction: g('direction') || null, price: num('price') || null, status: g('status') });
  });
}
async function ueSave() {
  ueCollect(); const err = $('#ueErr'); err.hidden = true;
  const seen = new Set();
  for (const r of UE.rows) { if (!r.number) { err.textContent = 'לכל דירה צריך מספר.'; err.hidden = false; return; } const k = r.building + '|' + r.number; if (seen.has(k)) { err.textContent = `דירה ${r.number} בבניין ${r.building} מופיעה פעמיים.`; err.hidden = false; return; } seen.add(k); }
  const live = UE.live; if (live && UE.plans.size && !confirm('תוכנית דירה חדשה צריכה אישור, ולכן הפרויקט ירד מהאתר עד שהמנהל יאשר אותו. לשמור?')) return;
  const btn = $('[data-ue-save]'); btn.disabled = true;
  try {
    for (const [i, blob] of UE.plans) { const [url] = await Backend.uploadPhotos([blob], true); if (UE.rows[i]) UE.rows[i].plan = url; }
    await Backend.saveUnits(UE.pid, UE.rows.map(({ updated_at, project_id, ...r }) => r)); UE.plans = new Map();
    await openUnitsEditor(UE.pid); loadProjects();
    if (live && !UE.live) {   // הפרויקט חזר לאישור: מעדכנים גם את השורה שלו ברשימה
      const r = $(`[data-prj-units="${UE.pid}"]`)?.closest('.acc-row'), st = r && $('.st', r), vw = r && $('[data-prj-view]', r);
      if (st) { st.className = 'st st-pending'; st.textContent = STATUS_LABEL.pending; } if (vw) vw.remove();
      toast('הדירות נשמרו. הפרויקט ממתין לאישור בגלל התוכנית החדשה.');
    } else toast('הדירות נשמרו');
  } catch (ex) { console.warn(ex); err.textContent = 'השמירה נכשלה. נסו שוב.'; err.hidden = false; btn.disabled = false; }
}

/* ===================== ניהול: פרויקטים לאישור ===================== */
async function admProjectsBlock(status) {
  const list = Backend.allProjects ? await Backend.allProjects(status).catch(() => []) : [];
  if (!list.length) return '';
  return `<h3 class="adm-sub"><i class="ti ti-building-skyscraper"></i>פרויקטים חדשים</h3>` + list.map(p => { const o = p.owner || {};
    return `<article class="adm-item${admWait(p)}">${admMedia(p, 'סרטון של הפרויקט', [...new Set((p.plans || []).map(u => u.plan).filter(Boolean))])}
      <div class="adm-main"><b>${escH(p.name)}</b><span>${escH(p.hood ? p.hood + ', ' : '')}${escH(p.city)} · ${p.unitCount || 0} דירות${p.delivery ? ' · אכלוס <span>' + escH(p.delivery) + '</span>' : ''}</span>${p.description ? `<p class="adm-desc">${escH(p.description)}</p>` : ''}
        <small>יזם: ${escH(o.full_name || '—')}${o.company ? ' · ' + escH(o.company) : ''}${o.phone ? ` · <span dir="ltr">${escH(o.phone)}</span>` : ''} · עודכן ${fmtDate(p.updated_at)}</small>
        <span class="st st-${p.status}">${STATUS_LABEL[p.status]}</span>${p.reject_reason ? `<small class="tv-err">סיבת דחייה: ${escH(p.reject_reason)}</small>` : ''}</div>
      <div class="adm-btns">${p.status === 'approved' ? `<button class="btn btn-line" data-adm-prj-status="${p.id}:removed">הורדה</button>` : `<button class="btn btn-primary" data-adm-prj-approve="${p.id}"><i class="ti ti-check"></i>אישור</button>${p.status === 'pending' ? `<button class="btn btn-line" data-adm-prj-reject="${p.id}"><i class="ti ti-x"></i>דחייה</button>` : ''}`}</div></article>`; }).join('');
}

function initProjects() {
  const root = $('#projectsRoot'); if (!root) return;
  addEventListener('hashchange', () => { if (location.hash === '#projects') renderProjects(); });
  if (location.hash === '#projects') renderProjects(); else renderProjects();
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-prj-publish]')) { startProjectPublish(); return; }
    if (t.closest('[data-prj-back]')) { e.preventDefault(); PRJ.cur = null; PRJ.cmp = []; renderProjects(); scrollTo(0, 0); return; }
    const pc = t.closest('[data-prj]'); if (pc) { PRJ.cur = pc.dataset.prj; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; renderProjects(); scrollTo(0, 0); return; }
    const uf = t.closest('[data-uf]'); if (uf) { const [k, v] = uf.dataset.uf.split(':'); PRJ.f[k] = v; $$(`[data-uf^="${k}:"]`, root).forEach(b => b.setAttribute('aria-pressed', b === uf)); renderUnits(); return; }
    if (t.closest('[data-ucmp-go]')) { openUnitCompare(); return; }
    if (t.closest('[data-ucmp-clear]')) { PRJ.cmp = []; renderUnits(); return; }
    const uc = t.closest('[data-ucmp]'); if (uc) { toggleUnitCmp(uc.dataset.ucmp); return; }
    const ur = t.closest('[data-unit]'); if (ur) openUnit(ur.dataset.unit);
  });
  root.addEventListener('keydown', e => { const c = e.target.closest('[data-prj],[data-unit]'); if (c && (e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); c.click(); } });
  root.addEventListener('input', e => {
    if (e.target.id === 'ufMin') { PRJ.f.min = +e.target.value; $('#ufMinO').textContent = PRJ.f.min ? PRJ.f.min + '+ מ״ר' : 'הכול'; renderUnits(); }
    if (e.target.id === 'ufQ') { PRJ.f.q = e.target.value; renderUnits(); }
  });
  // חלונות (מחוץ לעמוד) + החשבון + ניהול
  document.addEventListener('click', async e => {
    const t = e.target, p = prjById(PRJ.cur);
    const uc = t.closest('#dlgBody [data-ucmp]'); if (uc) { toggleUnitCmp(uc.dataset.ucmp); return; }
    const ul = t.closest('[data-unit-lead]'); if (ul && p) { openUnitLead(p.units.find(u => String(u.id) === ul.dataset.unitLead)); return; }
    const um = t.closest('[data-unit-mort]'); if (um && p) { const u = p.units.find(x => String(x.id) === um.dataset.unitMort), m = $('#mAmt'); closeDlg(); if (m) { m.value = Math.round(u.price * .75 / 50000) * 50000; m.dispatchEvent(new Event('input', { bubbles: true })); } goTo('calc'); toast('סכום ההלוואה הוגדר ל-75% ממחיר הדירה'); return; }
    if (t.closest('[data-prj-new]')) { openProjectEditor(); return; }
    const pe = t.closest('[data-prj-edit]'); if (pe) { openProjectEditor(pe.dataset.prjEdit); return; }
    const pr = t.closest('[data-prj-remove]'); if (pr) { if (confirm('להוריד את הפרויקט מהאתר? התמונות, הסרטון ותוכניות הדירות שלו יימחקו.')) { try { await Backend.removeProject(+pr.dataset.prjRemove || pr.dataset.prjRemove); toast('הפרויקט הורד'); await loadProjects(); renderAccount(); } catch (ex) { toast('ההורדה נכשלה'); } } return; }
    const pu = t.closest('[data-prj-units]'); if (pu) { openUnitsEditor(pu.dataset.prjUnits); return; }
    const pv = t.closest('[data-prj-view]'); if (pv) { await loadProjects(); PRJ.cur = pv.dataset.prjView; goTo('projects'); renderProjects(); return; }
    if (t.closest('[data-prj-cancel]')) { $('#prjEditor').innerHTML = ''; return; }
    if (t.closest('[data-ue-add]')) { ueCollect(); const l = UE.rows[UE.rows.length - 1] || {}; UE.rows.push({ building: l.building || 'A', number: '', floor: l.floor != null ? l.floor : 1, rooms: l.rooms || 4, sqm: l.sqm || null, status: 'available' }); ueRender(); return; }
    const ud = t.closest('[data-ue-del]'); if (ud) { ueCollect(); const x = +ud.dataset.ueDel; UE.rows.splice(x, 1); UE.plans = new Map([...UE.plans].filter(([i]) => i !== x).map(([i, b]) => [i > x ? i - 1 : i, b])); ueRender(); return; }
    if (t.closest('[data-ue-bulk]')) {
      ueCollect(); const v = id => $('#' + id).value, b = v('ubB').trim() || 'A', f1 = +v('ubF1'), f2 = +v('ubF2'), n = Math.min(20, Math.max(1, +v('ubN')));
      if (f2 < f1 || f2 - f1 > 60) { toast('טווח קומות לא תקין'); return; }
      let num = UE.rows.filter(r => r.building === b).reduce((m, r) => Math.max(m, +r.number || 0), 0);
      for (let fl = f1; fl <= f2; fl++) for (let k = 0; k < n; k++) UE.rows.push({ building: b, number: String(++num), floor: fl, rooms: +v('ubR') || null, sqm: +v('ubS') || null, status: 'available' });
      ueRender(); toast(`נוספו ${(f2 - f1 + 1) * n} דירות. אל תשכחו לשמור.`); return;
    }
    if (t.closest('[data-ue-save]')) { ueSave(); return; }
    // ניהול
    if (!t.closest('#adminRoot')) return;
    const id = x => +x || x;
    const ap = t.closest('[data-adm-prj-approve]'); if (ap) { await Backend.setProjectStatus(id(ap.dataset.admPrjApprove), 'approved'); toast('הפרויקט אושר ועלה לאתר'); renderAdmin(); loadProjects(); return; }
    const rj = t.closest('[data-adm-prj-reject]'); if (rj) { const why = prompt('סיבת הדחייה (היזם יראה אותה):', 'חסרים פרטים על הפרויקט'); if (why === null) return; await Backend.setProjectStatus(id(rj.dataset.admPrjReject), 'rejected', why.slice(0, 300)); renderAdmin(); return; }
    const st = t.closest('[data-adm-prj-status]'); if (st) { const [i, s] = st.dataset.admPrjStatus.split(':'); await Backend.setProjectStatus(id(i), s); renderAdmin(); loadProjects(); }
  });
  document.addEventListener('change', async e => {
    const pl = e.target.closest('[data-ue-plan]'); if (pl && pl.files[0]) { try { const bm = await toBitmap(pl.files[0]), b = await encode(bm, 1800); if (bm.close) bm.close(); ueCollect(); UE.plans.set(+pl.dataset.uePlan, b); ueRender(); toast('התוכנית תעלה בשמירה'); } catch (ex) { toast('הקובץ לא נקרא'); } return; }
    const s = e.target.closest('#ueBody select[name=status]'); if (s) {
      s.className = 'ue-st ' + s.value; const r = UE.rows[+s.closest('tr').dataset.ue];
      if (r && r.id) { try { await Backend.setUnitStatus(r.id, s.value); r.status = s.value; toast(`דירה ${r.number}: ${UNIT_ST[s.value][0]}`); loadProjects(); } catch (ex) { toast('העדכון נכשל'); } }
    }
  });
}
