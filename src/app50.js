/* ============ חבילה 9 (17.12.2026): דפי מתווכים — דירוג, המלצות ונכסים שנמכרו/הושכרו ============
   דף העסק הציבורי ?agency=<כתובת> (app42) מקבל: "פעילים מאז", דירוג כוכבים והמלצות, ורשימת נכסים שנמכרו או הושכרו.
   - רק מי שפנה למשרד דרך האתר (שלח הודעה בצ׳אט או הגיש הצעת מחיר) יכול לדרג, פעם אחת לכל משרד.
     כל המלצה חדשה או ערוכה עוברת בדיקה של המנהל (admin.html) לפני שהיא מתפרסמת. המשרד יכול רק לדווח.
   - "סימון כנמכר/הושכר" ב"המודעות שלי": המודעה יורדת, ובדף העסק מופיעים רק סוג, חדרים, שטח, עיר, שכונה וחודש.
   - חלון מודעה: קישור קטן "לדף המשרד" עם הדירוג, כשלבעל המודעה יש דף עסק.
   מסד הנתונים: supabase/migrations/029_agency_reviews_sales.sql. בהדגמה: אותם כללים ב-localStorage, ומתחיל ריק.
   אין כאן המלצות או מכירות לדוגמה (כלל 6), ואין נתונים מובנים (JSON-LD) להמלצות. */
