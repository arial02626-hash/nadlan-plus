/* ===== אזור עסקים (אפיון 2.md, Pro Suite; אריאל 11.12.2026) — למתווך / יזם / סוחר / מנהל =====
   (1) דף עסק ציבורי: ?agency=<כתובת> — שם העסק, תיאור, רישיון (מתווך) וכל המודעות המאושרות. 019_agency_store.sql (agency_page).
   (2) ערכת שיתוף לכל מודעה מאושרת: תמונת פוסט (1080×1080) וסטורי (1080×1920) שנוצרות בדפדפן + טקסט מוכן; הקישור עם utm.
   (3) לוח לידים: כל מי שפנה בצ׳אט או הגיש הצעה על המודעות שלך — שלב, הערה, תאריך מעקב, ייצוא CSV.
       השלבים וההערות נשמרים **במכשיר הזה** (localStorage) — לא בשרת.
   עוד לא: דפי נחיתה נפרדים, פיקסלים (פייסבוק/טיקטוק) וסטטיסטיקות — רק באישור אריאל ועדכון מדיניות הפרטיות. */
const BIZ_ROLES = ['broker', 'developer', 'dealer', 'admin'];
const CRM_STAGES = [['new', 'חדש'], ['work', 'בטיפול'], ['visit', 'תיאום צפייה'], ['deal', 'משא ומתן'], ['done', 'נסגר']];
Object.assign(Live, { async agencyPage(slug) { const { data, error } = await this.sb.rpc('agency_page', { p_slug: slug }); if (error) throw error; return data; } });
Object.assign(Demo, {
  async agencyPage(slug) {
    const d = this.db(), u = d.users.find(x => x.store_slug === slug && BIZ_ROLES.includes(x.role)); if (!u) return null;
    return { name: u.company || u.full_name, person: u.full_name, role: u.role, license: u.role === 'broker' ? u.license_no : null, about: u.store_about || null,
      homes: d.listings.filter(l => l.owner_id === u.id && l.status === 'approved').map(l => l.id), cars: (d.cars || []).filter(c => c.owner_id === u.id && c.status === 'approved').map(c => c.id) };
  }
});
const _demoSaveProfile = Demo.saveProfile;
Demo.saveProfile = async function (p) { const r = await _demoSaveProfile.call(this, p); const d = this.db(), u = d.users.find(x => x.id === d.session);
  if ('store_slug' in p) { if (p.store_slug && d.users.some(x => x.id !== u.id && x.store_slug === p.store_slug)) throw new Error('duplicate'); u.store_slug = p.store_slug; } if ('store_about' in p) u.store_about = p.store_about; this.save(d); return u; };

// ---- (1) דף עסק ----
async function openAgencyFromUrl() {
  const slug = new URLSearchParams(location.search).get('agency'); if (!slug) return;
  let a = null; try { a = await Backend.agencyPage(slug.toLowerCase()); } catch (e) { /* ignore */ }
  if (!a) { toast('דף העסק לא נמצא'); return; }
  const show = () => {
    const homes = a.homes.map(id => LISTINGS.find(l => l.id === 'u' + id)).filter(Boolean), cars = a.cars.map(id => (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + id)).filter(Boolean);
    const role = { broker: 'משרד תיווך', developer: 'יזם / קבלן', dealer: 'סוכנות רכב', admin: 'NexIL' }[a.role] || '';
    openDlg('html', { wide: true, kind: 'agency', html: `<div class="ag-head"><span class="ag-ic"><i class="ti ti-building-store"></i></span><div><h3 id="dlgTitle">${escH(a.name)}</h3><p class="sm">${role}${a.license ? ` · רישיון תיווך <span dir="ltr">${escH(a.license)}</span>` : ''}${a.person && a.person !== a.name ? ' · ' + escH(a.person) : ''}</p></div></div>
      ${a.about ? `<p class="ag-about"${UC(true)}>${escH(a.about)}</p>` : ''}
      <h4>${homes.length + cars.length} מודעות</h4>
      <ul class="ag-list">${homes.map(l => `<li><button data-open-listing="${l.id}"><b class="num">${money(l)}</b><span>${escH(l.street)}, ${escH(l.city)}${l.rooms ? ` · ${l.rooms} חד׳` : ''}</span></button></li>`).join('')}
        ${cars.map(c => `<li><button data-open-car="${c.id}"><b class="num">${fmtPrice(c.price)}</b><span>${escH(c.make)} ${escH(c.model)} ${c.year} · ${escH(c.city || '')}</span></button></li>`).join('')}</ul>
      ${!homes.length && !cars.length ? '<p class="tv-hint">כרגע אין מודעות פעילות.</p>' : ''}` });
  };
  if (LISTINGS.some(l => l.user) || !a.homes.length) show(); else addEventListener('np:listings', function h() { removeEventListener('np:listings', h); show(); });
}
document.addEventListener('click', e => { const c = e.target.closest('[data-open-car]'); if (c) { closeDlg(); goTo('cars'); openCar(c.dataset.openCar); } });
setTimeout(() => openAgencyFromUrl(), 0);   // חבילה 9: app50 מחליף את הפונקציה (ממתין לשרת)

