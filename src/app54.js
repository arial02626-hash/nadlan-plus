/* =====================================================================
   חבילה 17 (23.12.2026): מעקב אחרי עסקים, וחיפוש מתווכים ופרויקטים לפי שם בשורת החיפוש הראשית
   - מעקב: כפתור בכרטיס במדריך ובדף העסק. צריך להיות מחובר. העסק רואה רק כמה עוקבים יש לו, לא מי.
     "במעקב שלי" במדריך מציג את העסקים שהמשתמש שמר. מסד הנתונים: supabase/migrations/033_home_projects_follow.sql
     (agency_follows, follow_agency). בלי 033 הכפתור והמספר מוסתרים (followers ריק).
   - חיפוש: bizIndex() מביא את רשימת העסקים פעם ב-5 דקות, רק כשנכנסים לשדה החיפוש (עד 100 עסקים — כמו המדריך).
   ===================================================================== */
const FOL = { on: false };
const folTxt = n => +n === 1 ? 'עוקב אחד' : `<b class="num">${nf.format(+n || 0)}</b> עוקבים`;
const folMine = slug => { const u = Backend.user(); return !!(u && u.store_slug && u.store_slug === slug); };
function folBtnHTML(b) {
  if (b.followers == null || folMine(b.slug)) return '';
  return `<button type="button" class="btn btn-line sm fol-btn" data-follow="${escH(b.slug)}" data-fol-name="${escH(b.name)}" aria-pressed="${!!b.mine}" aria-label="${b.mine ? 'במעקב' : 'לעקוב'}: ${escH(b.name)}"><i class="ti ${b.mine ? 'ti-user-check' : 'ti-user-plus'}" aria-hidden="true"></i><span>${b.mine ? 'במעקב' : 'לעקוב'}</span></button>`;
}
function folSync(slug, r) {
  if (AG.a && (AG.a.slug || AG.slug) === slug) Object.assign(AG.a, { followers: r.followers, following: !!r.following });   // דף העסק מצויר שוב מהנתונים האלה
  $$('[data-follow]').filter(b => b.dataset.follow === slug).forEach(b => {
    b.setAttribute('aria-pressed', String(!!r.following)); b.setAttribute('aria-label', `${r.following ? 'במעקב' : 'לעקוב'}: ${b.dataset.folName}`);
    $('i', b).className = 'ti ' + (r.following ? 'ti-user-check' : 'ti-user-plus'); $('span', b).textContent = r.following ? 'במעקב' : 'לעקוב';
  });
  $$('[data-fol-n]').filter(x => x.dataset.folN === slug).forEach(x => { x.innerHTML = folTxt(r.followers); (x.closest('li.fol-li') || x).hidden = !+r.followers; });
}
Object.assign(Live, {
  async followAgency(slug, on) { const { data, error } = await this.sb.rpc('follow_agency', { p_slug: slug, p_on: !!on }); if (error) throw error; return data; },
  async agencyDirectory(role, city, o = {}) {
    const a = { p_role: role || null, p_city: city || null }; if (o.q) a.p_q = o.q; if (o.mine) a.p_mine = true;
    let { data, error } = await this.sb.rpc('agency_directory', a);
    if (error && (o.q || o.mine) && /PGRST202|could not find/i.test(`${error.code} ${error.message}`)) {   // השרת עוד בלי 033: מסננים כאן
      if (o.mine) return [];
      ({ data, error } = await this.sb.rpc('agency_directory', { p_role: role || null, p_city: null })); if (!error) data = (data || []).filter(b => bizHit(b, normHe(o.q)));
    }
    if (error) throw error; return data || [];
  }
});
{
  const base = Demo.agencyDirectory, page = Demo.agencyPage;
  const fols = (d, id) => (d.follows || []).filter(x => x.a === id);
  Demo.agencyDirectory = async function (role, city, o = {}) {
    const d = this.db(), id = s => (d.users.find(u => u.store_slug === s) || {}).id;
    const src = o.mine && !role ? [...await base.call(this, null, city), ...await base.call(this, 'developer', city)] : await base.call(this, role, city);   // "במעקב שלי": גם יזמים
    let rows = src.map(b => ({ ...b, followers: fols(d, id(b.slug)).length, mine: fols(d, id(b.slug)).some(x => x.u === d.session) }));
    if (o.mine) rows = rows.filter(b => b.mine); if (o.q) rows = rows.filter(b => bizHit(b, normHe(o.q)));
    return rows;
  };
  Demo.agencyPage = async function (slug) {
    const a = await page.call(this, slug), d = this.db(), u = d.users.find(x => x.store_slug === slug); if (!a || !u) return a;
    return Object.assign(a, { followers: fols(d, u.id).length, following: fols(d, u.id).some(x => x.u === d.session) });
  };
  Demo.followAgency = async function (slug, on) {
    const d = this.db(), u = d.users.find(x => x.store_slug === slug && !x.blocked_at); if (!d.session || !u || u.id === d.session) throw new Error('not allowed');
    d.follows = (d.follows || []).filter(x => !(x.a === u.id && x.u === d.session)); if (on) d.follows.push({ a: u.id, u: d.session }); this.save(d);
    return { followers: fols(d, u.id).length, following: !!on };
  };
}
document.addEventListener('click', async e => {
  // "פרויקטים חדשים" בתפריט, בצ׳יפים ובדף הבית: תמיד הרשימה, גם אם קודם נפתח פרויקט אחד
  const pl = e.target.closest('a[href="#projects"],[data-go="projects"]'); if (pl && !pl.hasAttribute('data-prj-back') && PRJ.cur) { PRJ.cur = null; PRJ.cmp = []; if (curView === 'projects') renderProjects(); }
  const b = e.target.closest('[data-follow]'); if (!b) return;
  const slug = b.dataset.follow, on = b.getAttribute('aria-pressed') !== 'true';
  if (!Backend.user()) { openAuth({ title: 'כדי לעקוב אחרי עסק — קודם נכנסים', next: 'agency:' + slug }); return; }
  if (b._busy) return; b._busy = true; b.setAttribute('aria-busy', 'true');   // לא disabled: הפוקוס של המקלדת היה נעלם
  try {
    const r = await Backend.followAgency(slug, on); folSync(slug, r); toast(on ? 'העסק נוסף למעקב שלך' : 'העסק הוסר מהמעקב שלך');
    if (ADIR.mine && curView === 'agents' && !on) { await dirRender(); if (!dlg.open) $('#dirMine')?.focus(); }
  }
  catch (ex) { console.warn('מעקב', ex); toast('לא הצלחנו לעדכן את המעקב. נסו שוב.'); }
  finally { b._busy = false; b.removeAttribute('aria-busy'); }
});
{   // נכנסו או יצאו בזמן שהמדריך פתוח: מצב המעקב בכרטיסים מתעדכן (לא בכל חזרה ללשונית)
  let uid = null;
  Backend.onChange(() => { const u = Backend.user(), id = u ? u.id : null; if (id === uid) return; uid = id; if (!u) ADIR.mine = false; if (curView === 'agents') dirRender();
    const s = AG.slug; if (s && dlg.open && $('.ag-page', dlgBody)) Backend.agencyPage(s).then(a => { if (a && a.followers != null && AG.slug === s) folSync(s, a); }).catch(e => console.warn('מצב המעקב', e)); });   // גם בדף עסק פתוח
}

