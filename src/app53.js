/* ============ חבילה 14 (22.12.2026): אזור העסקים — נתונים, פניות וייצוא ============
   (א) "נתונים": צפיות, פניות (הצגת טלפון + פתיחת צ׳אט) ושמירות למועדפים, לכל מודעה וביחד, ל-7 ול-30 יום,
       ושני גרפים ל-30 יום. רק המודעות של המשתמש — my_business_stats (032_business_dashboard.sql).
   (ב) "לידים": רשימה ולוח. השלב נשמר בשרת (lead_stages) ומופיע בכל המכשירים; הערות ותאריכי מעקב נשארים במכשיר.
   (ג) רענון כל 45 שניות כשהאזור על המסך והלשונית פתוחה, ומיד כשחוזרים אליה. טיימר אחד בלבד.
       לא מציירים מחדש בזמן הקלדה / בחירה / לחיצה / חלון פתוח — מחכים (BZ.late) ומציירים כשמתפנים.
   (ד) שמירה למועדפים נספרת ('fav') פעם אחת לכל מכשיר ומודעה.
   אם 032 עוד לא הורץ: אין בלוק נתונים, והשלבים נשמרים במכשיר כמו קודם. */
const BZ_EVERY = 45000;
const BZ_ZERO = { view: 0, lead: 0, fav: 0 };
const BZ = { uid: null, seq: 0, fid: 0, applied: 0, rev: 0, busy: 0, down: 0, timer: 0, days: 7, view: 'list', filter: 'all', open: {}, ads: [], leads: null, stats: null, srv: null, opt: {}, seen: null, tried: new Set(), no: {}, html: {}, late: {}, q: Promise.resolve() };
const bzGone = e => /^(PGRST202|PGRST205|42883|42P01)$/.test(String((e && e.code) || '')) || /could not find the (function|table)|does not exist/i.test(String((e && e.message) || ''));   // 032 עוד לא הורץ
const bzDayBack = (day, n) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10); };   // חישוב על תאריכים, בלי שעון קיץ
const bzStageOk = s => CRM_STAGES.some(x => x[0] === s);

/* ----- שכבת הנתונים ----- */
Object.assign(Live, {
  async businessStats() { const { data, error } = await this.sb.rpc('my_business_stats'); if (error) throw error; return data; },
  async leadStages() {
    const { data, error } = await this.sb.from('lead_stages').select('conversation_id, offer_id, stage').order('id', { ascending: false }); if (error) throw error;
    return Object.fromEntries((data || []).map(r => [r.conversation_id != null ? 'c' + r.conversation_id : 'o' + r.offer_id, r.stage]));
  },
  async _putStages(map, keep) {   // keep: רק מה שאין בשרת (השרת קובע)
    for (const [p, col] of [['c', 'conversation_id'], ['o', 'offer_id']]) {
      const rows = Object.entries(map).filter(([k]) => k[0] === p).map(([k, stage]) => ({ owner_id: this.session.user.id, [col]: +k.slice(1), stage })); if (!rows.length) continue;
      const { error } = await this.sb.from('lead_stages').upsert(rows, { onConflict: 'owner_id,' + col, ignoreDuplicates: !!keep }); if (error) throw error;
    }
  },
  async setLeadStage(key, stage) { await this._putStages({ [key]: stage }); },
  async addLeadStages(map) { await this._putStages(map, true); }
});
Object.assign(Demo, {
  async businessStats() {
    const d = this.db(), today = ilDay(new Date()), from = bzDayBack(today, 29), week = bzDayBack(today, 6), sum = {}, items = [];
    const days = [...Array(30)].map((_, i) => ({ day: bzDayBack(today, 29 - i), view: 0, lead: 0 })), by = Object.fromEntries(days.map(x => [x.day, x]));
    [['home', d.listings], ['car', d.cars || []]].forEach(([kind, list]) => list.filter(x => d.session && x.owner_id === d.session).forEach(x => {
      const it = { kind, id: x.id, w: { ...BZ_ZERO }, m: { ...BZ_ZERO } }; items.push(it);
      (((d.stats || {})[kind + x.id]) || []).forEach(([t, ev]) => {
        const k = ev === 'phone' || ev === 'msg' ? 'lead' : ev, day = ilDay(new Date(t)); if (!(k in BZ_ZERO) || day < from || day > today) return;
        it.m[k]++; if (day >= week) it.w[k]++; if (k !== 'fav') by[day][k]++;
      });
    }));
    return { today, items, days };
  },
  _leadMine(d, key) { const id = +key.slice(1), l = key[0] === 'c' ? (d.convs || []).find(x => x.id === id) : (d.offers || []).find(x => x.id === id); return !!l && l.seller_id === d.session; },
  async leadStages() { const d = this.db(); return { ...((d.lead_stages || {})[d.session] || {}) }; },
  async setLeadStage(key, stage) {
    const d = this.db(); if (!bzStageOk(stage) || !this._leadMine(d, key)) throw new Error('not allowed');
    d.lead_stages = d.lead_stages || {}; (d.lead_stages[d.session] = d.lead_stages[d.session] || {})[key] = stage; this.save(d);
  },
  async addLeadStages(map) { const have = await this.leadStages(); for (const [k, s] of Object.entries(map)) if (!(k in have)) await this.setLeadStage(k, s); }
});