const REVIEW_ROLES = ['broker', 'developer', 'dealer'];
const RV_MAX = 600;
const RV_STATUS = { pending: 'ממתינה לאישור', approved: 'מפורסמת', rejected: 'נדחתה' };
const ilMonth = t => ilDay(new Date(t)).slice(0, 7) + '-01';
const monthTxt = m => { if (!m) return ''; const d = new Date(String(m).slice(0, 10) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const starsWord = n => n === 1 ? 'כוכב אחד' : `${n} כוכבים`;
function starsHTML(v, cls = '') {
  const h = Math.round((+v || 0) * 2) / 2;
  return `<span class="rv-st ${cls}" role="img" aria-label="${String(+v || 0).replace(/\.0$/, '')} מתוך 5 כוכבים">${[1, 2, 3, 4, 5].map(i => `<i class="ti ${i <= h ? 'ti-star-filled on' : i - .5 === h ? 'ti-star-half-filled on' : 'ti-star'}" aria-hidden="true"></i>`).join('')}</span>`;
}
const saleKind = s => s.prop_kind || 'נכס';
const saleLine = s => [s.rooms ? `${+s.rooms} חד׳` : '', s.sqm ? `${nf.format(s.sqm)} מ״ר` : ''].filter(Boolean).join(' · ');
const saleWhere = s => [s.hood, s.city].filter(Boolean).join(', ');
const saleInner = s => `<b>${escH(saleKind(s))}</b>${saleLine(s) ? `<span>${saleLine(s)}</span>` : ''}${saleWhere(s) ? `<span>${escH(saleWhere(s))}</span>` : ''}<span class="tag ag-out">${s.outcome === 'rented' ? 'הושכר' : 'נמכר'} · ${monthTxt(s.month || s.deal_month)}</span>`;

/* ----- שכבת הנתונים: שרת ----- */
Object.assign(Live, {
  async agencyExtras(slug) { const { data, error } = await this.sb.rpc('agency_extras', { p_slug: slug }); if (error) throw error; return data; },
  async saveReview(agentId, r) {
    const row = { stars: +r.stars, body: String(r.body || '').trim().slice(0, RV_MAX) || null, show_name: !!r.show_name };
    const { data: old, error: e1 } = await this.sb.from('agency_reviews').select('id').eq('agent_id', agentId).eq('author_id', this.session.user.id).maybeSingle(); if (e1) throw e1;
    const { error } = old ? await this.sb.from('agency_reviews').update(row).eq('id', old.id) : await this.sb.from('agency_reviews').insert({ ...row, agent_id: agentId });
    if (error) throw error;
  },
  async deleteReview(id) { const { error } = await this.sb.from('agency_reviews').delete().eq('id', id); if (error) throw error; },
  async flagReview(id, reason) { const { error } = await this.sb.rpc('flag_review', { p_id: +id, p_reason: String(reason || '').slice(0, 300) }); if (error) throw error; },
  async markSold(id, outcome) {
    const old = await this._oldRow('listings', id);
    const { data, error } = await this.sb.rpc('mark_listing_sold', { p_id: +id, p_outcome: outcome }); if (error) throw error;
    try { await this._takeDown('listings', id, old); await this._rmFiles(this._files(old)); } catch (e) { console.warn('ניקוי אחרי סימון', e); }   // כמו "הורדה": הקבצים נמחקים וגם הכתובות שלהם. המודעה כבר ירדה, לכן כישלון כאן לא מבטל
    return data;
  },
  async mySales() { const { data, error } = await this.sb.from('agency_sales').select('*').eq('owner_id', this.session.user.id).order('created_at', { ascending: false }).limit(200); if (error) throw error; return data || []; },
  async deleteSale(id) { const { error } = await this.sb.from('agency_sales').delete().eq('id', id); if (error) throw error; },
  async agencyCard(kind, id) { const { data, error } = await this.sb.rpc('agency_card', { p_kind: kind, p_id: +id }); if (error) throw error; return data || null; },
  // מנהל
  _rvSel: 'id, stars, body, show_name, status, reject_reason, flagged, flag_reason, created_at, updated_at, agent:profiles!agency_reviews_agent_id_fkey(full_name, company, store_slug), author:profiles!agency_reviews_author_id_fkey(full_name)',
  async pendingReviews() { const { data, error } = await this.sb.from('agency_reviews').select(this._rvSel).eq('status', 'pending').order('updated_at').limit(200); if (error) throw error; return data || []; },
  async flaggedReviews() { const { data, error } = await this.sb.from('agency_reviews').select(this._rvSel).eq('status', 'approved').eq('flagged', true).order('updated_at').limit(200); if (error) throw error; return data || []; },
  async setReviewStatus(id, status, reason) { const { error } = await this.sb.from('agency_reviews').update({ status, reject_reason: status === 'rejected' ? (reason || null) : null, flagged: false, flag_reason: null }).eq('id', id); if (error) throw error; },
  async unflagReview(id) { const { error } = await this.sb.from('agency_reviews').update({ flagged: false, flag_reason: null }).eq('id', id); if (error) throw error; }
});

/* ----- שכבת הנתונים: הדגמה (אותם כללים כמו בשרת) ----- */
const rvErr = (msg, code) => Object.assign(new Error(msg), { code });
Object.assign(Demo, {
  _agent(d, key) { return d.users.find(u => u.id === key) || d.users.find(u => u.store_slug === key && BIZ_ROLES.includes(u.role)) || null; },
  _canReview(d, me, agentId) {
    if (!me || !agentId || me.id === agentId || me.blocked_at) return false;
    const a = d.users.find(u => u.id === agentId); if (!a || !a.store_slug || !REVIEW_ROLES.includes(a.role) || a.blocked_at) return false;
    const chat = (d.convs || []).some(c => c.buyer_id === me.id && c.seller_id === agentId && (d.msgs || []).some(m => m.conversation_id === c.id && m.sender_id === me.id));
    return chat || (d.offers || []).some(o => o.buyer_id === me.id && o.seller_id === agentId);
  },
  async agencyExtras(slug) {
    const d = this.db(), a = d.users.find(u => u.store_slug === slug && BIZ_ROLES.includes(u.role)); if (!a) return null;
    const me = this.user(), all = d.reviews || [];
    const ok = all.filter(r => r.agent_id === a.id && r.status === 'approved').sort((x, y) => y.created_at.localeCompare(x.created_at));
    const mine = me && all.find(r => r.agent_id === a.id && r.author_id === me.id);
    return {
      since: ilMonth(a.created_at || Date.now()),
      rating: { avg: ok.length ? Math.round(ok.reduce((s, r) => s + r.stars, 0) / ok.length * 10) / 10 : null, count: ok.length, dist: [1, 2, 3, 4, 5].map(n => ok.filter(r => r.stars === n).length) },
      reviews: ok.slice(0, 50).map(r => ({ id: r.id, stars: r.stars, body: r.body, name: r.show_name ? (r.author_name || null) : null, month: ilMonth(r.created_at), mine: !!me && r.author_id === me.id, flagged: me && me.id === a.id ? !!r.flagged : null })),
      sales: (d.sales || []).filter(s => s.owner_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at)).slice(0, 50)
        .map(s => ({ id: s.id, outcome: s.outcome, prop_kind: s.prop_kind, city: s.city, hood: s.hood, rooms: s.rooms, sqm: s.sqm, month: s.deal_month })),
      me: me ? { can_review: this._canReview(d, me, a.id), is_agent: a.id === me.id, agent_id: a.id,
        my_review: mine ? { id: mine.id, stars: mine.stars, body: mine.body, show_name: mine.show_name, status: mine.status, reject_reason: mine.reject_reason } : null } : null
    };
  },
  async saveReview(agentKey, r) {
    const d = this.db(), me = this.user(); if (!me) throw rvErr('not signed in', '42501'); if (me.blocked_at) throw rvErr('blocked', '42501');
    const a = this._agent(d, agentKey), stars = +r.stars, body = String(r.body || '').trim();
    if (!a) throw rvErr('agency not found', 'P0002');
    if (!(stars >= 1 && stars <= 5 && Number.isInteger(stars))) throw rvErr('bad stars', '23514');
    if (body.length > RV_MAX) throw rvErr('too long', '23514');
    d.reviews = d.reviews || []; const now = new Date().toISOString(), old = d.reviews.find(x => x.agent_id === a.id && x.author_id === me.id);
    const patch = { stars, body: body || null, show_name: !!r.show_name, author_name: r.show_name ? (String(me.full_name || '').trim().split(/\s+/)[0].slice(0, 40) || null) : null, status: 'pending', reject_reason: null, flagged: false, flag_reason: null, updated_at: now };
    if (old) Object.assign(old, patch);   // עריכה: חוזרת לבדיקה; המשרד, הכותב והתאריך לא משתנים
    else { if (!this._canReview(d, me, a.id)) throw rvErr('new row violates row-level security policy', '42501'); d.reviews.push({ id: d.seq++, agent_id: a.id, author_id: me.id, created_at: now, ...patch }); }
    this.save(d);
  },
  async deleteReview(id) { const d = this.db(), me = this.user(), r = (d.reviews || []).find(x => x.id === +id); if (!r || !me || (r.author_id !== me.id && me.role !== 'admin')) return; d.reviews = d.reviews.filter(x => x !== r); this.save(d); },
  async flagReview(id, reason) {
    const d = this.db(), me = this.user(), r = (d.reviews || []).find(x => x.id === +id);
    if (!me || !r || r.agent_id !== me.id || r.status !== 'approved') throw rvErr('not allowed', '42501');
    r.flagged = true; r.flag_reason = String(reason || '').trim().slice(0, 300) || null; this.save(d);   // נשארת מפורסמת עד החלטת המנהל
  },
  async markSold(id, outcome) {
    const d = this.db(), me = this.user(); if (!me) throw rvErr('not signed in', '42501'); if (me.blocked_at) throw rvErr('blocked', '42501');
    if (!BIZ_ROLES.includes(me.role)) throw rvErr('not allowed', '42501');
    if (!['sold', 'rented'].includes(outcome)) throw rvErr('bad outcome', '22023');
    const l = d.listings.find(x => x.id === +id && x.owner_id === me.id && x.status === 'approved'); if (!l) throw rvErr('listing not found', 'P0002');
    d.sales = d.sales || []; const today = ilDay(new Date());
    if (d.sales.filter(s => s.owner_id === me.id && ilDay(new Date(s.created_at)) === today).length >= 30) throw rvErr('too many', '54000');
    const s = { id: d.seq++, owner_id: me.id, outcome, prop_kind: (l.kind || (['buy', 'rent'].includes(l.mode) ? 'דירה' : '')).slice(0, 30) || null, city: (l.city || '').slice(0, 40) || null, hood: (l.hood || '').slice(0, 60) || null,
      rooms: l.rooms != null ? +l.rooms : null, sqm: l.sqm || null, deal_month: ilMonth(Date.now()), created_at: new Date().toISOString() };
    d.sales.push(s); Object.assign(l, { status: 'removed', photos: [], video: null, plan: null }); l.updated_at = isoDay(Date.now()); this.save(d); return s.id;
  },
  async mySales() { const d = this.db(); return (d.sales || []).filter(s => s.owner_id === d.session).sort((a, b) => b.created_at.localeCompare(a.created_at)); },
  async deleteSale(id) { const d = this.db(), me = this.user(); d.sales = (d.sales || []).filter(s => !(s.id === +id && me && (s.owner_id === me.id || me.role === 'admin'))); this.save(d); },
  async agencyCard(kind, id) {
    const d = this.db(), t = { home: d.listings, car: d.cars || [], project: d.projects || [] }[kind] || [], it = t.find(x => String(x.id) === String(id) && x.status === 'approved'); if (!it) return null;
    const o = d.users.find(u => u.id === it.owner_id); if (!o || !o.store_slug || !BIZ_ROLES.includes(o.role)) return null;
    const ok = (d.reviews || []).filter(r => r.agent_id === o.id && r.status === 'approved');
    return { slug: o.store_slug, name: o.company || o.full_name, avg: ok.length ? Math.round(ok.reduce((s, r) => s + r.stars, 0) / ok.length * 10) / 10 : null, count: ok.length };
  },
  _rvAdmin() { const me = this.user(); if (!me || me.role !== 'admin') throw rvErr('not allowed', '42501'); },
  _rvRows(f) { const d = this.db(), u = id => d.users.find(x => x.id === id) || {}; return (d.reviews || []).filter(f).map(r => ({ ...r, agent: { full_name: u(r.agent_id).full_name, company: u(r.agent_id).company, store_slug: u(r.agent_id).store_slug }, author: { full_name: u(r.author_id).full_name } })); },
  async pendingReviews() { this._rvAdmin(); return this._rvRows(r => r.status === 'pending'); },
  async flaggedReviews() { this._rvAdmin(); return this._rvRows(r => r.status === 'approved' && r.flagged); },
  async setReviewStatus(id, status, reason) { this._rvAdmin(); const d = this.db(), r = (d.reviews || []).find(x => x.id === +id); if (!r) return; Object.assign(r, { status, reject_reason: status === 'rejected' ? (reason || null) : null, flagged: false, flag_reason: null, updated_at: new Date().toISOString() }); this.save(d); },
  async unflagReview(id) { this._rvAdmin(); const d = this.db(), r = (d.reviews || []).find(x => x.id === +id); if (!r) return; r.flagged = false; r.flag_reason = null; this.save(d); }
});

/* ----- דף העסק ----- */
const AG = { slug: null, a: null, x: null, edit: false, why: false };
let agReadyResolve; const agReady = new Promise(r => { agReadyResolve = r; }); setTimeout(() => agReadyResolve(), 15000);
const _initBackend9 = initBackend;
initBackend = async function () { try { await _initBackend9(); } finally { agReadyResolve(); } };   // דף העסק נפתח רק אחרי שהשרת והמודעות נטענו
openAgencyFromUrl = async function () {
  const slug = new URLSearchParams(location.search).get('agency'); if (!slug) return;
  await agReady; openAgency(slug.toLowerCase());
};
async function openAgency(slug) {
  let a = null, x = null;
  try { [a, x] = await Promise.all([Backend.agencyPage(slug), Backend.agencyExtras(slug).catch(e => { console.warn('דירוג והמלצות', e); return null; })]); } catch (e) { console.warn(e); }
  if (!a) { toast('דף העסק לא נמצא'); return; }
  Object.assign(AG, { slug, a, x, edit: false, why: false });
  if (a.cars.length && typeof CAR_LISTINGS !== 'undefined' && !CAR_LISTINGS.some(c => c.user)) await new Promise(r => { addEventListener('np:cars', r, { once: true }); setTimeout(r, 4000); });
  renderAgency();
}
async function agRefresh() { if (!AG.slug) return; try { AG.x = await Backend.agencyExtras(AG.slug); } catch (e) { console.warn(e); } renderAgency(); }
function agCtaHTML() {
  const x = AG.x, me = x && x.me, mr = me && me.my_review;
  if (!x || AG.a.role === 'admin') return '';
  if (me && me.is_agent) return '<p class="tc-note ag-own"><i class="ti ti-info-circle" aria-hidden="true"></i>זה דף העסק שלך. המלצות מתפרסמות אחרי בדיקה של NexIL. אם המלצה לא עומדת בכללים, אפשר לדווח עליה.</p>';
  if (AG.edit) return reviewFormHTML(mr);
  if (mr) return `<div class="rv-mine"><div class="rv-mine-h"><b>ההמלצה שלך</b><span class="st st-${escH(mr.status)}">${RV_STATUS[mr.status] || ''}</span></div>${starsHTML(mr.stars)}
    ${mr.body ? `<p class="rv-body" translate="no" dir="auto">${escH(mr.body)}</p>` : ''}${mr.status === 'rejected' && mr.reject_reason ? `<small class="tv-err">סיבה: ${escH(mr.reject_reason)}</small>` : ''}
    <div class="offer-acts"><button type="button" class="btn btn-line sm" data-rv-edit><i class="ti ti-pencil"></i>עריכה</button><button type="button" class="btn btn-ghost sm" data-rv-del="${mr.id}"><i class="ti ti-trash"></i>מחיקה</button></div>
    <p class="tc-note">עריכה שולחת את ההמלצה שוב לבדיקה.</p></div>`;
  return `<button type="button" class="btn btn-primary" data-rv-start><i class="ti ti-star"></i>דירוג והמלצה</button>
    ${AG.why ? '<p class="ag-why" tabindex="-1">אפשר לדרג ולהמליץ רק אחרי שפניתם לעסק הזה דרך NexIL: בצ׳אט על אחת המודעות שלו או בהצעת מחיר. כך ההמלצות באות רק מאנשים שהיו איתו בקשר.</p>' : ''}`;
}
function reviewFormHTML(mr) {
  const v = mr ? +mr.stars : 0, body = mr && mr.body || '';
  return `<form class="rv-form" id="rvForm" novalidate><h4 class="rv-form-h">${mr ? 'עריכת ההמלצה' : 'דירוג והמלצה'}</h4>
    <fieldset class="rv-pick-f"><legend>הדירוג שלך *</legend><div class="rv-pick">${[1, 2, 3, 4, 5].map(n => `<label class="rv-star${n <= v ? ' on' : ''}"><input type="radio" name="stars" value="${n}"${n === v ? ' checked' : ''} required><i class="ti ti-star-filled" aria-hidden="true"></i><span class="sr-only">${starsWord(n)}</span></label>`).join('')}</div></fieldset>
    <label class="rv-text"><span>מה הייתה החוויה שלך? (לא חובה)</span><textarea name="body" rows="4" maxlength="${RV_MAX}" aria-describedby="rvCount">${escH(body)}</textarea><small id="rvCount" class="rv-count">${body.length}/${RV_MAX} תווים</small></label>
    <label class="rv-chk"><input type="checkbox" name="show_name"${mr && mr.show_name ? ' checked' : ''}><span>להציג את השם הפרטי שלי ליד ההמלצה</span></label>
    <p class="tc-note">ההמלצה תפורסם אחרי בדיקה. כתבו על החוויה האישית שלכם, בלי עלבונות ובלי פרטים אישיים. <a href="?doc=terms" target="_blank" rel="noopener">כללי הדירוג וההמלצות בתקנון</a></p>
    <p class="form-err" role="alert" hidden></p>
    <div class="offer-acts"><button type="submit" class="btn btn-primary"><i class="ti ti-send"></i>שליחה</button><button type="button" class="btn btn-line" data-rv-cancel>ביטול</button></div></form>`;
}
function agRatingHTML(r) {
  if (!r || !r.count) return '<p class="tv-hint ag-norv">עדיין אין המלצות.</p>';
  const max = Math.max(1, ...r.dist);
  return `<div class="rv-sum"><div class="rv-avg"><b class="num">${(+r.avg).toFixed(1)}</b>${starsHTML(r.avg, 'lg')}<small>${r.count === 1 ? 'המלצה אחת' : `${nf.format(r.count)} המלצות`}</small></div>
    <ul class="rv-dist">${[5, 4, 3, 2, 1].map(n => { const c = r.dist[n - 1] || 0; return `<li aria-label="${starsWord(n)}: ${c}"><span aria-hidden="true">${n}<i class="ti ti-star-filled"></i></span><i class="rv-bar" aria-hidden="true"><i style="width:${Math.round(c / max * 100)}%"></i></i><span class="num" aria-hidden="true">${c}</span></li>`; }).join('')}</ul></div>`;
}
function renderAgency() {
  const { a, x } = AG; if (!a) return;
  const homes = a.homes.map(id => LISTINGS.find(l => l.id === 'u' + id)).filter(Boolean), cars = a.cars.map(id => (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + id)).filter(Boolean);
  const role = { broker: 'משרד תיווך', developer: 'יזם / קבלן', dealer: 'סוכנות רכב', admin: 'NexIL' }[a.role] || '';
  const me = x && x.me, sales = (x && x.sales) || [], reviews = (x && x.reviews) || [], active = a.homes.length + a.cars.length;
  const html = `<div class="ag-page"><div class="ag-head"><span class="ag-ic"><i class="ti ti-building-store"></i></span><div><h3 id="dlgTitle">${escH(a.name)}</h3><p class="sm">${role}${a.license ? ` · רישיון תיווך <span dir="ltr">${escH(a.license)}</span>` : ''}${a.person && a.person !== a.name ? ' · ' + escH(a.person) : ''}</p></div></div>
    <ul class="ag-facts">${x && x.since ? `<li><i class="ti ti-calendar" aria-hidden="true"></i>פעילים ב-NexIL מאז ${monthTxt(x.since)}</li>` : ''}<li><i class="ti ti-home" aria-hidden="true"></i><b class="num">${nf.format(active)}</b> ${active === 1 ? 'מודעה פעילה' : 'מודעות פעילות'}</li>${x ? `<li><i class="ti ti-circle-check" aria-hidden="true"></i><b class="num">${nf.format(sales.length)}</b> נמכרו או הושכרו</li>` : ''}</ul>
    ${a.about ? `<p class="ag-about"${UC(true)}>${escH(a.about)}</p>` : ''}
    ${x && a.role !== 'admin' ? `<section class="ag-sec" aria-labelledby="agRateH"><h4 id="agRateH">דירוג</h4>${agRatingHTML(x.rating)}<div class="ag-cta" id="agCta">${agCtaHTML()}</div></section>` : ''}
    <section class="ag-sec" aria-labelledby="agListH"><h4 id="agListH">${cars.length && !homes.length ? 'רכבים למכירה' : 'נכסים למכירה ולהשכרה'}</h4>
      <ul class="ag-list">${homes.map(l => `<li><button data-open-listing="${l.id}"><b class="num">${money(l)}</b><span>${escH(l.street)}, ${escH(l.city)}${l.rooms ? ` · ${l.rooms} חד׳` : ''}</span></button></li>`).join('')}
        ${cars.map(c => `<li><button data-open-car="${c.id}"><b class="num">${fmtPrice(c.price)}</b><span>${escH(c.make)} ${escH(c.model)} ${c.year} · ${escH(c.city || '')}</span></button></li>`).join('')}</ul>
      ${!homes.length && !cars.length ? '<p class="tv-hint">כרגע אין מודעות פעילות.</p>' : ''}</section>
    ${x && (a.role !== 'dealer' || sales.length) ? `<section class="ag-sec" aria-labelledby="agSoldH"><h4 id="agSoldH">נכסים שנמכרו או הושכרו</h4><p class="tc-note">לפי המשרד. בלי כתובת ובלי מחיר.</p>
      ${sales.length ? `<ul class="ag-sold-list">${sales.map(s => `<li class="ag-sold">${saleInner(s)}</li>`).join('')}</ul>` : '<p class="tv-hint">עדיין לא סומנו נכסים שנמכרו או הושכרו.</p>'}</section>` : ''}
    ${x && a.role !== 'admin' && reviews.length ? `<section class="ag-sec" aria-labelledby="agRvH"><h4 id="agRvH">המלצות</h4>
      ${reviews.length ? `<ul class="rv-list">${reviews.map(r => `<li class="rv-item">${starsHTML(r.stars)}${r.mine ? ' <span class="tag">ההמלצה שלך</span>' : ''}${r.body ? `<p class="rv-body" translate="no" dir="auto">${escH(r.body)}</p>` : ''}
        <small class="rv-meta">${r.name ? `<b>${escH(r.name)}</b> · ` : ''}פנה/תה דרך NexIL · ${monthTxt(r.month)}</small>${me && me.is_agent ? (r.flagged ? '<small class="rv-meta"><i class="ti ti-flag" aria-hidden="true"></i> דיווחת על ההמלצה. היא תיבדק.</small>' : `<button type="button" class="tl rv-flag" data-rv-flag="${r.id}"><i class="ti ti-flag"></i>דיווח על ההמלצה</button>`) : ''}</li>`).join('')}</ul>` : '<p class="tv-hint">עדיין אין המלצות.</p>'}</section>` : ''}</div>`;
  const cur = dlg.open && $('.ag-page', dlgBody);
  if (cur) { const st = [dlg.scrollTop, dlgBody.scrollTop]; cur.outerHTML = html; dlg.scrollTop = st[0]; dlgBody.scrollTop = st[1]; }
  else openDlg('html', { wide: true, kind: 'agency', html });
}
function agCtaRefresh(focus) { const c = $('#agCta'); if (!c) return; c.innerHTML = agCtaHTML(); const f = focus && $(focus, c); if (f) f.focus(); }
const rvErrTxt = ex => { const m = String(ex && (ex.message || ex.code) || ''), c = ex && ex.code;
  return /blocked/.test(m) ? 'החשבון חסום. לפרטים צרו קשר.' : c === '23505' || /duplicate|unique/.test(m) ? 'כבר כתבת המלצה לעסק הזה. אפשר לערוך אותה.'
    : c === '42501' || /row-level|not allowed/.test(m) ? 'אפשר לדרג רק אחרי פנייה לעסק דרך NexIL (צ׳אט או הצעת מחיר).' : 'השליחה לא הצליחה. נסו שוב בעוד רגע.'; };

document.addEventListener('click', async e => {
  const t = e.target;
  const al = t.closest('[data-agency-link]'); if (al && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openAgency(al.dataset.agencyLink); return; }
  if (!t.closest('.ag-page')) return;
  if (t.closest('[data-rv-start]')) {
    const me = AG.x && AG.x.me;
    if (!Backend.user()) { openAuth({ title: 'דירוג והמלצה — קודם נכנסים', next: 'agency:' + AG.slug }); return; }
    if (me && me.can_review) { AG.edit = true; agCtaRefresh('input[name=stars]'); } else { AG.why = true; agCtaRefresh('.ag-why'); }
    return;
  }
  if (t.closest('[data-rv-edit]')) { AG.edit = true; agCtaRefresh('input[name=stars]:checked'); return; }
  if (t.closest('[data-rv-cancel]')) { AG.edit = false; agCtaRefresh('[data-rv-start],[data-rv-edit]'); return; }
  const del = t.closest('[data-rv-del]');
  if (del) { if (!confirm('למחוק את ההמלצה שלך?\nאי אפשר לשחזר אותה.')) return; del.disabled = true;
    try { await Backend.deleteReview(+del.dataset.rvDel); toast('ההמלצה נמחקה'); AG.edit = false; await agRefresh(); const s = $('[data-rv-start]'); if (s) s.focus(); } catch (ex) { del.disabled = false; toast('המחיקה לא הצליחה. נסו שוב.'); } return; }
  const fl = t.closest('[data-rv-flag]');
  if (fl) { const why = prompt('מה הבעיה בהמלצה? (למשל: לא פנו אלינו, יש בה פרטים אישיים או עלבון)', ''); if (why === null) return; fl.disabled = true;
    try { await Backend.flagReview(+fl.dataset.rvFlag, why.trim()); toast('הדיווח נשלח. ההמלצה נשארת באתר עד שנבדוק אותה.'); const li = fl.parentElement; fl.outerHTML = '<small class="rv-meta" role="status" tabindex="-1" data-rv-flagged><i class="ti ti-flag" aria-hidden="true"></i> דיווחת על ההמלצה. היא תיבדק.</small>'; const st = li && $('[data-rv-flagged]', li); if (st) st.focus(); } catch (ex) { fl.disabled = false; toast('הדיווח לא נשלח. נסו שוב.'); } }
});
document.addEventListener('change', e => { const r = e.target.closest('#rvForm input[name=stars]'); if (!r) return; const v = +r.value; $$('#rvForm .rv-star').forEach((l, i) => l.classList.toggle('on', i < v)); });
document.addEventListener('input', e => { const ta = e.target.closest('#rvForm textarea[name=body]'), c = $('#rvCount'); if (ta && c) c.textContent = `${ta.value.length}/${RV_MAX} תווים`; });
document.addEventListener('submit', async e => {
  const f = e.target.closest('#rvForm'); if (!f) return; e.preventDefault();
  const er = $('.form-err', f), st = f.querySelector('input[name=stars]:checked'), b = $('button[type=submit]', f), me = AG.x && AG.x.me;
  er.hidden = true;
  if (!st) { er.textContent = 'בחרו דירוג מכוכב אחד עד 5 כוכבים.'; er.hidden = false; const r1 = f.querySelector('input[name=stars]'); if (r1) r1.focus(); return; }
  if (!me || !me.agent_id) { er.textContent = 'השליחה לא הצליחה. רעננו את הדף ונסו שוב.'; er.hidden = false; return; }
  b.disabled = true;
  try { await Backend.saveReview(me.agent_id, { stars: +st.value, body: f.body.value, show_name: f.show_name.checked }); AG.edit = false; toast('תודה! ההמלצה תפורסם אחרי בדיקה.'); await agRefresh(); const m = $('.rv-mine'); if (m) { m.tabIndex = -1; m.focus(); } }
  catch (ex) { console.warn(ex); b.disabled = false; er.textContent = rvErrTxt(ex); er.hidden = false; }
});
// אחרי כניסה מתוך דף העסק — חוזרים לדף העסק (ולא ל"החשבון שלי")
const _afterLogin9 = afterLogin;
afterLogin = function (o = {}) {
  const n = o.next || sessionStorage.getItem('np_next') || '';
  if (/^agency:/.test(n)) { sessionStorage.removeItem('np_next'); closeDlg(); toast('נכנסת בהצלחה'); setTimeout(() => openAgency(n.slice(7)), 200); return; }
  return _afterLogin9(o);
};
Backend.onChange(() => { if (AG.edit) return; if (dlg.open && $('.ag-page', dlgBody)) agRefresh(); });   // לא מוחקים טופס שעוד לא נשלח

/* ----- חלון מודעה: קישור קטן לדף המשרד (המקום שמור מראש, בלי קפיצה) ----- */
function agCardSlot(kind, id, role) {
  if (role && !BIZ_ROLES.includes(role)) return '';
  return `<p class="ag-card" data-agcard="${escH(kind)}:${escH(id)}" aria-live="polite"></p>`;
}
const AG_CARDS = new Map();
async function fillAgCards() {
  for (const el of $$('[data-agcard]:not([data-agdone])')) {
    el.dataset.agdone = '1';
    const [kind, id] = el.dataset.agcard.split(':'), k = kind + ':' + id;
    if (!AG_CARDS.has(k)) AG_CARDS.set(k, (Backend.agencyCard ? Backend.agencyCard(kind, id) : Promise.resolve(null)).catch(() => null));
    const c = await AG_CARDS.get(k); if (!c || !c.slug) continue;
    const prm = c.role === 'broker' ? 'agent' : c.role === 'dealer' ? 'dealer' : 'agency';   // חבילה 13: כתובת לפי סוג העסק
    el.innerHTML = `<a href="?${prm}=${encodeURIComponent(c.slug)}" data-agency-link="${escH(c.slug)}"><i class="ti ti-building-store" aria-hidden="true"></i><span class="ag-card-t">${c.role === 'dealer' ? 'לדף הסוכנות' : 'לדף המשרד'}${c.name ? ' · ' + escH(c.name) : ''}</span>${+c.count > 0 ? `<span class="ag-card-r" aria-label="דירוג ${(+c.avg).toFixed(1)} מתוך 5, ${+c.count === 1 ? 'המלצה אחת' : nf.format(c.count) + ' המלצות'}"><i class="ti ti-star-filled" aria-hidden="true"></i><span aria-hidden="true">${(+c.avg).toFixed(1)} (${nf.format(c.count)})</span></span>` : ''}</a>`;
    el.classList.add('on');
  }
}
let agCardRaf = 0;
new MutationObserver(() => { if (!agCardRaf) agCardRaf = requestAnimationFrame(() => { agCardRaf = 0; fillAgCards(); }); }).observe(document.body, { childList: true, subtree: true });

/* ----- "המודעות שלי": סימון כנמכר/הושכר ----- */
const _renderBumpUI9 = renderBumpUI;
renderBumpUI = async function (root) { try { await _renderBumpUI9(root); } finally { await renderSoldBtns(root); } };
async function renderSoldBtns(root) {
  const u = Backend.user(); if (!root || !u || !BIZ_ROLES.includes(u.role)) return;
  const homes = await Backend.myListings().catch(() => []);
  homes.filter(l => l.status === 'approved').forEach(l => {
    const row = $(`.acc-row[data-lid="${l.id}"]`, root), btns = row && $('.acc-btns', row); if (!btns || $('[data-sold]', btns)) return;
    const rent = l.mode === 'rent' || (l.mode === 'commercial' && l.sub === 'rent');
    btns.insertAdjacentHTML('beforeend', `<button class="tl it-sold" data-sold="${l.id}" data-sold-rent="${rent ? 1 : 0}"><i class="ti ti-circle-check"></i>סימון כנמכר/הושכר</button>`);
  });
}
function openSoldDlg(id, rent) {
  openDlg('html', { kind: 'sold', html: `<h3 id="dlgTitle"><i class="ti ti-circle-check"></i> סימון כנמכר או הושכר</h3>
    <form id="soldForm" class="sold-form" data-id="${+id}"><fieldset class="sold-pick"><legend>מה קרה עם הנכס?</legend>
      <label class="sold-opt"><input type="radio" name="outcome" value="sold"${rent ? '' : ' checked'}><span>נמכר</span></label>
      <label class="sold-opt"><input type="radio" name="outcome" value="rented"${rent ? ' checked' : ''}><span>הושכר</span></label></fieldset>
      <p>המודעה תרד מהאתר. בדף העסק שלך יופיע שהנכס נמכר או הושכר, עם סוג הנכס, חדרים, שטח, עיר, שכונה וחודש, <b>בלי כתובת ובלי מחיר</b>.</p>
      ${(Backend.user() || {}).store_slug ? '' : '<p class="tc-note">עדיין אין לך דף עסק. השורה תישמר ותופיע בדף אחרי שתגדירו לו כתובת באזור העסקים.</p>'}
      <p class="tc-note">הרשימה בדף העסק היא הצהרה שלך ומסומנת "לפי המשרד". אפשר למחוק שורה בכל רגע מאזור העסקים.</p>
      <p class="form-err" role="alert" hidden></p>
      <div class="offer-acts"><button type="submit" class="btn btn-primary"><i class="ti ti-check"></i>אישור</button><button type="button" class="btn btn-line" data-close>ביטול</button></div></form>` });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sold]'); if (b) openSoldDlg(b.dataset.sold, b.dataset.soldRent === '1'); });
document.addEventListener('submit', async e => {
  const f = e.target.closest('#soldForm'); if (!f) return; e.preventDefault();
  const er = $('.form-err', f), b = $('button[type=submit]', f), out = (f.querySelector('input[name=outcome]:checked') || {}).value;
  er.hidden = true; b.disabled = true;
  try {
    await Backend.markSold(+f.dataset.id, out); closeDlg(); toast(out === 'rented' ? 'סומן כהושכר. המודעה ירדה מהאתר.' : 'סומן כנמכר. המודעה ירדה מהאתר.');
    await renderAccount(); if (typeof loadUserListings === 'function') loadUserListings();
    const h = $('#accountRoot h1, #accountRoot h2'); if (h) { h.tabIndex = -1; h.focus(); }
  } catch (ex) {
    console.warn(ex); b.disabled = false; const m = String(ex && (ex.message || ex.code) || '');
    er.textContent = /too many|54000/.test(m) ? 'אפשר לסמן עד 30 נכסים ביום. נסו שוב מחר.' : /blocked/.test(m) ? 'החשבון חסום. לפרטים צרו קשר.' : /not found|P0002/.test(m) ? 'אפשר לסמן רק מודעה מאושרת שלך.' : 'הסימון לא הצליח. נסו שוב בעוד רגע.';
    er.hidden = false;
  }
});

/* ----- אזור העסקים: "נכסים שסימנתי כנמכרו" ----- */
const _renderBizArea9 = renderBizArea;
renderBizArea = async function (root) { await _renderBizArea9(root); await renderMySales(); };
async function renderMySales() {
  const sec = $('#bizArea'); if (!sec) return;
  let list; try { list = await Backend.mySales(); } catch (e) { console.warn('נכסים שנמכרו', e); return; }
  $$('.biz-sales', sec).forEach(x => x.remove());
  sec.insertAdjacentHTML('beforeend', `<details class="biz-blk biz-sales"${list.length ? ' open' : ''}><summary><b>נכסים שסימנתי כנמכרו</b> <small>${list.length}</small></summary>
    ${list.length ? `<ul class="ag-sold-list">${list.map(s => `<li class="ag-sold">${saleInner(s)}<button type="button" class="tl it-del" data-sale-del="${s.id}" aria-label="מחיקה מהרשימה: ${escH(saleKind(s))}${s.city ? ', ' + escH(s.city) : ''}"><i class="ti ti-trash"></i>מחיקה</button></li>`).join('')}</ul>`
      : '<p class="tv-hint">כשתסמנו מודעה מאושרת כ"נמכר" או "הושכר" ב"המודעות שלי", היא תופיע כאן ובדף העסק, בלי כתובת ובלי מחיר.</p>'}
    <p class="sm tc-note">בדף העסק הרשימה מסומנת "לפי המשרד".</p></details>`);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sale-del]'); if (!b) return;
  if (!confirm('למחוק את השורה מהרשימה בדף העסק?')) return; b.disabled = true;
  try { await Backend.deleteSale(+b.dataset.saleDel); toast('נמחק מהרשימה'); await renderMySales(); } catch (ex) { b.disabled = false; toast('המחיקה לא הצליחה. נסו שוב.'); }
});
