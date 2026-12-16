/* =====================================================================
   נדל״ן בחו״ל — גרסה 2 (בהשראת מבנה מדור חו״ל ביד2, בלי להעתיק תוכן, מספרים או מודעות)
   - לשוניות מדינה + "כרטיס מדינה" עם נתונים בולטים (טווחים להמחשה מ-AB ב-app8.js, מסומנים).
   - פרויקטים בחו״ל: אותה מערכת פרויקטים (app23.js) עם country/currency. יזם בוחר מדינה ומטבע; מנהל מאשר.
   - שער מטבע חי (הבנק המרכזי האירופי, דרך api.frankfurter.dev — חינם, בלי מפתח) + מחיר משוער בשקלים.
   - השוואת עד 3 מדינות, התראה על פרויקטים חדשים במדינה, כתבות חו״ל.
   פרויקטים לדוגמה מסומנים "דוגמה" ושמותיהם בדויים.
   ===================================================================== */
const SAMPLE_ABROAD = [
  { id: 'ab1', sample: true, country: 'CY', currency: 'EUR', name: 'פרויקט לדוגמה בלרנקה', city: 'לרנקה', hood: 'ליד הטיילת', company: 'יזם לדוגמה', delivery: 'סוף 2027',
    description: 'בניין בן 5 קומות, דירות 1–3 חדרים. פרויקט לדוגמה בלבד: השם, הנתונים והמחירים בדויים להמחשה.', photos: [imgURL(CONFIG.buildings[2].image, 900)] },
  { id: 'ab2', sample: true, country: 'CY', currency: 'EUR', name: 'פרויקט לדוגמה בפאפוס', city: 'פאפוס', hood: 'גבעות', company: 'יזם לדוגמה', delivery: 'אמצע 2028',
    description: 'וילות ודירות גן. פרויקט לדוגמה בלבד: השם, הנתונים והמחירים בדויים להמחשה.', photos: [imgURL(LISTING_PHOTOS[5], 900)] },
  { id: 'ab3', sample: true, country: 'GR', currency: 'EUR', name: 'פרויקט לדוגמה באתונה', city: 'אתונה', hood: 'מרכז', company: 'יזם לדוגמה', delivery: '2027',
    description: 'שיפוץ בניין לשימור לדירות קטנות להשכרה. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[2], 900)] },
  { id: 'ab4', sample: true, country: 'PT', currency: 'EUR', name: 'פרויקט לדוגמה בפורטו', city: 'פורטו', hood: 'ליד הנהר', company: 'יזם לדוגמה', delivery: 'סוף 2028',
    description: 'בניין חדש, 2–4 חדרים. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[4], 900)] },
  { id: 'ab5', sample: true, country: 'GE', currency: 'USD', name: 'פרויקט לדוגמה בבטומי', city: 'בטומי', hood: 'קו ראשון לים', company: 'יזם לדוגמה', delivery: '2027',
    description: 'מגדל מגורים עם דירות סטודיו ו-2 חדרים. פרויקט לדוגמה בלבד: הנתונים בדויים.', photos: [imgURL(LISTING_PHOTOS[0], 900)] }
].map((p, i) => ({ ...p, units: sampleUnits(31 + i * 7, { CY: 3000, GR: 3200, PT: 4200, GE: 1500 }[p.country] || 3000).map(u => ({ ...u, building: u.building === 'B' ? 'B' : 'A', rooms: Math.max(1, u.rooms - 2), sqm: Math.round(u.sqm * .6), outdoor_sqm: Math.round(u.outdoor_sqm * .7), price: Math.round(u.price * .55 / 1000) * 1000 })) }));

PRJ.list.push(...SAMPLE_ABROAD);

const AB_EXTRA = {   // מה שלא היה ב-AB: שפה, מטבע, ומס רכישה בישראל (עובדה קבועה: לא חל על דירה בחו״ל)
  GR: { lang: 'יוונית', curc: 'EUR' }, CY: { lang: 'יוונית, אנגלית', curc: 'EUR' }, PT: { lang: 'פורטוגזית', curc: 'EUR' }, RO: { lang: 'רומנית', curc: 'EUR' },
  GE: { lang: 'גאורגית, רוסית', curc: 'USD' }, DE: { lang: 'גרמנית', curc: 'EUR' }, AE: { lang: 'ערבית, אנגלית', curc: 'AED' }, US: { lang: 'אנגלית', curc: 'USD' }
};
const ABX = { country: 'CY', cmp: [], rates: null, city: '', max: 0, rooms: 0 };

/* ----- שער מטבע: ECB דרך api.frankfurter.dev (v2), נשמר ל-12 שעות. AED צמוד לדולר (3.6725) ----- */
async function loadRates() {
  try { const c = JSON.parse(localStorage.getItem('np_fx') || 'null'); if (c && Date.now() - c.t < 12 * 36e5) return (ABX.rates = c); } catch (e) { /* ignore */ }
  try {
    const r = await fetch('https://api.frankfurter.dev/v2/rates?base=EUR&quotes=ILS,USD'); if (!r.ok) throw new Error(r.status);
    const arr = await r.json(), q = k => (arr.find(x => x.quote === k) || {}).rate;   // [{date, base, quote, rate}]
    const eur = q('ILS'), usd = eur / q('USD'); if (!(eur > 0 && usd > 0)) throw new Error('bad rates');
    ABX.rates = { EUR: eur, USD: usd, AED: usd / 3.6725, GBP: null, date: arr[0].date, t: Date.now() };
    localStorage.setItem('np_fx', JSON.stringify(ABX.rates));
  } catch (e) { ABX.rates = null; }
  return ABX.rates;
}
const toILS = (cur, n) => ABX.rates && ABX.rates[cur] ? n * ABX.rates[cur] : null;
const rateNote = () => ABX.rates ? `שער יציג ${new Date(ABX.rates.date).toLocaleDateString('he-IL')} (הבנק המרכזי האירופי). להמחשה — העסקה עצמה בשער של יום ההעברה.` : 'שער המטבע לא נטען כרגע.';

/* ----- לשוניות וכרטיס מדינה ----- */
const abProjects = code => (typeof PRJ !== 'undefined' ? PRJ.list : []).filter(p => p.country && p.country !== 'IL' && (!code || p.country === code));
function renderAbTabs() {
  const host = $('#abTabs'); if (!host) return;
  host.innerHTML = AB.map(c => { const n = abProjects(c.code).length; return `<button type="button" role="tab" data-abc="${c.code}" aria-selected="${ABX.country === c.code}"><span class="ab-code sm">${c.code}</span>${c.name}${n ? `<b>${n}</b>` : '<small>בקרוב</small>'}</button>`; }).join('');
}
function renderAbHero() {
  const host = $('#abHero'); if (!host) return;
  const c = AB.find(x => x.code === ABX.country), x = AB_EXTRA[c.code] || {}, r = ABX.rates && ABX.rates[x.curc];
  const n = abProjects(c.code).length;
  host.innerHTML = `<div class="ab-hero">
    <div class="abh-top"><div><p class="eyebrow">${c.name} · ${c.where}</p><h2>${c.name}: ${c.goals.includes('yield') ? 'השקעה ' : ''}${c.goals.includes('holiday') ? 'ונופש ' : ''}${c.goals.includes('move') ? 'ומעבר לגור' : ''}`.replace(/ $/, '') + `</h2></div>
      ${n ? `<a class="btn btn-primary" href="#abProjects"><i class="ti ti-building"></i>${n} פרויקטים</a>` : `<button type="button" class="btn btn-primary" data-ab-wait="${c.code}"><i class="ti ti-bell-plus"></i>עדכנו אותי על פרויקטים</button>`}</div>
    <div class="abh-kpis">
      ${DEMO_MODE ? `<div><b class="num">${c.cur}${c.budget[0]}K+</b><span>תקציב כניסה</span><small>המחשה</small></div>
      <div><b class="num">${c.yld}</b><span>תשואה ברוטו משכירות</span><small>המחשה</small></div>` : ''}
      <div><b>${c.fly}</b><span>זמן טיסה מתל אביב</span><small>טיסה ישירה, בערך</small></div>
      <div><b class="num">0%</b><span>מס רכישה בישראל</span><small>מס רכישה הישראלי לא חל על דירה בחו״ל. במדינה עצמה יש מסים ועלויות משלה.</small></div>
      <div><b class="num">${r ? '₪' + r.toFixed(2) : '—'}</b><span>1 ${x.curc} בשקלים</span><small>${ABX.rates ? 'שער יציג היום' : 'לא נטען'}</small></div>
    </div>
    <p class="sm">שפה: ${x.lang || '—'} · רמת מורכבות: ${'●'.repeat(c.cx)}${'○'.repeat(3 - c.cx)}${DEMO_MODE ? ' · הטווחים להמחשה בלבד ומשתנים לפי עיר, פרויקט ומועד.' : ''} מסים במדינה ובישראל — רק מול עורך דין ורואה חשבון.</p></div>`;
}

/* ----- פרויקטים בחו״ל ----- */
function abCardHTML(p) {
  const av = p.units.filter(u => u.status !== 'sold' && u.price), min = av.length ? Math.min(...av.map(u => u.price)) : 0;
  const rooms = p.units.map(u => +u.rooms).filter(Boolean), sqm = p.units.map(u => u.sqm).filter(Boolean), floors = Math.max(0, ...p.units.map(u => u.floor || 0)) + 1;
  const rng = a => a.length ? (Math.min(...a) === Math.max(...a) ? Math.min(...a) : `${Math.min(...a)}–${Math.max(...a)}`) : '—';
  const ils = min ? toILS(p.currency, min) : null, cn = (AB.find(c => c.code === p.country) || {}).name || '';
  return `<article class="card ab-prj${p.premium ? ' prem' : ''}" data-abp="${escH(p.id)}" tabindex="0" role="button" aria-label="${escH(p.name)}, ${escH(p.city)}">
    <div class="prj-ph">${p.photos && p.photos[0] ? `<img src="${escH(p.photos[0])}" alt="" loading="lazy">` : '<i class="ti ti-building-skyscraper"></i>'}${p.sample ? '<span class="rl-chip dark">דוגמה</span>' : ''}${p.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}</div>
    <div class="prj-body">${min ? `<div class="abp-from"><small>החל מ-</small><b class="num">${moneyIn(p.currency, min)}</b>${ils ? `<small class="num">≈ ${short(Math.round(ils / 1000) * 1000)}</small>` : ''}</div>` : ''}
      <small class="abp-dev">${escH(p.company || '')}</small><h3>${escH(p.name)}</h3><p class="where"><i class="ti ti-map-pin"></i>${escH(p.city)}, ${cn}</p>
      <div class="abp-facts"><span><i class="ti ti-bed"></i>${rng(rooms)} חד׳</span><span><i class="ti ti-stairs"></i>${floors} קומות</span><span><i class="ti ti-ruler-2"></i>${rng(sqm)} מ״ר</span>${p.delivery ? `<span><i class="ti ti-calendar"></i>${escH(p.delivery)}</span>` : ''}</div></div></article>`;
}
function renderAbProjects() {
  const host = $('#abProjects'); if (!host) return;
  const all = abProjects(ABX.country), cities = [...new Set(all.map(p => p.city))], cur = (AB_EXTRA[ABX.country] || {}).curc || 'EUR';
  const list = all.filter(p => (!ABX.city || p.city === ABX.city) && (!ABX.max || p.units.some(u => u.status !== 'sold' && u.price && u.price <= ABX.max)) && (!ABX.rooms || p.units.some(u => +u.rooms >= ABX.rooms)));
  const c = AB.find(x => x.code === ABX.country);
  host.innerHTML = `<div class="sec-head"><div><h2>פרויקטים ב${c.name}</h2><p class="lead">יזמים מפרסמים, אנחנו בודקים לפני שעולה. מחירים במטבע המקומי, ובשקלים לפי השער היציג.</p></div></div>
    ${all.length ? `<div class="car-bar">
      <label class="y-sel"><span>עיר</span><select id="abxCity"><option value="">הכול</option>${cities.map(x => `<option${ABX.city === x ? ' selected' : ''}>${escH(x)}</option>`).join('')}</select></label>
      <label class="y-sel"><span>עד מחיר</span><select id="abxMax"><option value="0">ללא הגבלה</option>${[100000, 150000, 200000, 300000, 500000].map(v => `<option value="${v}"${ABX.max === v ? ' selected' : ''}>${moneyIn(cur, v)}</option>`).join('')}</select></label>
      <label class="y-sel"><span>חדרים</span><select id="abxRooms"><option value="0">הכול</option>${[1, 2, 3, 4].map(v => `<option value="${v}"${ABX.rooms === v ? ' selected' : ''}>${v}+</option>`).join('')}</select></label>
      <span class="car-count">${list.length} פרויקטים</span></div>
      <div class="prj-grid">${list.map(abCardHTML).join('') || '<p class="empty">אין פרויקטים שמתאימים לסינון.</p>'}</div>
      <p class="sm">${rateNote()}</p>`
    : `<div class="acc-empty panel"><i class="ti ti-building-community"></i><p>עוד אין פרויקטים ב${c.name}. רוצים לשמוע כשיעלה פרויקט ראשון?</p><button type="button" class="btn btn-primary" data-ab-wait="${c.code}"><i class="ti ti-bell-plus"></i>עדכנו אותי</button></div>`}
    <div class="ab-dev-cta"><div><b><i class="ti ti-building-plus"></i>יזם או משווק בחו״ל?</b><span>מפרסמים פרויקט עם טבלת דירות, מצב בזמן אמת ושליחה בוואטסאפ — כמו פרויקטים בישראל.</span></div><button type="button" class="btn btn-line" data-prj-publish-ab>פרסום פרויקט</button></div>`;
}

/* ----- השוואת מדינות (עד 3) ----- */
function renderAbCmpBar() {
  const bar = $('#abCmpBar'); if (!bar) return;
  bar.hidden = !ABX.cmp.length;
  bar.innerHTML = `<span>${ABX.cmp.map(k => AB.find(c => c.code === k).name).join(' · ')}</span><button type="button" class="btn btn-primary" data-abcmp-go ${ABX.cmp.length < 2 ? 'disabled' : ''}><i class="ti ti-columns"></i>השוואה</button><button type="button" class="btn btn-ghost" data-abcmp-clear>ניקוי</button>`;
  $$('[data-abcmp]').forEach(b => { const on = ABX.cmp.includes(b.dataset.abcmp); b.setAttribute('aria-pressed', on); b.innerHTML = `<i class="ti ${on ? 'ti-check' : 'ti-plus'}"></i>${on ? 'בהשוואה' : 'להשוואה'}`; });
}
function openAbCompare() {
  const cs = ABX.cmp.map(k => AB.find(c => c.code === k));
  const rows = [['אזורים', c => c.where], ...(DEMO_MODE ? [['תקציב כניסה (המחשה)', c => `${c.cur}${c.budget[0]}K–${c.budget[1]}K`], ['תשואה ברוטו (המחשה)', c => c.yld]] : []), ['טיסה', c => c.fly], ['שפה', c => (AB_EXTRA[c.code] || {}).lang || '—'],
    ['מטבע', c => (AB_EXTRA[c.code] || {}).curc || '—'], ['מורכבות', c => '●'.repeat(c.cx) + '○'.repeat(3 - c.cx)], ['מתאים ל', c => c.goals.map(g => ({ yield: 'תשואה', holiday: 'נופש', move: 'מעבר' })[g]).join(', ')],
    ['יתרונות', c => c.pros.join(' · ')], ['חסרונות', c => c.cons.join(' · ')], ['פרויקטים באתר', c => abProjects(c.code).length || 'בקרוב']];
  openDlg('html', { wide: true, html: `<h3 id="dlgTitle">השוואת מדינות</h3><div class="cp-wrap"><table class="ucmp-table ab-cmp"><thead><tr><th></th>${cs.map(c => `<th>${c.name}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([t, f]) => `<tr><th>${t}</th>${cs.map(c => `<td>${escH(String(f(c)))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="sm">הטווחים להמחשה בלבד, לא נתוני שוק מאומתים.</p>` });
}

function renderAbroadV2() { renderAbTabs(); renderAbHero(); renderAbProjects(); }
function initAbroadV2() {
  if (!$('#abTabs')) return;
  // כפתור "להשוואה" על כל כרטיס מדינה קיים (app8.js מצייר אותם)
  const addCmp = () => { $$('#abGrid .ab').forEach(card => { if ($('[data-abcmp]', card)) return; const code = $('[data-ab]', card)?.dataset.ab; if (code) card.insertAdjacentHTML('beforeend', `<button type="button" class="tl ab-cmp-btn" data-abcmp="${code}"></button>`); }); renderAbCmpBar(); };
  new MutationObserver(addCmp).observe($('#abGrid'), { childList: true }); addCmp();
  $('#abroad').addEventListener('click', e => {
    const t = e.target;
    const tab = t.closest('[data-abc]'); if (tab) { ABX.country = tab.dataset.abc; ABX.city = ''; ABX.max = 0; ABX.rooms = 0; renderAbroadV2(); syncAbCalc(); return; }
    const p = t.closest('[data-abp]'); if (p) { PRJ.cur = p.dataset.abp; PRJ.cmp = []; PRJ.f = { b: 'all', r: 'all', s: 'all', min: 0, q: '' }; goTo('projects'); renderProjects(); scrollTo(0, 0); return; }
    const w = t.closest('[data-ab-wait]'); if (w) { openDlg('waitlist'); setTimeout(() => { const f = $('#leadForm'), c = AB.find(x => x.code === w.dataset.abWait); const inp = f && f.querySelector('[name=country]'); if (inp) inp.value = c.name; }, 60); return; }
    if (t.closest('[data-prj-publish-ab]')) { if (typeof startProjectPublish === 'function') startProjectPublish(); return; }
    const cb = t.closest('[data-abcmp]'); if (cb) { const k = cb.dataset.abcmp, i = ABX.cmp.indexOf(k); if (i >= 0) ABX.cmp.splice(i, 1); else if (ABX.cmp.length >= 3) toast('אפשר להשוות עד 3 מדינות'); else ABX.cmp.push(k); renderAbCmpBar(); return; }
    if (t.closest('[data-abcmp-go]')) { openAbCompare(); return; }
    if (t.closest('[data-abcmp-clear]')) { ABX.cmp = []; renderAbCmpBar(); }
  });
  $('#abroad').addEventListener('change', e => {
    if (e.target.id === 'abxCity') { ABX.city = e.target.value; renderAbProjects(); }
    if (e.target.id === 'abxMax') { ABX.max = +e.target.value; renderAbProjects(); }
    if (e.target.id === 'abxRooms') { ABX.rooms = +e.target.value; renderAbProjects(); }
  });
  $('#abroad').addEventListener('keydown', e => { const p = e.target.closest('[data-abp]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); } });
  addEventListener('np:projects', renderAbroadV2);
  // מחשבון התשואה: שער חי ומטבע לפי המדינה
  $('#axCur')?.addEventListener('change', () => { const r = ABX.rates && ABX.rates[$('#axCur').value]; if (r) { $('#axRate').value = r.toFixed(2); $('#axRate').dispatchEvent(new Event('input', { bubbles: true })); } });
  renderAbroadV2();
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); loadRates().then(() => { renderAbroadV2(); syncAbCalc(); }); } });
  io.observe($('#abroad'));
}
function syncAbCalc() {   // מטבע ושער במחשבון לפי המדינה שנבחרה
  const curc = (AB_EXTRA[ABX.country] || {}).curc, sel = $('#axCur'); if (!sel || !curc || ![...sel.options].some(o => o.value === curc)) return;
  sel.value = curc; const r = ABX.rates && ABX.rates[curc]; if (r) $('#axRate').value = r.toFixed(2);
  const lab = $('#axRate')?.closest('label')?.querySelector('span'); if (lab && ABX.rates) lab.textContent = 'שער המטבע בשקלים (נטען אוטומטית, אפשר לשנות)';
  $('#axRate')?.dispatchEvent(new Event('input', { bubbles: true }));
}