/* ---------- שורת החיפוש: "נכס, עיר או מתווך" ---------- */
const BIZ_IDX = { at: 0, rows: [], p: null };
function bizIndex() {
  if (BIZ_IDX.p && Date.now() - BIZ_IDX.at < 300000) return BIZ_IDX.p;
  BIZ_IDX.at = Date.now();
  return BIZ_IDX.p = (async () => { await agReady; BIZ_IDX.rows = await Backend.agencyDirectory(null, null); })().catch(e => { console.warn('רשימת העסקים', e); BIZ_IDX.p = null; });
}
const nameHit = (n, k) => { const s = ' ' + normHe(n); return s.includes(' ' + k) || (k.length > 2 && s.includes(k)); };
const bizHit = (b, k) => !k || nameHit(b.name, k);
function findBiz(text) {
  const k = normHe(text); if (k.length < 2) return [];
  const where = b => (b.areas || [])[0] ? ' · ' + b.areas[0] : '';
  return [...BIZ_IDX.rows.filter(b => bizHit(b, k)).slice(0, 3).map(b => ({ t: 'agent', own: true, role: b.role, slug: b.slug, n: b.name, s: (b.role === 'dealer' ? 'סוכנות רכב' : 'משרד תיווך') + where(b) })),
    ...PRJ.list.filter(p => nameHit(p.name, k)).slice(0, 2).map(p => ({ t: 'prj', own: !p.sample, id: p.id, n: p.name, s: 'פרויקט חדש · ' + p.city }))];
}