// ---- (2) ערכת שיתוף ----
const siteUrl = () => location.origin + location.pathname;
function shareText(x, kind) {
  const url = `${siteUrl()}?${kind === 'car' ? 'car=uc' : 'l=u'}${x.id}&utm_source=social&utm_medium=post&utm_campaign=listing`;
  const t = kind === 'car' ? `🚗 ${x.make} ${x.model} ${x.year} · יד ${x.hand || '-'} · ${nf.format(x.km || 0)} ק״מ\n💰 ${fmtPrice(x.price)}\n📍 ${x.city}`
    : `🏠 ${x.mode === 'rent' ? 'להשכרה' : 'למכירה'}: ${x.street}, ${x.city}${x.rooms ? `\n🛏 ${x.rooms} חדרים` : ''}${x.sqm ? ` · ${x.sqm} מ״ר` : ''}${x.floor != null ? ` · קומה ${x.floor}` : ''}\n💰 ${fmtPrice(x.price)}${x.mode === 'rent' ? ' לחודש' : ''}`;
  return { url, text: `${t.split('\n').map(s => I18N.tr(s)).join('\n')}\n\n${I18N.tr('כל הפרטים והתמונות:')}\n${url}` };   // בשפת האתר (רחוב שמשתמש כתב נשאר כמו שהוא)
}
async function shareImage(x, kind, story) {
  const W = 1080, H = story ? 1920 : 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement), col = v => css.getPropertyValue(v).trim() || '#333';
  g.fillStyle = col('--brand'); g.fillRect(0, 0, W, H);
  const pub = (kind === 'car' ? (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + x.id) : LISTINGS.find(l => l.id === 'u' + x.id)) || {};
  const src = (pub.photos || [])[0] || pub.img;
  const ph = story ? 1150 : 700;
  if (src) { try { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = typeof demoPhotoUrl === 'function' ? await demoPhotoUrl(src) : src; await im.decode();
    const s = Math.max(W / im.width, ph / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, (W - w) / 2, (ph - h) / 2, w, h); } catch (e) { /* בלי תמונה */ } }
  g.fillStyle = col('--white'); g.textAlign = 'right'; g.direction = 'rtl';
  const y0 = ph + (story ? 140 : 110), font = (s, w) => `${w || 700} ${s}px Heebo, Arial, sans-serif`;
  g.font = font(story ? 110 : 90, 800); g.fillText(fmtPrice(x.price) + (x.mode === 'rent' ? ' לחודש' : ''), W - 60, y0);
  g.font = font(story ? 60 : 50, 600); g.fillText(kind === 'car' ? `${x.make} ${x.model} ${x.year}` : `${x.street}, ${x.city}`, W - 60, y0 + (story ? 110 : 85));
  g.font = font(story ? 48 : 40, 400); g.fillText(kind === 'car' ? `יד ${x.hand || '-'} · ${nf.format(x.km || 0)} ק״מ · ${x.city}` : [x.rooms && `${x.rooms} חדרים`, x.sqm && `${x.sqm} מ״ר`, x.floor != null && `קומה ${x.floor}`].filter(Boolean).join(' · '), W - 60, y0 + (story ? 200 : 155));
  g.font = font(story ? 52 : 42, 800); g.textAlign = 'left'; g.fillText('NexIL', 60, H - 60);
  return cv;
}
async function shareKit(kind, id) {
  const list = kind === 'car' ? await Backend.myCars() : await Backend.myListings(), x = list.find(i => String(i.id) === String(id)); if (!x) return;
  const st = shareText(x, kind);
  openDlg('html', { kind: 'sharekit', html: `<h3 id="dlgTitle"><i class="ti ti-photo-share"></i> ערכת שיתוף</h3>
    <div class="sk-prev"><canvas class="sk-cv" aria-label="תצוגה מקדימה של תמונת הפוסט"></canvas></div>
    <div class="offer-acts"><button class="btn btn-primary sm" data-sk="post">הורדת תמונת פוסט (ריבוע)</button><button class="btn btn-line sm" data-sk="story">הורדת תמונת סטורי</button></div>
    <label class="sk-lab"><span>טקסט לפוסט</span><textarea class="sk-text" rows="7">${escH(st.text)}</textarea></label>
    <div class="offer-acts"><button class="btn btn-line sm" data-sk="copy">העתקת הטקסט</button></div>
    <p class="sm tc-note">הקישור כולל סימון utm, כך שכלי סטטיסטיקה (אם תחברו) יראו שהגולשים הגיעו מהרשתות.</p>` });
  const prev = await shareImage(x, kind, false), pc = $('.sk-cv'); pc.width = 540; pc.height = 540; pc.getContext('2d').drawImage(prev, 0, 0, 540, 540);
  $$('[data-sk]').forEach(b => b.addEventListener('click', async () => {
    if (b.dataset.sk === 'copy') { try { await navigator.clipboard.writeText($('.sk-text').value); toast('הטקסט הועתק'); } catch (e) { $('.sk-text').select(); } return; }
    const cv = b.dataset.sk === 'post' ? prev : await shareImage(x, kind, true), a = document.createElement('a');
    try { a.href = cv.toDataURL('image/jpeg', 0.9); } catch (e) { toast('התמונה של המודעה לא מאפשרת הורדה. נסו שוב בלי תמונה.'); return; }
    a.download = `nexil-${kind}-${x.id}-${b.dataset.sk}.jpg`; a.click();
  }));
}