/* ----- טעינה ושלבים ----- */
const bzStage = k => { const s = BZ.opt[k] || (BZ.srv && BZ.srv[k]) || (crmLoad()[k] || {}).stage; return bzStageOk(s) ? s : 'new'; };
const bzLocal = (k, o) => { try { const m = crmLoad(); m[k] = { ...(m[k] || {}), ...o }; crmSave(m); return true; } catch (e) { return false; } };
const bzTry = async (what, fn) => { if (BZ.no[what]) return null; try { return await fn(); } catch (e) { if (bzGone(e)) { BZ.no[what] = true; return null; } return undefined; } };   // null = אין בשרת, undefined = תקלה זמנית
async function bzFetch() {
  const fid = ++BZ.fid, rev = BZ.rev, uid = BZ.uid;
  const [leads, stats, srv] = await Promise.all([crmLeads().catch(() => undefined), bzTry('stats', () => Backend.businessStats()), bzTry('stages', () => Backend.leadStages())]);
  if (uid !== BZ.uid || uid !== (Backend.user() || {}).id || fid < BZ.applied) return;   // משתמש אחר, או תשובה ישנה שהגיעה אחרי חדשה
  BZ.applied = fid;
  if (stats !== undefined) BZ.stats = stats;
  if (srv && rev === BZ.rev) BZ.srv = srv;   // שלב ששונה בזמן הטעינה — לא חוזרים אחורה
  if (leads) {
    const fresh = BZ.seen ? leads.filter(l => !BZ.seen.has(l.key)) : [];
    BZ.seen = BZ.seen || new Set(); leads.forEach(l => BZ.seen.add(l.key)); BZ.leads = leads;
    if (fresh.length) toast(fresh.length === 1 ? I18N.tr('פנייה חדשה:') + ' ' + fresh[0].name : `${fresh.length} פניות חדשות`);   // #toast הוא role=status — גם מוקרא
  }
  bzUpload();
}
function bzUpload() {   // שלבים שקיימים רק במכשיר עולים לשרת פעם אחת
  if (!BZ.srv || !BZ.leads) return;
  const loc = crmLoad(), up = {}, uid = BZ.uid;
  BZ.leads.forEach(({ key: k }) => { const s = (loc[k] || {}).stage; if (bzStageOk(s) && s !== 'new' && !BZ.srv[k] && !BZ.opt[k] && !BZ.tried.has(k)) { up[k] = s; BZ.tried.add(k); } });
  if (Object.keys(up).length) BZ.q = BZ.q.then(async () => { if (uid !== BZ.uid) return; try { await Backend.addLeadStages(up); BZ.rev++; } catch (e) { console.warn('העלאת שלבים', e); } });
}
function bzSetStage(key, stage) {
  if (!bzStageOk(stage) || bzStage(key) === stage) return;
  const uid = BZ.uid; BZ.opt[key] = stage; BZ.rev++;
  BZ.q = BZ.q.then(async () => {   // לפי הסדר: הבחירה האחרונה היא זו שנשארת
    if (uid !== BZ.uid) return;
    let ok = true;
    if (!BZ.no.stages) try { await Backend.setLeadStage(key, stage); if (uid === BZ.uid) (BZ.srv = BZ.srv || {})[key] = stage; } catch (e) { if (bzGone(e)) BZ.no.stages = true; else ok = false; }
    if (uid !== BZ.uid) return;
    if (ok) ok = bzLocal(key, { stage }) || !BZ.no.stages;   // גם במכשיר — למקרה שהשרת לא זמין
    BZ.rev++; if (BZ.opt[key] !== stage) return;
    delete BZ.opt[key]; if (!ok) { toast('השינוי לא נשמר. בדקו את החיבור ונסו שוב.'); bzPaint('leads'); }
  });
}

