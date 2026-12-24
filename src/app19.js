/* =====================================================================
   ניהול האתר (רק למנהל): אישור מודעות, פרסומות, פניות, משתמשים ופרימיום
   כתובת: #admin. האבטחה האמיתית במסד הנתונים (RLS + is_admin()) — הממשק רק מסתיר.
   ===================================================================== */
let ADM_TAB = 'pending';
const ADM_TABS = [['pending', 'ממתינות לאישור', 'ti-hourglass'], ['listings', 'כל המודעות', 'ti-home'], ['ads', 'פרסומות', 'ti-speakerphone'], ['leads', 'פניות', 'ti-inbox'], ['users', 'משתמשים ופרימיום', 'ti-users']];
async function renderAdmin(quiet) {   // quiet === true: רענון אוטומטי של אותו משתמש (app18)
  const root = $('#adminRoot'); if (!root) return;
  const u = Backend.user();
  if (!u || u.role !== 'admin') {
    root.innerHTML = `<div class="page-head"><h1>ניהול האתר</h1></div><div class="acc-empty panel"><i class="ti ti-lock"></i><p>העמוד הזה פתוח רק למנהל האתר.</p>${u ? '' : '<button class="btn btn-primary" data-auth>כניסה</button>'}</div>`;
    return;
  }
  const pend = (await Backend.allListings('pending').catch(() => [])).length + (Backend.allCars ? (await Backend.allCars('pending').catch(() => [])).length : 0) + (Backend.allProjects ? (await Backend.allProjects('pending').catch(() => [])).length : 0);
  if (quiet === true && viewBusy('#adminRoot')) return;   // התחילו להקליד בזמן הטעינה
  root.innerHTML = `<div class="page-head acc-head"><div><h1>ניהול האתר</h1><p class="lead">אישור מודעות, פרסומות, פניות ומנויים.</p></div><div class="acc-actions"><a class="btn btn-line" href="#account"><i class="ti ti-user"></i>החשבון שלי</a></div></div>
    ${backendLive() ? '' : '<p class="demo-note"><i class="ti ti-info-circle"></i>גרסת הדגמה: כל הנתונים כאן נשמרים רק בדפדפן הזה.</p>'}
    <div class="cat-tabs adm-tabs" role="tablist">${ADM_TABS.map(([k, t, ic]) => `<button class="ct" role="tab" data-adm-tab="${k}" aria-selected="${ADM_TAB === k}"><i class="ti ${ic}"></i>${t}${k === 'pending' && pend ? ` <b class="adm-count">${pend}</b>` : ''}</button>`).join('')}</div>
    <div id="admBody" class="panel"><p class="tv-hint">טוען…</p></div>`;
  const body = $('#admBody');
  try { body.innerHTML = await ADM_RENDER[ADM_TAB](); await hydrateThumbs(body); } catch (e) { console.warn(e); body.innerHTML = '<p class="tv-err">הטעינה נכשלה. בדקו חיבור והרשאות.</p>'; }
}
const fmtDate = d => d ? new Date(d).toLocaleDateString(LOCALE) : '';
const priceTxt = l => (l.mode === 'rent' || l.sub === 'rent') ? fmtPrice(l.price) + ' לחודש' : short(l.price);
/* עוד לא מאושרת: כל התמונות והתוכניות, ולחיצה פותחת בגודל מלא, כדי שלא יעלה לאתר משהו שלא נראה כאן. מאושרת: 4 תמונות קטנות */
const admWait = it => it.status === 'approved' ? '' : ' adm-wait';
function admMedia(it, vidLabel, plans = []) {
  const full = !!admWait(it), ph = it.photos || [];
  const pic = (u, i, name) => { const im = `<img data-ph="${escH(u)}" alt="${full ? name + ' ' + (i + 1) : ''}" loading="lazy" decoding="async">`; return full && /^https:\/\//.test(u) ? `<a href="${escH(u)}" target="_blank" rel="noopener">${im}</a>` : im; };
  return `<div class="adm-photos${full ? ' adm-full' : ''}">${(full ? ph : ph.slice(0, 4)).map((u, i) => pic(u, i, 'תמונה')).join('') || '<span class="tv-hint">בלי תמונות</span>'}${it.video ? `<video data-vid="${escH(it.video)}" muted playsinline controls preload="metadata" class="adm-vid" aria-label="${vidLabel}"></video>` : ''}</div>`
    + (full && plans.length ? `<div class="adm-plans"><b>תוכניות (לחיצה פותחת בגודל מלא)</b><div class="adm-photos adm-full">${plans.map((u, i) => pic(u, i, 'תוכנית')).join('')}</div></div>` : '');
}
function admListingHTML(l, actions) {
  const o = l.owner || {};
  return `<article class="adm-item${admWait(l)}" data-lid="${l.id}">
    ${admMedia(l, 'סרטון ל-Reels', l.plan ? [l.plan] : [])}
    <div class="adm-main"><b>${escH(l.street)}, ${escH(l.hood ? l.hood + ', ' : '')}${escH(l.city)}</b>
      <span>${priceTxt(l)} · ${l.mode === 'buy' ? 'מכירה' : l.mode === 'rent' ? 'השכרה' : l.mode === 'business' ? 'עסק למכירה' : 'מסחרי'}${l.kind ? ' · ' + escH(l.kind) : ''}${l.rooms ? ' · ' + l.rooms + ' חד׳' : ''}${l.sqm ? ' · ' + l.sqm + ' מ״ר' : ''}${l.floor != null ? ' · קומה ' + l.floor : ''}</span>
      ${l.description ? `<p class="adm-desc">${escH(l.description)}</p>` : ''}
      <small>מפרסם: ${escH(o.full_name || '—')} · ${ROLE_LABEL[o.role] || ''}${o.company ? ' · ' + escH(o.company) : ''}${o.role === 'broker' ? ` · רישיון ${escH(o.license_no || 'חסר!')}` : ''}${o.phone ? ` · <span dir="ltr">${escH(o.phone)}</span>` : ''} · עודכן ${fmtDate(l.updated_at)}</small>
      <span class="st st-${l.status}">${STATUS_LABEL[l.status]}</span>${l.reject_reason ? `<small class="tv-err">סיבת דחייה: ${escH(l.reject_reason)}</small>` : ''}</div>
    <div class="adm-btns">${actions}</div></article>`;
}
const ADM_RENDER = {
  async pending() {
    const list = await Backend.allListings('pending'), cars = (typeof admCarsBlock === 'function' ? await admCarsBlock('pending') : '') + (typeof admProjectsBlock === 'function' ? await admProjectsBlock('pending') : '');
    if (!list.length && cars) return `<p class="tv-hint">בדקו: הפרטים סבירים, התמונות אמיתיות, ואין תוכן פוגעני.</p>` + cars;
    return list.length ? `<p class="tv-hint">בדקו: הפרטים סבירים, התמונות של הנכס, אין תוכן פוגעני או מפלה, ולמתווך יש מספר רישיון.</p>` + list.map(l => admListingHTML(l, `<button class="btn btn-primary" data-adm-approve="${l.id}"><i class="ti ti-check"></i>אישור</button><button class="btn btn-line" data-adm-reject="${l.id}"><i class="ti ti-x"></i>דחייה</button>`)).join('') + cars : '<p class="adm-empty"><i class="ti ti-circle-check"></i>אין מודעות שממתינות לאישור.</p>';
  },
  async listings() {
    const list = await Backend.allListings(), cars = (typeof admCarsBlock === 'function' ? await admCarsBlock() : '') + (typeof admProjectsBlock === 'function' ? await admProjectsBlock() : '');
    if (!list.length && cars) return cars;
    return list.length ? list.map(l => admListingHTML(l, l.status === 'approved' ? `<button class="btn btn-line" data-adm-status="${l.id}:removed"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : l.status === 'pending' ? `<button class="btn btn-primary" data-adm-approve="${l.id}">אישור</button>` : `<button class="btn btn-line" data-adm-approve="${l.id}">אישור</button>`)).join('') + cars : '<p class="adm-empty">עוד אין מודעות.</p>';
  },
  async ads() {
    const ads = await Backend.ads(true);
    return `<div class="tv-actions" style="margin-top:0"><button class="btn btn-primary" data-adm-ad="new"><i class="ti ti-plus"></i>פרסומת חדשה</button></div><div id="admAdForm"></div>
      ${ads.length ? ads.map(a => `<article class="adm-item"><div class="adm-main"><b>${escH(a.headline)}</b><span>${escH(a.advertiser)} · ${AD_SLOTS[a.slot] || a.slot}${a.cities && a.cities.length ? ' · ' + a.cities.map(escH).join(', ') : ' · כל הארץ'}</span><small>${a.start_date ? 'מ-' + fmtDate(a.start_date) : ''} ${a.end_date ? 'עד ' + fmtDate(a.end_date) : ''}</small>
        <span class="st ${adActiveRow(a) ? 'st-approved' : a.approved ? 'st-pending' : 'st-removed'}">${adActiveRow(a) ? 'באוויר' : a.approved ? 'מאושרת, מחוץ לתאריכים' : 'כבויה'}</span></div>
        <div class="adm-btns"><button class="btn btn-line" data-adm-ad="${a.id}"><i class="ti ti-pencil"></i>עריכה</button><button class="btn btn-line" data-adm-ad-toggle="${a.id}">${a.approved ? 'כיבוי' : 'הפעלה'}</button><button class="tl" data-adm-ad-del="${a.id}" aria-label="מחיקה"><i class="ti ti-trash"></i></button></div></article>`).join('') : '<p class="adm-empty">עוד אין פרסומות. בקשות של מפרסמים מגיעות בלשונית "פניות".</p>'}
      <p class="tv-hint">פרסומות מהקובץ data/ads.json ממשיכות לעבוד גם הן.</p>`;
  },
  async leads() {
    const list = await Backend.leads();
    return list.length ? list.map(r => { const d = r.data || {}, rows = Object.entries(d).filter(([k]) => !['subject', '_handled', 'עמוד'].includes(k) && d[k] !== '');
      return `<article class="adm-item${r.handled ? ' done' : ''}"><div class="adm-main"><b>${escH(TYPE_LABEL[r.type] || r.type || d['סוג פנייה'] || 'פנייה')}</b><dl class="adm-dl">${rows.map(([k, v]) => `<dt>${escH(k)}</dt><dd>${k === 'email' && /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(String(v)) ? `<a href="mailto:${escH(v)}" dir="ltr">${escH(v)}</a>` : escH(Array.isArray(v) ? v.join(', ') : v)}</dd>`).join('')}</dl></div>
        <div class="adm-btns"><button class="btn btn-line" data-adm-lead="${r.id}:${r.handled ? 0 : 1}">${r.handled ? 'סימון כלא טופל' : '<i class="ti ti-check"></i>טופל'}</button></div></article>`; }).join('') : '<p class="adm-empty">עוד אין פניות.</p>';
  },
  async users() {
    const list = await Backend.users(), today = new Date().toISOString().slice(0, 10);
    return list.length ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>שם</th><th>תפקיד</th><th>טלפון</th><th>רישיון</th><th>מנוי</th><th>כונס</th><th>פרימיום</th><th></th></tr></thead><tbody>${list.map(p => `<tr><td>${escH(p.full_name || '—')}${p.email ? `<small dir="ltr">${escH(p.email)}</small>` : ''}</td><td>${ROLE_LABEL[p.role] || p.role}</td><td dir="ltr">${escH(p.phone || '')}</td><td dir="ltr">${escH(p.license_no || '')}</td><td>${p.subscription && typeof subState === 'function' ? `${PLANS[p.subscription.plan] ? PLANS[p.subscription.plan].name : ''} · ${({ none: '', trial_over: 'ניסיון הסתיים', ...SUB_LABEL })[subState(p.subscription)]}` : '—'}</td><td>${p.fc && typeof fcActive === 'function' ? (fcActive(p.fc) ? 'פעיל עד ' + fmtDate(p.fc.current_period_end) : 'הסתיים') : '—'}</td><td>${p.premium_until && p.premium_until >= today ? 'עד ' + fmtDate(p.premium_until) : '—'}</td>
      <td class="adm-btns"><button class="tl" data-adm-bumps="${p.id}:${p.bump_credits || 0}" title="חבילת הקפצות (בלי מנוי)">הקפצות: ${p.bump_credits || 0}</button><button class="tl" data-adm-prem="${p.id}:30"><i class="ti ti-crown"></i>+חודש</button>${p.premium_until && p.premium_until >= today ? `<button class="tl" data-adm-prem="${p.id}:0">ביטול</button>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="tv-hint">פרימיום מתעדכן אוטומטית ממנוי "מקצועי" (ניסיון או תשלום); אפשר גם להוסיף ידנית כאן (למשל בתקופת ההשקה). מודעות של מנוי פרימיום מסומנות "פרימיום · מקודם" ומוצגות ראשונות.</p>` : '<p class="adm-empty">עוד אין משתמשים.</p>';
  }
};
function admAdForm(a = {}) {
  return `<form id="admAd" class="adv-form adv-req" novalidate><fieldset><legend>${a.id ? 'עריכת פרסומת' : 'פרסומת חדשה'}</legend>
    <div class="adv-2"><label><span>מקום</span><select name="slot">${Object.entries(AD_SLOTS).map(([k, t]) => `<option value="${k}"${a.slot === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label><span>תחום</span><select name="field">${Object.keys(AD_ICONS).map(x => `<option${a.field === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <label><span>מפרסם *</span><input name="advertiser" required maxlength="60" value="${escH(a.advertiser || '')}"></label><label><span>כותרת *</span><input name="headline" required maxlength="70" value="${escH(a.headline || '')}"></label>
    <label><span>טקסט</span><input name="text" maxlength="140" value="${escH(a.text || '')}"></label>
    <div class="adv-2"><label><span>כפתור</span><input name="cta" maxlength="20" value="${escH(a.cta || 'לפרטים')}"></label><label><span>קישור (https) *</span><input name="url" type="url" required dir="ltr" value="${escH(a.url || '')}"></label></div>
    <label><span>תמונה (https, לא חובה)</span><input name="image" dir="ltr" value="${escH(a.image || '')}"></label><label><span>אזהרה (חובה במודעות אשראי)</span><input name="disclaimer" maxlength="160" value="${escH(a.disclaimer || '')}"></label>
    <label><span>ערים (בפסיקים, ריק = כל הארץ)</span><input name="cities" value="${escH((a.cities || []).join(', '))}"></label>
    <div class="adv-2"><label><span>מתאריך</span><input name="start_date" type="date" value="${escH(a.start_date || '')}"></label><label><span>עד תאריך</span><input name="end_date" type="date" value="${escH(a.end_date || '')}"></label></div>
    <label class="chk"><input type="checkbox" name="approved"${a.approved ? ' checked' : ''}><span>מאושרת להצגה</span></label></fieldset>
    <div class="adv-preview"><b>תצוגה מקדימה</b><div id="admAdPrev"></div></div><div class="form-err" role="alert" hidden></div>
    <div class="tv-actions"><button class="btn btn-primary" type="submit"><i class="ti ti-device-floppy"></i>שמירה</button><button class="btn btn-line" type="button" data-adm-ad-cancel>ביטול</button></div></form>`;
}
function adFromForm(f, id) {
  const o = Object.fromEntries(new FormData(f)), ad = { slot: o.slot, field: o.field, advertiser: o.advertiser.trim(), headline: o.headline.trim(), text: o.text.trim() || null, cta: o.cta.trim() || 'לפרטים', url: o.url.trim(),
    image: o.image.trim() || null, disclaimer: o.disclaimer.trim() || null, cities: o.cities.split(',').map(s => s.trim()).filter(Boolean), start_date: o.start_date || null, end_date: o.end_date || null, approved: !!o.approved };
  if (id) ad.id = id; return ad;
}
async function openAdEditor(id) {
  const ads = await Backend.ads(true), a = id === 'new' ? {} : ads.find(x => String(x.id) === String(id)) || {};
  const box = $('#admAdForm'); box.innerHTML = admAdForm(a); const f = $('#admAd'), valid = bindValidation(f);
  const prev = () => { const ad = adFromForm(f); $('#admAdPrev').innerHTML = adHTML(ad, true, true); }; f.addEventListener('input', prev); prev();
  f.addEventListener('submit', async e => {
    e.preventDefault(); const err = $('.form-err', f), ad = adFromForm(f, a.id); err.hidden = true;
    if (!valid()) return; if (!/^https:\/\//.test(ad.url)) { err.textContent = 'הקישור חייב להתחיל ב-https://'; err.hidden = false; return; }
    if (CREDIT_FIELDS.includes(ad.field) && !ad.disclaimer) { err.textContent = 'במודעת אשראי חובה אזהרה'; err.hidden = false; return; }
    try { await Backend.saveAd(ad); toast('הפרסומת נשמרה'); renderAdmin(); loadAds(); } catch (ex) { err.textContent = 'השמירה נכשלה'; err.hidden = false; }
  });
  box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
function initAdmin() {
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest('#adminRoot')) return;
    const tab = t.closest('[data-adm-tab]'); if (tab) { ADM_TAB = tab.dataset.admTab; renderAdmin(); return; }
    const ap = t.closest('[data-adm-approve]'); if (ap) { await Backend.setListingStatus(+ap.dataset.admApprove || ap.dataset.admApprove, 'approved'); toast('המודעה אושרה ועלתה לאתר'); renderAdmin(); loadUserListings(); return; }
    const rj = t.closest('[data-adm-reject]'); if (rj) { const why = prompt('סיבת הדחייה (המפרסם יראה אותה):', 'חסרים פרטים או תמונות של הנכס'); if (why === null) return; await Backend.setListingStatus(+rj.dataset.admReject || rj.dataset.admReject, 'rejected', why.slice(0, 300)); toast('המודעה נדחתה'); renderAdmin(); return; }
    const st = t.closest('[data-adm-status]'); if (st) { const [id, s] = st.dataset.admStatus.split(':'); await Backend.setListingStatus(+id || id, s); renderAdmin(); loadUserListings(); return; }
    const ad = t.closest('[data-adm-ad]'); if (ad) { openAdEditor(ad.dataset.admAd); return; }
    if (t.closest('[data-adm-ad-cancel]')) { $('#admAdForm').innerHTML = ''; return; }
    const tg = t.closest('[data-adm-ad-toggle]'); if (tg) { const a = (await Backend.ads(true)).find(x => String(x.id) === tg.dataset.admAdToggle); if (a) { await Backend.saveAd({ ...a, approved: !a.approved }); renderAdmin(); loadAds(); } return; }
    const dl = t.closest('[data-adm-ad-del]'); if (dl) { if (confirm('למחוק את הפרסומת לצמיתות?')) { await Backend.deleteAd(+dl.dataset.admAdDel || dl.dataset.admAdDel); renderAdmin(); loadAds(); } return; }
    const ld = t.closest('[data-adm-lead]'); if (ld) { const [id, h] = ld.dataset.admLead.split(':'); await Backend.markLead(+id, h === '1'); renderAdmin(); return; }
    const pr = t.closest('[data-adm-prem]'); if (pr) { const [id, days] = pr.dataset.admPrem.split(':'), d = new Date(); d.setDate(d.getDate() + (+days)); await Backend.setUser(id, { premium_until: +days ? d.toISOString().slice(0, 10) : null }); toast(+days ? 'פרימיום הופעל לחודש' : 'הפרימיום בוטל'); renderAdmin(); loadUserListings(); }
  });
}