// ---- (3) לוח לידים ----
const crmKey = () => 'nadlanplus_crm_' + ((Backend.user() || {}).id || '');
const crmLoad = () => { try { return JSON.parse(localStorage.getItem(crmKey())) || {}; } catch (e) { return {}; } };
const crmSave = m => localStorage.setItem(crmKey(), JSON.stringify(m));
async function crmLeads() {
  const [cs, os] = await Promise.all([Backend.conversations ? Backend.conversations().catch(() => []) : [], Backend.offers ? Backend.offers().catch(() => []) : []]);
  return [...cs.filter(c => c.mine === 'seller').map(c => ({ key: 'c' + c.id, name: c.other_name, title: c.title, src: 'צ׳אט', at: c.last_at, chat: c.id })),
    ...os.filter(o => o.mine === 'seller').map(o => ({ key: 'o' + o.id, name: o.other_name, title: o.title, src: `הצעה ${fmtPrice(o.amount)}`, at: o.updated_at }))];
}
async function renderBizArea(root) {
  const u = Backend.user(); if (!u || !BIZ_ROLES.includes(u.role)) return;
  let sec = $('#bizArea'); if (sec) sec.remove();
  sec = document.createElement('section'); sec.className = 'panel biz-area'; sec.id = 'bizArea';
  const [leads, homes, cars] = await Promise.all([crmLeads(), Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : []]);
  const m = crmLoad(), st = k => (m[k] || {}).stage || 'new', today = isoDay(Date.now());
  const appr = [...homes.filter(l => l.status === 'approved').map(l => ['home', l.id, `${l.street}, ${l.city}`]), ...cars.filter(c => c.status === 'approved').map(c => ['car', c.id, `${c.make} ${c.model} ${c.year}`])];
  const link = u.store_slug ? bizLink(u.store_slug, u.role) : '';   // חבילה 13: ?agent= / ?dealer= / ?agency=
  sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-briefcase"></i> אזור עסקים</h2>
    <details class="biz-blk" ${u.store_slug ? '' : 'open'}><summary><b>דף העסק שלך</b>${link ? ` <a href="${escH(link)}" target="_blank" rel="noopener" dir="ltr" class="sm">${escH(link.replace(/^https?:\/\//, ''))}</a>` : ''}</summary>
      <form class="biz-store"><label><span>כתובת הדף (אותיות באנגלית, ספרות ומקף)</span><input name="store_slug" dir="ltr" pattern="[a-z0-9][a-z0-9\\-]{2,39}" maxlength="40" value="${escH(u.store_slug || '')}" placeholder="my-office"></label>
      <label><span>כמה מילים על העסק (עד 500 תווים)</span><textarea name="store_about" maxlength="500" rows="3">${escH(u.store_about || '')}</textarea></label>
      ${bizExtraHTML(u)}
      <div class="offer-acts"><button class="btn btn-primary sm">שמירה</button>${link ? '<button type="button" class="btn btn-line sm" data-biz-copy>העתקת הקישור</button>' : ''}</div><p class="form-err" hidden></p></form></details>
    <details class="biz-blk"><summary><b>ערכת שיתוף לרשתות</b> <small>${appr.length} מודעות מאושרות</small></summary>
      ${appr.length ? `<ul class="ag-list">${appr.map(([k, id, t]) => `<li><button data-sharekit="${k}:${id}"><i class="ti ti-photo-share"></i><span>${escH(t)}</span></button></li>`).join('')}</ul>` : '<p class="tv-hint">כשתהיה מודעה מאושרת, אפשר ליצור לה כאן תמונה וטקסט לפוסט.</p>'}</details>
    <details class="biz-blk" open><summary><b>לידים</b> <small>${leads.length}</small></summary>
      ${leads.length ? `<div class="crm-board">${CRM_STAGES.map(([k, t]) => { const ls = leads.filter(l => st(l.key) === k); return `<div class="crm-col"><h4>${t} <small>${ls.length}</small></h4>${ls.map(l => { const r = m[l.key] || {}, due = r.follow && r.follow <= today; return `<div class="crm-card${due ? ' due' : ''}" data-lead="${l.key}">
        <b>${escH(l.name)}</b><small>${escH(l.title)} · ${escH(l.src)}</small>
        <label class="sm">שלב <select data-crm="stage">${CRM_STAGES.map(([v, n]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="sm">מעקב <input type="date" data-crm="follow" value="${escH(r.follow || '')}"></label>${due ? '<span class="sm crm-due">הגיע זמן לחזור</span>' : ''}
        <textarea data-crm="note" rows="2" maxlength="500" placeholder="הערה">${escH(r.note || '')}</textarea>${l.chat ? `<button class="btn btn-ghost sm" data-chat="${l.chat}">לשיחה</button>` : ''}</div>`; }).join('')}</div>`; }).join('')}</div>
        <div class="offer-acts"><button class="btn btn-line sm" data-crm-csv><i class="ti ti-download"></i> ייצוא ל-CSV (אקסל)</button></div>
        <p class="sm tc-note">השלבים, ההערות ותאריכי המעקב נשמרים במכשיר הזה בלבד.</p>` : '<p class="tv-hint">כשמישהו יפנה בצ׳אט או יגיש הצעה על המודעות שלך, הוא יופיע כאן.</p>'}</details>`;
  const after = $('#myOffers', root) || $('#myMessages', root) || $('.acc-grid', root); if (after) after.after(sec); else root.append(sec);
  $('.biz-store', sec).addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, er = $('.form-err', f), slug = f.store_slug.value.trim().toLowerCase();
    try { await Backend.saveProfile({ store_slug: slug || null, store_about: f.store_about.value.trim() || null, ...bizExtraVals(f) }); toast('נשמר'); renderBizArea(root); }
    catch (ex) { er.textContent = /duplicate|unique|23505/.test(String(ex.message || ex.code)) ? 'הכתובת הזו כבר תפוסה. בחרו אחרת.' : 'השמירה נכשלה. בדקו את הכתובת (אנגלית קטנה, ספרות ומקף, 3–40 תווים).'; er.hidden = false; }
  });
  const cp = $('[data-biz-copy]', sec); if (cp) cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); toast('הקישור הועתק'); } catch (e) { prompt('הקישור:', link); } });
  sec.addEventListener('change', e => { const c = e.target.closest('[data-lead]'), f = e.target.dataset.crm; if (!c || !f) return; const mm = crmLoad(); mm[c.dataset.lead] = { ...(mm[c.dataset.lead] || {}), [f]: e.target.value }; crmSave(mm); if (f === 'stage') renderBizArea(root); });
  sec.addEventListener('click', e => {
    const k = e.target.closest('[data-sharekit]'); if (k) { const [kind, id] = k.dataset.sharekit.split(':'); shareKit(kind, id); return; }
    if (e.target.closest('[data-crm-csv]')) {
      const mm = crmLoad(), q = v => `"${String(v || '').replace(/"/g, '""')}"`, rows = [['שם', 'מודעה', 'מקור', 'שלב', 'מעקב', 'הערה', 'עדכון אחרון']].concat(leads.map(l => { const r = mm[l.key] || {}; return [l.name, l.title, l.src, (CRM_STAGES.find(s => s[0] === (r.stage || 'new')) || [])[1], r.follow, r.note, (l.at || '').slice(0, 10)]; }));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'nexil-leads.csv'; a.click();
    }
  });
}