/* ----- נתונים ----- */
const bzDayLbl = day => new Date(day + 'T12:00:00Z').toLocaleDateString(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'numeric' });
const bzTop = v => { const p = 10 ** Math.floor(Math.log10(v)); return v <= 5 ? v : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(x => x * p).find(x => x >= v); };   // ראש סולם עגול
/* גרף עמודות ל-30 יום (SVG ברוחב מלא, בלי ספריות). היום בקצה שבו נגמר הכיוון של השפה: בעברית משמאל, באנגלית מימין */
function bzBars(days, k, title) {
  const n = days.length, vals = days.map(d => +d[k] || 0), max = Math.max(...vals), top = bzTop(Math.max(1, max)), sum = vals.reduce((a, b) => a + b, 0), H = 76, W = 100 / n;
  const slot = i => (DIR === 'ltr' ? i : n - 1 - i) * W, start = DIR === 'ltr' ? ['0', 'start'] : ['100%', 'end'], end = DIR === 'ltr' ? ['100%', 'end'] : ['0', 'start'];
  return `<div class="bz-fig bz-k-${k}" data-bz-fig="${k}"><div class="bz-fig-h"><h4>${title}</h4><span class="bz-read" aria-hidden="true">הכי הרבה ביום: ${nf.format(max)}</span></div>
    <svg class="bz-svg" width="100%" height="${H + 34}" role="img" aria-label="${title}: ${nf.format(sum)}. הכי הרבה ביום אחד: ${nf.format(max)}.">
      <line x1="0" x2="100%" y1="16.5" y2="16.5" class="bz-grid"/><text x="${start[0]}" y="11" text-anchor="${start[1]}">${nf.format(top)}</text>
      <svg x="0" y="17" width="100%" height="${H}" overflow="hidden">${vals.map((v, i) => { const h = v ? Math.max(3, Math.round(v / top * H)) : 0; return h ? `<rect data-i="${i}" x="${(slot(i) + W * .14).toFixed(2)}%" y="${H - h}" width="${(W * .72).toFixed(2)}%" height="${h + 6}" rx="4"/>` : ''; }).join('')}</svg>
      <line x1="0" x2="100%" y1="${H + 17.5}" y2="${H + 17.5}" class="bz-base"/>
      <text x="${start[0]}" y="${H + 31}" text-anchor="${start[1]}">${bzDayLbl(days[0].day)}</text><text x="${(slot(15) + W / 2).toFixed(2)}%" y="${H + 31}" text-anchor="middle">${bzDayLbl(days[15].day)}</text><text x="${end[0]}" y="${H + 31}" text-anchor="${end[1]}">היום</text></svg></div>`;
}
function bzStatsHTML() {
  const s = BZ.stats; if (!s) return '<p class="tv-hint">לא הצלחנו לטעון את הנתונים</p><button type="button" class="btn btn-line sm" data-bz-retry>לנסות שוב</button>';
  const items = s.items || [], days = s.days || [], p = BZ.days === 7 ? 'w' : 'm', by = Object.fromEntries(items.map(i => [i.kind + i.id, i]));
  if (!BZ.ads.length && !items.length) return '<p class="tv-hint">עוד אין לך מודעות. כשתפרסמו מודעה, יופיעו כאן הצפיות, הפניות והשמירות שלה.</p>';
  const tot = items.reduce((a, i) => ({ view: a.view + +i[p].view, lead: a.lead + +i[p].lead, fav: a.fav + +i[p].fav }), BZ_ZERO);
  const rows = BZ.ads.map(a => ({ ...a, n: (by[a.kind + a.id] || {})[p] || BZ_ZERO })).sort((a, b) => b.n.view - a.n.view || b.n.lead - a.n.lead || b.n.fav - a.n.fav);
  const any = days.some(d => +d.view || +d.lead), favs = tot.fav > 0 || BZ.ads.some(a => a.kind === 'home');   // לרכב אין עדיין כפתור לב: לא מציגים 0 שנראה כמו נתון
  return `<div class="bz-bar"><div class="seg" role="group" aria-label="תקופת הנתונים">${[[7, '7 ימים'], [30, '30 ימים']].map(([n, t]) => `<button type="button" data-bz-days="${n}" aria-pressed="${BZ.days === n}">${t}</button>`).join('')}</div></div>
    <div class="st-tot bz-tot${favs ? '' : ' two'}"><div><b class="num">${nf.format(tot.view)}</b><span>צפיות</span></div><div><b class="num">${nf.format(tot.lead)}</b><span>פניות</span></div>${favs ? `<div><b class="num">${nf.format(tot.fav)}</b><span>שמירות למועדפים</span></div>` : ''}</div>
    <p class="sm tc-note">פניות = הצגת טלפון, פנייה בוואטסאפ או פתיחת צ׳אט. כשהחשבון שלך מחובר, הצפיות והפניות שלך לא נספרות. כשמודעה נמחקת או מסתיימת, גם הנתונים שלה נמחקים ויורדים מהסיכום ומהגרף.</p>
    ${any ? `<div class="bz-figs">${bzBars(days, 'view', 'צפיות ב-30 הימים האחרונים')}${bzBars(days, 'lead', 'פניות ב-30 הימים האחרונים')}</div>
    <details class="bz-table" data-blk="table"${BZ.open.table ? ' open' : ''}><summary>הנתונים לפי יום, בטבלה</summary><div class="bz-scroll" tabindex="0" role="region" aria-label="הנתונים לפי יום, בטבלה" data-bz-scroll="table"><table><thead><tr><th scope="col">תאריך</th><th scope="col">צפיות</th><th scope="col">פניות</th></tr></thead>
      <tbody>${[...days].reverse().map(d => `<tr><th scope="row">${bzDayLbl(d.day)}</th><td>${nf.format(+d.view || 0)}</td><td>${nf.format(+d.lead || 0)}</td></tr>`).join('')}</tbody></table></div></details>`
      : '<p class="tv-hint">עוד אין צפיות או פניות ב-30 הימים האחרונים. שיתוף המודעה ברשתות עוזר להתחיל.</p>'}
    ${rows.length ? `<h4>לפי מודעה</h4><ul class="bz-ads">${rows.map(a => `<li><button type="button" data-stats="${a.kind}:${a.id}"><i class="ti ti-${a.kind === 'car' ? 'car' : 'home'}" aria-hidden="true"></i><span class="bz-ad-t"><b>${escH(a.title)}</b>${a.status !== 'approved' ? ` <span class="st st-${escH(a.status)}">${STATUS_LABEL[a.status] || ''}</span>` : ''}</span>
      <span class="bz-ad-n"><span><b class="num">${nf.format(a.n.view)}</b> צפיות</span><span><b class="num">${nf.format(a.n.lead)}</b> פניות</span>${a.kind === 'car' ? '' : `<span><b class="num">${nf.format(a.n.fav)}</b> שמירות</span>`}</span></button></li>`).join('')}</ul>` : ''}`;
}

