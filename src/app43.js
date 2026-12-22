/* ===== הקפצת מודעות + נתונים למוכר (אריאל, 11.12.2026) — 020_bumps_stats.sql =====
   חינם: הקפצה ידנית כל 4 שעות ב-30 הימים הראשונים מההרשמה. אחר כך: מנוי (פרימיום) — ידנית כל 4 שעות או אוטומטית,
   או חבילת הקפצות (כל הקפצה מורידה 1). המנוי והחבילה ניתנים בינתיים בניהול → משתמשים (עד שתהיה חברת סליקה).
   מיון "חדש" לפי זמן ההקפצה האחרון (bumpAt). הקפצה אוטומטית = ההקפצה האחרונה היא תחילת חלון 4 השעות הנוכחי.
   נתונים: צפיות, הצגות טלפון ופניות בצ׳אט — ספירות לפי שעה בלבד, בלי פרטי הגולש. */
const BUMP_H = 4, BUMP_MS = BUMP_H * 3600e3;
const tsOf = v => (v ? Date.parse(v) || 0 : 0);
function bumpTime(r) {
  const base = Math.max(tsOf(r.updated_at || r.approved_at), tsOf(r.bumped_at)), now = Date.now();
  const auto = tsOf(r.auto_bump_until) > now ? Math.floor(now / BUMP_MS) * BUMP_MS : 0;
  return Math.max(base, auto) || null;
}
const sortKey = l => l.bumpAt || (Date.now() - (l.days || 0) * 864e5);

Object.assign(Live, {
  async bumpStatus() { const { data, error } = await this.sb.rpc('bump_status'); if (error) throw error; return data; },
  async bump(kind, id) { const { data, error } = await this.sb.rpc('bump_listing', { p_kind: kind, p_id: +id }); if (error) throw error; return data; },
  async setAutoBump(kind, id, on) { const { data, error } = await this.sb.rpc('set_auto_bump', { p_kind: kind, p_id: +id, p_on: on }); if (error) throw error; return data; },
  async listingStats(kind, id) { const { data, error } = await this.sb.rpc('my_listing_stats', { p_kind: kind, p_id: +id }); if (error) throw error; return data; },
  logEvent(kind, id, ev) { this.sb.rpc('log_listing_event', { p_kind: kind, p_id: +id, p_ev: ev }).then(() => {}, () => {}); }
});
Object.assign(Demo, {
  _me() { const d = this.db(); return [d, d.users.find(u => u.id === d.session)]; },
  _item(d, kind, id) { return (kind === 'car' ? d.cars || [] : d.listings).find(x => String(x.id) === String(id)); },
  async bumpStatus() { const [, u] = this._me(); if (!u) return null; const prem = !!(u.premium_until && u.premium_until >= isoDay(Date.now()).slice(0, 10));
    return { free_until: new Date(tsOf(u.created_at) + 30 * 864e5 || Date.now() + 30 * 864e5).toISOString(), premium: prem, premium_until: u.premium_until || null, credits: u.bump_credits || 0 }; },
  async bump(kind, id) {
    const [d, u] = this._me(), it = this._item(d, kind, id); if (!u || !it || it.owner_id !== u.id || it.status !== 'approved') throw new Error('not allowed');
    if (Date.now() - Math.max(tsOf(it.bumped_at), tsOf(it.approved_at || it.updated_at)) < BUMP_MS) throw new Error('too_soon');
    const st = await this.bumpStatus(); let how;
    if (st.premium) how = 'premium'; else if (tsOf(st.free_until) > Date.now()) how = 'free'; else if ((u.bump_credits || 0) > 0) { u.bump_credits--; how = 'credit'; } else throw new Error('no_bumps');
    it.bumped_at = new Date().toISOString(); this.save(d); return { how, credits: u.bump_credits || 0 };
  },
  async setAutoBump(kind, id, on) {
    const [d, u] = this._me(), it = this._item(d, kind, id); if (!it || it.owner_id !== u.id) throw new Error('not allowed');
    const st = await this.bumpStatus(); if (on && !st.premium) throw new Error('premium_only');
    it.auto_bump_until = on ? new Date(tsOf(st.premium_until) + 864e5).toISOString() : null; this.save(d); return it.auto_bump_until;
  },
  async listingStats(kind, id) {
    const d = this.db(), rows = ((d.stats || {})[kind + id]) || [], tot = {}, days = {}, hours = {}, d14 = Date.now() - 30 * 864e5, d30 = Date.now() - 30 * 864e5;
    rows.forEach(([t, ev]) => { tot[ev] = (tot[ev] || 0) + 1; if (ev !== 'view') return; const dt = new Date(t), day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(dt);
      if (t > d14) days[day] = (days[day] || 0) + 1; if (t > d30) hours[dt.getHours()] = (hours[dt.getHours()] || 0) + 1; });
    return { totals: tot, days, hours };
  },
  logEvent(kind, id, ev) { const d = this.db(), it = this._item(d, kind, id); if (!it || it.owner_id === d.session) return; d.stats = d.stats || {}; (d.stats[kind + id] = d.stats[kind + id] || []).push([Date.now(), ev]); this.save(d); }
});