/* ----- לידים ----- */
const bzWhen = at => { const d = new Date(at), z = { timeZone: 'Asia/Jerusalem' }; return isNaN(d) ? ['', ''] : [d.toLocaleDateString(LOCALE, { ...z, day: 'numeric', month: 'numeric', year: 'numeric' }), d.toLocaleTimeString(LOCALE, { ...z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })]; };
const bzStageName = k => (CRM_STAGES.find(s => s[0] === k) || CRM_STAGES[0])[1];
const bzPass = (l, f) => f === 'all' || bzStage(l.key) === f;
const bzShown = () => (BZ.leads || []).filter(l => BZ.view === 'board' || bzPass(l, BZ.filter));   // בלוח רואים הכול
const bzName = l => `<b${UC(!/^משתמש/.test(l.name || ''))}>${escH(l.name)}</b>`;
function bzLeadsHTML() {
  if (!BZ.leads) return '<p class="tv-hint">לא הצלחנו לטעון את הפניות.</p><button type="button" class="btn btn-line sm" data-bz-retry>לנסות שוב</button>';
  const leads = BZ.leads, hint = BZ.stats ? '<p class="sm tc-note">מי שרק פתח את מספר הטלפון נספר ב"נתונים", בלי שם, ולכן לא מופיע כאן.</p>' : '';
  if (!leads.length) return '<p class="tv-hint">כשמישהו יפנה בצ׳אט או יגיש הצעה על המודעות שלך, הוא יופיע כאן.</p>' + hint;
  const m = crmLoad(), today = ilDay(new Date()), due = l => { const f = (m[l.key] || {}).follow; return !!f && f <= today; }, dueTag = '<span class="sm crm-due">הגיע זמן לחזור</span>';
  const chatBtn = l => l.chat ? `<button type="button" class="btn btn-ghost sm" data-chat="${l.chat}">לשיחה</button>` : '';
  const list = () => { const ls = bzShown(); return ls.length ? `<ul class="bz-leads">${ls.map(l => { const s = bzStage(l.key), [d, t] = bzWhen(l.at); return `<li class="bz-lead" data-lead="${l.key}">
      <span class="bz-l-at"><time datetime="${escH(l.at || '')}">${d} <span class="num">${t}</span></time></span>
      <span class="bz-l-who">${bzName(l)}<small>${escH(l.title)}</small></span>
      <span class="bz-l-how"><i class="ti ti-${l.chat ? 'message-2' : 'gavel'}" aria-hidden="true"></i>${escH(l.src)}</span>
      <span class="bz-l-st"><span class="st bz-st-${s}">${bzStageName(s)}</span>${due(l) ? dueTag : ''}</span>
      <span class="bz-l-act"><button type="button" class="btn btn-line sm" data-bz-act="${s === 'done' ? 'new' : 'done'}">${s === 'done' ? 'החזרה לחדש' : 'סימון כטופל'}</button>${chatBtn(l)}</span></li>`; }).join('')}</ul>` : '<p class="tv-hint">אין פניות בסינון הזה.</p>'; };
  const board = () => `<div class="crm-board" data-bz-scroll="board">${CRM_STAGES.map(([k, t]) => { const ls = leads.filter(l => bzStage(l.key) === k); return `<div class="crm-col"><h4>${t} <small>${ls.length}</small></h4>${ls.map(l => { const r = m[l.key] || {}; return `<div class="crm-card${due(l) ? ' due' : ''}" data-lead="${l.key}">
        ${bzName(l)}<small>${escH(l.title)} · ${escH(l.src)}</small>
        <label class="sm">שלב <select data-crm="stage">${CRM_STAGES.map(([v, n]) => `<option value="${v}"${v === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="sm">מעקב <input type="date" data-crm="follow" value="${escH(r.follow || '')}"></label>${due(l) ? dueTag : ''}
        <textarea data-crm="note" rows="2" maxlength="500" placeholder="הערה" aria-label="הערה">${escH(r.note || '')}</textarea>${chatBtn(l)}</div>`; }).join('')}</div>`; }).join('')}</div>`;
  return `<div class="bz-bar"><div class="seg" role="group" aria-label="תצוגה">${[['list', 'רשימה', 'list-details'], ['board', 'לוח', 'layout-kanban']].map(([k, t, ic]) => `<button type="button" data-bz-view="${k}" aria-pressed="${BZ.view === k}"><i class="ti ti-${ic}" aria-hidden="true"></i> ${t}</button>`).join('')}</div>
      ${BZ.view === 'list' ? `<div class="bz-chips" role="group" aria-label="סינון">${[['all', 'הכול'], ['new', 'חדשות'], ['done', 'טופלו']].map(([k, t]) => `<button type="button" class="chip" data-bz-filter="${k}" aria-pressed="${BZ.filter === k}">${t} <small>${leads.filter(l => bzPass(l, k)).length}</small></button>`).join('')}</div>` : ''}</div>
    ${BZ.view === 'list' ? list() : board()}
    <div class="offer-acts"><button type="button" class="btn btn-line sm" data-crm-csv${bzShown().length ? '' : ' disabled'}><i class="ti ti-download" aria-hidden="true"></i> ייצוא ל-CSV (אקסל)</button></div>
    <p class="sm tc-note">${BZ.no.stages ? 'השלבים, ההערות ותאריכי המעקב נשמרים במכשיר הזה בלבד.' : 'השלב של כל פנייה נשמר בחשבון שלך ומופיע בכל המכשירים. ההערות ותאריכי המעקב נשמרים במכשיר הזה בלבד.'}</p>${hint}`;
}

/* ----- ייצוא CSV: UTF-8 עם BOM, CRLF, כל שדה במירכאות. שם וכותרת מגיעים מאנשים אחרים — נוסחה הופכת לטקסט ----- */
const bzCell = v => { let s = String(v == null ? '' : v).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\0]/g, '').replace(/\u00a0/g, ' '); if (/^[\t\r\n]|^\s*[=+\-@＝＋－＠]/.test(s)) s = "'" + s; return '"' + s.replace(/\r\n?/g, '\n').replace(/"/g, '""') + '"'; };
function bzCsv(leads) {
  const m = crmLoad(), dmy = v => /^\d{4}-\d\d-\d\d$/.test(v || '') ? v.split('-').reverse().join('/') : '', tr = s => I18N.tr(s);
  const rows = [['תאריך', 'שעה', 'שם', 'מודעה', 'איך פנו', 'סטטוס', 'מעקב', 'הערה'].map(tr)];
  leads.forEach(l => { const r = m[l.key] || {}, d = new Date(l.at), ok = !isNaN(d);
    rows.push([ok ? dmy(ilDay(d)) : '', ok ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' }).format(d) : '', l.name, l.title, tr(l.src), tr(bzStageName(bzStage(l.key))), dmy(r.follow), r.note]); });
  return '\ufeff' + rows.map(r => r.map(bzCell).join(',')).join('\r\n') + '\r\n';
}
function bzExport() {
  const blob = new Blob([bzCsv(bzShown())], { type: 'text/csv;charset=utf-8' }), name = `nexil-leads-${ilDay(new Date())}.csv`;
  if (typeof saveOrShareFile === 'function') { saveOrShareFile(blob, name); return; }
  const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ----- ציור בלי לאבד מקום, פוקוס או טקסט ----- */
const BZ_HTML = { stats: bzStatsHTML, leads: bzLeadsHTML };
function bzHold(box) {   // לא נוגעים עכשיו: מקלידים / בוחרים, באמצע לחיצה, או שחלון פתוח מעל
  const a = document.activeElement;
  return !!(a && box.contains(a) && a.matches('input,textarea,select')) || Date.now() - BZ.down < 5000 || !!document.querySelector('dialog[open]');
}
const BZ_FOC = ['data-crm', 'data-bz-act', 'data-chat', 'data-stats', 'data-bz-days', 'data-bz-view', 'data-bz-filter', 'data-crm-csv', 'data-bz-scroll', 'data-bz-retry'];
function bzFocusOf(box) {
  const a = document.activeElement; if (!a || a === box || !box.contains(a)) return null;
  const row = a.closest('[data-lead]'), at = BZ_FOC.find(n => a.hasAttribute(n));
  return { key: row && row.dataset.lead, i: row ? $$('[data-lead]', box).indexOf(row) : -1, sel: at ? row ? `[${at}]${at === 'data-crm' ? `[${at}="${a.dataset.crm}"]` : ''}` : `[${at}="${a.getAttribute(at)}"]` : a.closest('.bz-table') ? '.bz-table>summary' : null };
}
function bzFocusBack(box, f) {
  if (!f || !f.sel) return; let el;
  if (f.i < 0) el = $(f.sel, box);
  else { const rows = $$('[data-lead]', box), row = rows.find(r => r.dataset.lead === f.key) || rows[Math.min(f.i, rows.length - 1)]; el = (row && $(f.sel, row)) || $('[data-bz-filter][aria-pressed="true"]', box); }   // השורה יצאה מהסינון — לשורה שבאה במקומה
  if (el) el.focus({ preventScroll: true });
}
function bzPaint(what, now) {   // now: פעולה של המשתמש — מיד. רענון — רק כשלא מפריע
  const sec = $('#bizArea'), box = sec && $(`[data-bz="${what}"]`, sec); if (!box) return;
  const blk = box.closest('.biz-blk'); if (what === 'stats') blk.hidden = !!BZ.no.stats;
  const n = $('[data-bz-n]', blk); if (n) n.textContent = BZ.leads ? BZ.leads.length : '';
  const html = BZ_HTML[what](); if (BZ.html[what] === html && box.firstChild) { BZ.late[what] = false; return; }
  if (!now && bzHold(box)) { BZ.late[what] = true; return; }
  const f = bzFocusOf(box), sc = $$('[data-bz-scroll]', box).map(e => [e.dataset.bzScroll, e.scrollLeft, e.scrollTop]);
  const rows = $$('[data-lead]', box), first = rows.find(r => r.getBoundingClientRect().bottom > 0), top = !now && first && first !== rows[0] ? first.getBoundingClientRect().top : null;   // קוראים באמצע הרשימה — שורה חדשה למעלה לא מזיזה את המסך
  box.innerHTML = html; BZ.html[what] = html; BZ.late[what] = false;
  sc.forEach(([k, l, t]) => { const e = $(`[data-bz-scroll="${k}"]`, box); if (e) { e.scrollLeft = l; e.scrollTop = t; } });
  if (top != null) { const r = $(`[data-lead="${first.dataset.lead}"]`, box), dy = r ? r.getBoundingClientRect().top - top : 0; if (Math.abs(dy) > 1) scrollBy({ top: dy, behavior: 'instant' }); }
  bzFocusBack(box, f);
}
function bzFlush() { for (const k of Object.keys(BZ_HTML)) if (BZ.late[k]) bzPaint(k); }

/* ----- רענון ----- */
async function bzRefresh() {
  if (BZ.busy && Date.now() - BZ.busy < 30000) return; const t = BZ.busy = Date.now();   // בקשה שנתקעה לא עוצרת את הבאות
  try { await bzFetch(); } finally { if (BZ.busy === t) BZ.busy = 0; }
  bzPaint('stats'); bzPaint('leads');
}
function bzTick() {
  const sec = $('#bizArea'); if (!sec) { clearInterval(BZ.timer); BZ.timer = 0; return; }   // יצאו מהחשבון — הטיימר נעצר
  if (document.hidden || !sec.getClientRects().length) return Promise.resolve();
  return bzRefresh();
}
function bzTimer() { clearInterval(BZ.timer); BZ.timer = setInterval(bzTick, BZ_EVERY); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#bizArea')) { bzTimer(); bzTick(); } });
document.addEventListener('pointerdown', () => { BZ.down = Date.now(); }, true);
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { BZ.down = 0; setTimeout(bzFlush, 80); }, true));   // אחרי ה-click, כדי שהכפתור לא יוחלף באמצע לחיצה
document.addEventListener('close', () => setTimeout(bzFlush, 0), true);   // חלון נסגר (האירוע לא מבעבע)

/* ----- חיבור ל-renderBizArea (app42) ----- */
function bzStart(u) {   // משתמש אחר — מתחילים נקי (לא מערבבים פניות בין חשבונות)
  if (BZ.uid !== u.id) Object.assign(BZ, { uid: u.id, applied: BZ.fid, leads: null, stats: null, srv: null, opt: {}, seen: null, tried: new Set(), open: {}, view: 'list', filter: 'all', days: 7, q: Promise.resolve() });
  return ++BZ.seq;
}
const bzOpen = (k, def) => (k in BZ.open ? BZ.open[k] : def) ? ' open' : '';
const bzStatsBlock = () => `<details class="biz-blk" data-blk="stats"${bzOpen('stats', true)}><summary><b class="bz-cap">נתונים</b></summary><div data-bz="stats"></div></details>`;
const bzLeadsBlock = () => `<details class="biz-blk" data-blk="leads"${bzOpen('leads', true)}><summary><b>לידים</b> <small data-bz-n></small></summary><div data-bz="leads"></div></details>`;
function bzMount(sec) {   // אחרי שהאזור בדף
  BZ.html = {}; BZ.late = {}; bzPaint('stats', true); bzPaint('leads', true); bzTimer();
  sec.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.blk; if (k && sec.isConnected) BZ.open[k] = e.target.open; }, true);
  sec.addEventListener('focusout', () => setTimeout(bzFlush, 0));
  sec.addEventListener('input', e => { const c = e.target.closest('[data-lead]'); if (c && e.target.dataset.crm === 'note') bzLocal(c.dataset.lead, { note: e.target.value }); });   // כל הקשה נשמרת — הערה לא הולכת לאיבוד
  sec.addEventListener('change', e => {
    const c = e.target.closest('[data-lead]'), f = e.target.dataset.crm; if (!c || !f) return;
    if (f !== 'stage') { bzLocal(c.dataset.lead, { [f]: e.target.value }); BZ.late.leads = true; return; }
    bzSetStage(c.dataset.lead, e.target.value); bzPaint('leads', true); const a = document.activeElement; if (a && a.closest('.crm-board')) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  sec.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.bzDays) { BZ.days = +d.bzDays; bzPaint('stats', true); }
    else if (d.bzView) { BZ.view = d.bzView; bzPaint('leads', true); }
    else if (d.bzFilter) { BZ.filter = d.bzFilter; bzPaint('leads', true); }
    else if (d.bzAct) { bzSetStage(b.closest('[data-lead]').dataset.lead, d.bzAct); bzPaint('leads', true); toast(d.bzAct === 'done' ? 'הפנייה סומנה כטופלה' : 'הפנייה חזרה ל"חדש"'); }
    else if ('bzRetry' in d) { b.disabled = true; bzRefresh().finally(() => { b.disabled = false; }); }
    else if ('crmCsv' in d) bzExport();
  });
  const read = (fig, x) => {   // מעבר על הגרף (עכבר או אצבע): היום והמספר בכותרת
    const days = (BZ.stats || {}).days || [], r = $('.bz-svg', fig).getBoundingClientRect(), n = days.length, out = $('.bz-read', fig); if (!n || !r.width) return;
    const p = Math.min(n - 1, Math.max(0, Math.floor((x - r.left) / r.width * n))), i = DIR === 'ltr' ? p : n - 1 - p;
    if (!out.dataset.def) out.dataset.def = out.textContent; out.textContent = `${bzDayLbl(days[i].day)}: ${nf.format(+days[i][fig.dataset.bzFig] || 0)}`;
    $$('rect[data-i]', fig).forEach(q => q.classList.toggle('on', +q.dataset.i === i));
  };
  ['pointermove', 'pointerdown'].forEach(ev => sec.addEventListener(ev, e => { const f = e.target.closest('[data-bz-fig]'); if (f) read(f, e.clientX); }));
  sec.addEventListener('pointerout', e => { const f = e.target.closest('[data-bz-fig]'); if (!f || f.contains(e.relatedTarget)) return; const o = $('.bz-read', f); if (o.dataset.def) o.textContent = o.dataset.def; $$('rect.on', f).forEach(q => q.classList.remove('on')); });
}

/* ----- שמירה למועדפים: נספרת פעם אחת לכל מכשיר ומודעה, רק בהוספה ורק במודעות של משתמשים ----- */
const BZ_FAVLOG = 'nadlanplus_favlog';
function bzLogFav(siteId) {
  const m = /^(uc|u)(\d+)$/.exec(String(siteId || '')); if (!m || !Backend.logEvent) return;
  let a = []; try { a = JSON.parse(localStorage.getItem(BZ_FAVLOG)) || []; } catch (e) { /* ignore */ }
  if (!Array.isArray(a)) a = []; if (a.includes(m[0])) return;
  try { localStorage.setItem(BZ_FAVLOG, JSON.stringify([...a, m[0]].slice(-500))); } catch (e) { return; }   // אי אפשר לזכור — לא סופרים, כדי לא לספור פעמיים
  Backend.logEvent(m[1] === 'uc' ? 'car' : 'home', m[2], 'fav');
}
const _toggleFav14 = toggleFav;
toggleFav = function (id) { const had = S.fav.has(id), r = _toggleFav14.apply(this, arguments); if (!had && S.fav.has(id)) bzLogFav(id); return r; };