// ---- ספירת צפיות / טלפון / צ׳אט (רק מודעות משתמשים, פעם אחת לכל מודעה בכל לשונית) ----
function logEv(siteId, ev) {
  const s = String(siteId || ''), m = s.match(/^(uc|u)(\d+)$/); if (!m || !Backend.logEvent) return;
  const k = 'np_ev_' + ev + s; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* ignore */ }
  Backend.logEvent(m[1] === 'uc' ? 'car' : 'home', m[2], ev);
}
const _openListing = openListing; openListing = function (id) { const r = _openListing.apply(this, arguments); logEv(id, 'view'); return r; };
const _openCar = openCar; openCar = function (id) { const r = _openCar.apply(this, arguments); logEv(id, 'view'); return r; };
document.addEventListener('click', e => {
  const p = e.target.closest('[data-phone],[data-msg-start]'); if (!p) return;
  const [k, id = ''] = (p.dataset.phone || p.dataset.msgStart || '').split(':'); if (k !== 'home' && k !== 'car') return;
  logEv(/^u/.test(id) ? id : (k === 'car' ? 'uc' : 'u') + id, p.dataset.phone ? 'phone' : 'msg');
}, true);

// ---- "החשבון שלי": הקפצה, הקפצה אוטומטית, נתונים ----
const hhmm = ms => { const m = Math.ceil(ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
async function renderBumpUI(root) {
  if (!Backend.user() || !Backend.bumpStatus) return;
  const [st, homes, cars] = await Promise.all([Backend.bumpStatus().catch(() => null), Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : []]);
  if (!st) return;
  const free = tsOf(st.free_until) > Date.now(), fmt = v => new Date(v).toLocaleDateString(LOCALE);
  const msg = st.premium ? `<b>מנוי פעיל</b> עד ${fmt(st.premium_until)} — הקפצה כל ${BUMP_H} שעות, או הקפצה אוטומטית.`
    : free ? `<b>הקפצה בחינם</b> כל ${BUMP_H} שעות עד ${fmt(st.free_until)} (30 יום מההרשמה).`
    : st.credits > 0 ? `<b>חבילת הקפצות:</b> נשארו ${st.credits} הקפצות.`
    : `תקופת ההקפצות בחינם הסתיימה. להקפצות: <b>חבילת הקפצות</b> (בלי מנוי) או <b>מנוי</b> עם הקפצה אוטומטית — <a href="mailto:${escH((CONFIG.operator || {}).email || '')}">פנו אלינו</a>.`;
  let box = $('#bumpBox', root); if (box) box.remove();
  const host = $('.acc-grid .panel .acc-h2', root); if (!host) return;
  host.insertAdjacentHTML('afterend', `<p class="bump-box" id="bumpBox"><i class="ti ti-arrow-big-up-lines"></i><span>${msg}${st.credits > 0 && (st.premium || free) ? ` · בחבילה: ${st.credits}` : ''}</span></p>`);
  const rows = [...homes.map(l => ['home', l]), ...cars.map(c => ['car', c])].filter(([, x]) => x.status === 'approved');
  rows.forEach(([kind, x]) => {
    const btn = $(`[data-view-${kind === 'car' ? 'car' : 'listing'}="${kind === 'car' ? 'uc' : 'u'}${x.id}"]`, root); if (!btn) return;
    const bar = btn.closest('.acc-btns'); if (!bar) return; const prev = $('.bump-acts', bar); if (prev) prev.outerHTML = '';
    const auto = tsOf(x.auto_bump_until) > Date.now(), wait = BUMP_MS - (Date.now() - Math.max(tsOf(x.bumped_at), tsOf(x.approved_at || x.updated_at)));
    const late = typeof itemDaysLeft === 'function' && itemDaysLeft(x) <= 1, can = (st.premium || free || st.credits > 0) && !late;   // מודעה שנמחקת הלילה — הקפצה תבוזבז
    bar.insertAdjacentHTML('beforeend', `<span class="bump-acts">${auto ? `<span class="tl bump-on"><i class="ti ti-refresh"></i>הקפצה אוטומטית</span>`
      : `<button class="tl" data-bump="${kind}:${x.id}" ${wait > 0 || !can ? 'disabled' : ''} title="${late ? 'המודעה נמחקת בקרוב, אין טעם להקפיץ' : wait > 0 ? 'אפשר להקפיץ שוב בעוד ' + hhmm(wait) + ' שעות' : ''}"><i class="ti ti-arrow-big-up-lines"></i>${wait > 0 ? 'הקפצה בעוד ' + hhmm(wait) : 'הקפצה'}</button>`}
      ${st.premium ? `<button class="tl" data-autobump="${kind}:${x.id}:${auto ? 0 : 1}" ${late && !auto ? 'disabled' : ''}><i class="ti ti-${auto ? 'player-pause' : 'refresh'}"></i>${auto ? 'עצירת אוטומטית' : 'אוטומטית כל 4 שעות'}</button>` : ''}
      <button class="tl" data-stats="${kind}:${x.id}"><i class="ti ti-chart-bar"></i>נתוני המודעה</button></span>`);
  });
}
async function statsDialog(kind, id) {
  let s; try { s = await Backend.listingStats(kind, id); } catch (e) { toast('לא הצלחנו לטעון את הנתונים'); return; }
  const t = s.totals || {}, days = s.days || {}, hours = s.hours || {};
  const dl = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); const k = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d); return [d.toLocaleDateString(LOCALE, { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric' }), +days[k] || 0]; });
  const hl = [...Array(24)].map((_, h) => [h, +hours[h] || 0]), maxD = Math.max(1, ...dl.map(x => x[1])), maxH = Math.max(1, ...hl.map(x => x[1]));
  const top = hl.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => `${String(x[0]).padStart(2, '0')}:00–${String((x[0] + 1) % 24).padStart(2, '0')}:00`);
  const bars = (list, max, cls) => `<div class="st-bars ${cls}">${list.map(([l, v]) => `<span title="${l}: ${v}"><i style="height:${Math.round(v / max * 100)}%"></i><small>${l}</small></span>`).join('')}</div>`;
  openDlg('html', { kind: 'stats', html: `<h3 id="dlgTitle"><i class="ti ti-chart-bar"></i> נתוני המודעה</h3>
    <div class="st-tot"><div><b class="num">${nf.format(+t.view || 0)}</b><span>צפיות</span></div><div><b class="num">${nf.format(+t.phone || 0)}</b><span>הצגות טלפון</span></div><div><b class="num">${nf.format(+t.msg || 0)}</b><span>פניות בצ׳אט</span></div></div>
    <h4>צפיות ב-30 הימים האחרונים</h4>${viewsSvg(days)}
    <h4>באיזו שעה צופים (30 יום)</h4>${bars(hl.map(([h, v]) => [h, v]), maxH, 'st-hours')}
    <p class="sm">${top.length ? `השעות עם הכי הרבה צפיות: <b>${top.join(', ')}</b>. כדאי להקפיץ קצת לפני.` : 'עוד אין צפיות. הנתונים מתחילים להיספר מהיום.'}</p>
    <p class="sm tc-note">צפייה נספרת פעם אחת לכל גולש בכל ביקור. הצפיות שלך לא נספרות. לא נשמר מי צפה — רק כמה.</p>` });
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-bump]'), a = e.target.closest('[data-autobump]'), s = e.target.closest('[data-stats]');
  if (!b && !a && !s) return;
  const root = $('#accountRoot');
  if (s) { const [k, id] = s.dataset.stats.split(':'); statsDialog(k, id); return; }
  try {
    if (b) { b.disabled = true; const [k, id] = b.dataset.bump.split(':'); const r = await Backend.bump(k, id); toast(r.how === 'credit' ? `המודעה הוקפצה. נשארו ${r.credits} הקפצות בחבילה.` : 'המודעה הוקפצה לראש הרשימה'); }
    if (a) { const [k, id, on] = a.dataset.autobump.split(':'); await Backend.setAutoBump(k, id, on === '1'); toast(on === '1' ? 'הקפצה אוטומטית הופעלה: כל 4 שעות, עד סוף המנוי' : 'ההקפצה האוטומטית נעצרה'); }
  } catch (ex) {
    const m = String(ex.message || ex); toast(/too_soon/.test(m) ? 'אפשר להקפיץ פעם ב-4 שעות' : /no_bumps/.test(m) ? 'נגמרו ההקפצות. אפשר לקנות חבילת הקפצות או מנוי.' : /premium_only/.test(m) ? 'הקפצה אוטומטית — רק במנוי' : 'הפעולה נכשלה, נסו שוב');
  }
  if (typeof loadUserListings === 'function') loadUserListings(); if (typeof loadUserCars === 'function') loadUserCars();
  if (root) renderBumpUI(root);
});

// ---- ניהול → משתמשים: חבילת הקפצות ----
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-adm-bumps]'); if (!b) return;
  const [id, cur] = b.dataset.admBumps.split(':'), v = prompt('כמה הקפצות יהיו למשתמש בחבילה? (המספר הכולל)', cur || '10');
  if (v == null || !/^\d+$/.test(v.trim())) return;
  try { await Backend.setUser(id, { bump_credits: +v }); toast('עודכן'); b.textContent = `הקפצות: ${+v}`; b.dataset.admBumps = `${id}:${+v}`; } catch (ex) { toast('העדכון נכשל'); }
});
