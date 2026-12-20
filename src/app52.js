/* ===== חבילה 13 (20.12.2026): דף מתווך ודף סוכנות רכב + מדריך משרדים וסוכנויות =====
   ?agent=<כתובת> (מתווך) / ?dealer=<כתובת> (סוכנות רכב) / ?agency=<כתובת> (קישורים ישנים, כל סוגי העסקים) — אותו דף עסק (app50).
   נוסף לדף: תמונה או לוגו, אזורי פעילות, כתובת ושעות פעילות (סוכנות רכב), "הצגת מספר טלפון" — רק אם העסק בחר (agency_phone, נשלף בלחיצה), ושיתוף.
   מדריך #agents: משרדי תיווך וסוכנויות רכב, לפי עיר. "מומלצים באזור" = דירוג עם משקל למספר ההמלצות (בסיס 4.0, משקל 3), ואז מספר המודעות הפעילות.
   תמונה: דלי profile-images (ציבורי, עד 2MB, webp/jpeg/png), כל עסק רק בתיקייה שלו. מוקטנת בדפדפן ל-512px. בלי אישור מראש
   (כמו "כמה מילים על העסק"); המנהל יכול להסיר אותה ב-admin.html.
   כותרת הלשונית לפי העסק כשהדף פתוח. תמונת שיתוף לכל עסק (Open Graph) צריכה שרת — אחרי המעבר ל-Vercel (חבילה 1ב).
   מסד הנתונים: supabase/migrations/031_business_pages.sql. */
const IMG_BUCKET = 'profile-images', AREAS_MAX = 10, IMG_MAX = 2 * 1024 * 1024;
const bizParam = role => role === 'broker' ? 'agent' : role === 'dealer' ? 'dealer' : 'agency';
const bizLink = (slug, role) => `${siteUrl()}?${bizParam(role)}=${encodeURIComponent(slug)}`;
const bizImgUrl = p => !p ? '' : /^data:image\/(webp|png|jpeg);base64,/.test(p) ? p
  : (typeof CONFIG !== 'undefined' && CONFIG.supabase && CONFIG.supabase.url && /^[0-9a-f-]{36}\/[a-z0-9_-]{1,64}\.(webp|jpg|jpeg|png)$/.test(p))
    ? `${CONFIG.supabase.url.replace(/\/$/, '')}/storage/v1/object/public/${IMG_BUCKET}/${p}` : '';
const bizInitials = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('');
const bizImgHTML = (path, name, cls) => { const u = bizImgUrl(path); return u ? `<img class="${cls}" src="${escH(u)}" alt="" width="64" height="64" loading="lazy" decoding="async">` : `<span class="${cls} biz-ini" aria-hidden="true">${escH(bizInitials(name)) || '<i class="ti ti-building-store"></i>'}</span>`; };

/* ---------- נתונים ---------- */
Object.assign(Live, {
  async agencyPhone(slug) { const { data, error } = await this.sb.rpc('agency_phone', { p_slug: slug }); if (error) throw error; return data || null; },
  async agencyDirectory(role, city) { const { data, error } = await this.sb.rpc('agency_directory', { p_role: role || null, p_city: city || null }); if (error) throw error; return data || []; },
  async uploadStoreImage(blob) {
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg', path = `${this.session.user.id}/img-${Date.now().toString(36)}.${ext}`;
    const { error } = await this.sb.storage.from(IMG_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }); if (error) throw error; return path;
  },
  async removeStoreImageFile(path) { if (!path || /^data:/.test(path)) return; const { error } = await this.sb.storage.from(IMG_BUCKET).remove([path]); if (error) console.warn('מחיקת תמונה', error); },
});
Object.assign(Demo, {
  async agencyPhone(slug) { const u = this.db().users.find(x => x.store_slug === slug && BIZ_ROLES.includes(x.role) && !x.blocked_at); return u && u.store_show_phone && u.phone ? u.phone : null; },
  async agencyDirectory(role, city) {
    const d = this.db(), roles = ['broker', 'dealer', 'developer'].includes(role) ? [role] : ['broker', 'dealer'], c = String(city || '').trim();
    const rows = d.users.filter(u => u.store_slug && !u.blocked_at && roles.includes(u.role)).map(u => {
      const homes = d.listings.filter(l => l.owner_id === u.id && l.status === 'approved'), cars = (d.cars || []).filter(x => x.owner_id === u.id && x.status === 'approved');
      const rv = (d.reviews || []).filter(r => r.agent_id === u.id && r.status === 'approved'), n = rv.length, av = n ? rv.reduce((s, r) => s + +r.stars, 0) / n : null;
      return { u, homes, cars, n, av, score: ((av || 0) * n + 4 * 3) / (n + 3) };
    }).filter(x => !c || (x.u.store_areas || []).includes(c) || x.homes.some(l => l.city === c) || x.cars.some(k => k.city === c));
    rows.sort((a, b) => b.score - a.score || (b.homes.length + b.cars.length) - (a.homes.length + a.cars.length) || String(a.u.created_at || '').localeCompare(String(b.u.created_at || '')));
    return rows.slice(0, 100).map(x => ({ slug: x.u.store_slug, name: x.u.company || x.u.full_name, role: x.u.role, image: x.u.store_image || null, areas: x.u.store_areas || [],
      active: x.homes.length + x.cars.length, count: x.n, avg: x.av == null ? null : Math.round(x.av * 10) / 10, since: x.u.created_at || null }));
  },
  async uploadStoreImage(blob) { return await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); }); },
  async removeStoreImageFile() { },
});
const _demoAgencyCard13 = Demo.agencyCard;
Demo.agencyCard = async function (kind, id) {
  const c = await _demoAgencyCard13.call(this, kind, id); if (!c) return c;
  const o = this.db().users.find(u => u.store_slug === c.slug) || {};
  return Object.assign(c, { role: o.role || null, image: o.store_image || null });
};
const _demoAgencyPage13 = Demo.agencyPage;
Demo.agencyPage = async function (slug) {
  const a = await _demoAgencyPage13.call(this, slug); if (!a) return a;
  const u = this.db().users.find(x => x.store_slug === slug) || {};
  return Object.assign(a, { slug, image: u.store_image || null, areas: u.store_areas || [], address: u.store_address || null, hours: u.store_hours || null, phone: !!(u.store_show_phone && u.phone) });
};
const _demoSave13 = Demo.saveProfile;
Demo.saveProfile = async function (p) {
  const r = await _demoSave13.call(this, p), d = this.db(), u = d.users.find(x => x.id === d.session); let ch = false;
  ['store_image', 'store_areas', 'store_address', 'store_hours', 'store_show_phone'].forEach(k => { if (u && k in p) { u[k] = p[k]; ch = true; } });
  if (ch) { this.save(d); this.emit(); return u; } return r;
};

/* ---------- דף העסק: כתובת לפי הסוג, תמונה, אזורים, כתובת ושעות, טלפון ושיתוף ---------- */
openAgencyFromUrl = async function () {
  const q = new URLSearchParams(location.search), slug = q.get('agent') || q.get('dealer') || q.get('agency'); if (!slug) return;
  await agReady; openAgency(slug.toLowerCase());
};
const AG13 = { title: null, desc: null };
const _renderAgency13 = renderAgency;
renderAgency = function () { _renderAgency13(); try { agEnhance(); } catch (e) { console.warn('דף העסק', e); } };
function agEnhance() {
  const a = AG.a, pg = dlg.open && $('.ag-page', dlgBody); if (!a || !pg) return;
  const ic = $('.ag-head .ag-ic', pg); if (ic) ic.outerHTML = bizImgHTML(a.image, a.name, 'ag-ic ag-img');
  const facts = $('.ag-facts', pg); if (!facts || $('.ag-more', pg)) return;
  const areas = (a.areas || []).filter(Boolean), q = encodeURIComponent(a.address || '');
  facts.insertAdjacentHTML('afterend', `<div class="ag-more">
    ${areas.length ? `<p class="ag-areas"><span class="ag-lbl"><i class="ti ti-map-pin" aria-hidden="true"></i>אזורי פעילות</span><span class="chips">${areas.map(c => `<span class="chip-s">${escH(c)}</span>`).join('')}</span></p>` : ''}
    ${a.role === 'dealer' && a.address ? `<p class="ag-addr"><i class="ti ti-building" aria-hidden="true"></i><span${UC(true)}>${escH(a.address)}</span><span class="ag-nav"><a href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener">Waze</a><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google Maps</a></span></p>` : ''}
    ${a.role === 'dealer' && a.hours ? `<p class="ag-hours"><i class="ti ti-clock" aria-hidden="true"></i><span${UC(true)}>${escH(a.hours)}</span></p>` : ''}
    <div class="contact-acts ag-acts">${a.phone ? `<button type="button" class="btn btn-line" data-ag-phone="${escH(a.slug || AG.slug)}"><i class="ti ti-phone"></i>הצגת מספר טלפון</button>` : ''}<button type="button" class="btn btn-ghost" data-ag-share><i class="ti ti-share"></i>שיתוף הדף</button></div></div>`);
  if (AG13.title == null) {
    AG13.title = document.title; const md = $('meta[name="description"]'); AG13.desc = md ? md.getAttribute('content') : null;
    dlg.addEventListener('close', () => { if (AG13.title != null) document.title = AG13.title; const m = $('meta[name="description"]'); if (m && AG13.desc != null) m.setAttribute('content', AG13.desc); AG13.title = AG13.desc = null; }, { once: true });
  }
  document.title = `${a.name} | NexIL`;
  const md = $('meta[name="description"]'); if (md) md.setAttribute('content', String(a.about || a.name).slice(0, 160));
}
document.addEventListener('click', async e => {
  const pb = e.target.closest('[data-ag-phone]');
  if (pb) {
    pb.disabled = true; let p = null;
    try { p = await Backend.agencyPhone(pb.dataset.agPhone); } catch (ex) { pb.disabled = false; toast('לא הצלחנו להביא את המספר. נסו שוב.'); return; }
    if (!p) { pb.outerHTML = '<p class="sm phone-none"><i class="ti ti-phone-off"></i> העסק לא מציג כרגע טלפון.</p>'; return; }
    const txt = encodeURIComponent('שלום, הגעתי אליך דרך דף העסק ב-NexIL');
    pb.outerHTML = `<a class="btn btn-line phone-num" href="tel:${escH(p.replace(/[^\d+]/g, ''))}" dir="ltr"><i class="ti ti-phone"></i>${escH(p)}</a><a class="btn btn-line" href="https://wa.me/${waNum(p)}?text=${txt}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</a>`;
    return;
  }
  if (e.target.closest('[data-ag-share]') && AG.a) {
    const url = bizLink(AG.a.slug || AG.slug, AG.a.role), title = `${AG.a.name} | NexIL`;
    if (navigator.share) { try { await navigator.share({ title, url }); } catch (ex) { /* בוטל */ } return; }
    try { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } catch (ex) { prompt('הקישור:', url); }
  }
});

/* ---------- אזור עסקים ב"החשבון שלי": תמונה, אזורים, כתובת, שעות, טלפון ---------- */
const areaChip = c => `<span class="chip-s" data-area="${escH(c)}">${escH(c)}<button type="button" class="chip-x" data-area-del aria-label="הסרה: ${escH(c)}"><i class="ti ti-x" aria-hidden="true"></i></button></span>`;
function bizExtraHTML(u) {
  const dealer = u.role === 'dealer', logo = dealer || u.role === 'developer', has = !!bizImgUrl(u.store_image);
  return `<div class="biz-img-row"><span class="biz-img-prev">${bizImgHTML(u.store_image, u.company || u.full_name, 'biz-img')}</span>
      <div><b>${logo ? 'לוגו' : 'תמונת פרופיל או לוגו'}</b><small class="tc-note">JPG, PNG או WebP. התמונה מוקטנת ומופיעה בדף העסק ובמדריך המשרדים.</small>
      <div class="offer-acts"><label class="btn btn-line sm biz-img-up"><i class="ti ti-upload" aria-hidden="true"></i><span class="biz-img-up-t">${has ? 'החלפת תמונה' : 'העלאת תמונה'}</span><input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" data-biz-img></label>
      <button type="button" class="btn btn-ghost sm" data-biz-img-del${has ? '' : ' hidden'}><i class="ti ti-trash"></i>הסרת התמונה</button></div></div></div>
    <fieldset class="biz-areas"><legend>אזורי פעילות <small>(עד ${AREAS_MAX} יישובים)</small></legend>
      <div class="chips" data-biz-areas>${(u.store_areas || []).map(areaChip).join('')}</div>
      <div class="biz-area-add"><input data-ac="city" data-biz-area-in autocomplete="off" placeholder="הקלידו יישוב" aria-label="הוספת יישוב"><button type="button" class="btn btn-line sm" data-biz-area-add>הוספה</button></div></fieldset>
    ${dealer ? `<label><span>כתובת הסוכנות</span><input name="store_address" maxlength="120" value="${escH(u.store_address || '')}" placeholder="רחוב, מספר ועיר"></label>
    <label><span>שעות פעילות</span><input name="store_hours" maxlength="160" value="${escH(u.store_hours || '')}" placeholder="א׳–ה׳ 9:00–19:00, ו׳ 9:00–13:00"></label>` : ''}
    <label class="rv-chk"><input type="checkbox" name="store_show_phone"${u.store_show_phone ? ' checked' : ''}${u.phone ? '' : ' disabled'}><span>להציג בדף העסק כפתור "הצגת מספר טלפון"${u.phone ? ` (<span dir="ltr">${escH(u.phone)}</span>)` : ''}</span></label>
    ${u.phone ? '' : '<p class="tc-note">כדי להציג טלפון, הוסיפו מספר בפרופיל.</p>'}`;
}
function bizExtraVals(f) {
  const u = Backend.user() || {}, box = $('[data-biz-areas]', f), inp = $('[data-biz-area-in]', f);
  const areas = [...$$('[data-area]', box)].map(x => x.dataset.area), pend = inp && cityKnownName(inp.value);
  if (pend && !areas.includes(pend) && areas.length < AREAS_MAX) areas.push(pend);
  const o = { store_areas: areas.slice(0, AREAS_MAX), store_show_phone: !!(f.store_show_phone && f.store_show_phone.checked && u.phone) };
  const clean = v => String(v || '').replace(/[<>]/g, '').trim() || null;
  if (f.store_address) o.store_address = clean(f.store_address.value);
  if (f.store_hours) o.store_hours = clean(f.store_hours.value);
  if (u.role !== 'dealer') { o.store_address = null; o.store_hours = null; }   // מי שעבר מסוכנות רכב לסוג אחר — הכתובת והשעות לא נשארות בדף
  return o;
}
async function bizShrink(file) {   // עד 512px, WebP (בספארי שלא מקודד WebP — PNG)
  let src = null; try { src = await createImageBitmap(file); } catch (e) { src = null; }
  if (!src) { src = new Image(); const url = URL.createObjectURL(file); try { src.src = url; await src.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight; if (!w || !h) throw new Error('bad image');
  const s = Math.min(1, 512 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  const enc = t => new Promise(r => c.toBlob(r, t, 0.86));
  let b = await enc('image/webp'); if (!b || b.type !== 'image/webp') b = await enc('image/png');
  if (!b || b.size > IMG_MAX) b = await enc('image/jpeg');
  if (!b || b.size > IMG_MAX) throw new Error('too big'); return b;
}
function bindBizExtra(sec) {
  const f = $('.biz-store', sec); if (!f || f._b13) return; f._b13 = true;
  const box = $('[data-biz-areas]', f), inp = $('[data-biz-area-in]', f), fi = $('[data-biz-img]', f), del = $('[data-biz-img-del]', f);
  const add = async quiet => {
    await loadList('cities').catch(() => { }); const v = cityKnownName(inp.value); if (!v) { if (!quiet && inp.value.trim()) toast('בחרו יישוב מהרשימה'); return; }
    const have = [...$$('[data-area]', box)].map(x => x.dataset.area);
    if (!have.includes(v)) { if (have.length >= AREAS_MAX) { toast(`אפשר עד ${AREAS_MAX} יישובים`); return; } box.insertAdjacentHTML('beforeend', areaChip(v)); }
    inp.value = '';
  };
  $('[data-biz-area-add]', f).addEventListener('click', () => { add(false); inp.focus(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (inp.getAttribute('aria-expanded') !== 'true') add(false); } });
  inp.addEventListener('change', () => add(true));
  box.addEventListener('click', e => { const x = e.target.closest('[data-area-del]'); if (x) { x.closest('[data-area]').remove(); inp.focus(); } });
  const setPrev = p => { const u = Backend.user() || {}; $('.biz-img-prev', f).innerHTML = bizImgHTML(p, u.company || u.full_name, 'biz-img'); $('.biz-img-up-t', f).textContent = p ? 'החלפת תמונה' : 'העלאת תמונה'; del.hidden = !p; };
  fi.addEventListener('change', async () => {
    const file = fi.files && fi.files[0]; fi.value = ''; if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('אפשר להעלות רק תמונה מסוג JPG, PNG או WebP'); return; }
    if (file.size > 20 * 1024 * 1024) { toast('הקובץ גדול מדי. נסו תמונה אחרת.'); return; }
    const lab = fi.closest('label'); lab.classList.add('busy'); let path = null, saved = false;
    try {
      const old = (Backend.user() || {}).store_image; path = await Backend.uploadStoreImage(await bizShrink(file));
      BIZ_SNAP = { until: Date.now() + 8000, v: bizSnap(f) };   // שמירת התמונה מציירת מחדש את "החשבון שלי" — מה שהוקלד ועוד לא נשמר חוזר לטופס
      await Backend.saveProfile({ store_image: path }); saved = true;
      if (old && old !== path) Backend.removeStoreImageFile(old).catch(() => { });
      setPrev(path); toast('התמונה נשמרה');
    } catch (e) {
      console.warn('העלאת תמונה', e);
      if (path && !saved) Backend.removeStoreImageFile(path).catch(() => { });   // הקובץ עלה אבל לא נשמר בפרופיל — לא משאירים קובץ יתום
      toast('העלאת התמונה נכשלה. נסו תמונה אחרת.');
    }
    finally { lab.classList.remove('busy'); }
  });
  del.addEventListener('click', async () => {
    const old = (Backend.user() || {}).store_image; if (!old) return;
    try { BIZ_SNAP = { until: Date.now() + 8000, v: bizSnap(f) }; await Backend.saveProfile({ store_image: null }); Backend.removeStoreImageFile(old).catch(() => { }); setPrev(null); toast('התמונה הוסרה'); }
    catch (e) { toast('לא הצלחנו להסיר את התמונה. נסו שוב.'); }
  });
}
const _renderBizArea13 = renderBizArea;
let BIZ_SNAP = null;
const bizSnap = f => ({ slug: f.store_slug ? f.store_slug.value : null, about: f.store_about ? f.store_about.value : null,
  areas: [...$$('[data-area]', f)].map(x => x.dataset.area), pend: ($('[data-biz-area-in]', f) || {}).value || '',
  addr: f.store_address ? f.store_address.value : null, hours: f.store_hours ? f.store_hours.value : null, phone: f.store_show_phone ? f.store_show_phone.checked : null });
function bizRestore(f, s) {
  if (s.slug != null && f.store_slug) f.store_slug.value = s.slug;
  if (s.about != null && f.store_about) f.store_about.value = s.about;
  const box = $('[data-biz-areas]', f); if (box) box.innerHTML = s.areas.map(areaChip).join('');
  const inp = $('[data-biz-area-in]', f); if (inp) inp.value = s.pend;
  if (s.addr != null && f.store_address) f.store_address.value = s.addr;
  if (s.hours != null && f.store_hours) f.store_hours.value = s.hours;
  if (s.phone != null && f.store_show_phone && !f.store_show_phone.disabled) f.store_show_phone.checked = s.phone;
}
renderBizArea = async function (root) {
  await _renderBizArea13(root); const sec = $('#bizArea'); if (!sec) return; bindBizExtra(sec);
  const f = $('.biz-store', sec); if (f && BIZ_SNAP && Date.now() < BIZ_SNAP.until) bizRestore(f, BIZ_SNAP.v);
};

/* ---------- מדריך: #agents ---------- */
const ADIR = { role: 'broker', city: '', seq: 0 };
async function dirRender() {
  const box = $('#dirList'); if (!box) return;
  const seq = ++ADIR.seq; box.setAttribute('aria-busy', 'true'); await agReady; if (seq !== ADIR.seq) return;
  $$('[data-dir-role]').forEach(b => { const on = b.dataset.dirRole === ADIR.role; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  box.setAttribute('aria-labelledby', ADIR.role === 'dealer' ? 'dirTabDealer' : 'dirTabBroker');
  const hd = $('#dirHead'); if (hd) hd.innerHTML = ADIR.city ? `<span>מומלצים באזור</span> <b>${escH(ADIR.city)}</b>` : '<span>כל הארץ</span>';
  let rows = [];
  try { rows = await Backend.agencyDirectory(ADIR.role, ADIR.city || null); }
  catch (e) {
    console.warn('מדריך', e);
    if (seq === ADIR.seq) { box.innerHTML = '<p class="tv-err">לא הצלחנו לטעון את הרשימה. נסו שוב.</p>'; box.removeAttribute('aria-busy'); }
    return;
  }
  if (seq !== ADIR.seq) return;
  const note = $('#dirNote'); if (note) note.hidden = rows.length < 2;
  box.innerHTML = rows.length ? `<ul class="dir-cards">${rows.map(b => {
    const n = +b.count || 0, act = +b.active || 0, areas = (b.areas || []).slice(0, 3);
    return `<li><a class="dir-card" href="?${bizParam(b.role)}=${encodeURIComponent(b.slug)}" data-agency-link="${escH(b.slug)}">
      ${bizImgHTML(b.image, b.name, 'dir-img')}
      <span class="dir-main"><b class="dir-name"${UC(true)}>${escH(b.name)}</b>
        <span class="dir-rate">${n ? `${starsHTML(+b.avg)}<b class="num">${(+b.avg).toFixed(1)}</b><small>${n === 1 ? 'המלצה אחת' : `${nf.format(n)} המלצות`}</small>` : '<small>עדיין אין המלצות</small>'}</span>
        <small class="dir-meta"><span><b class="num">${nf.format(act)}</b> ${act === 1 ? 'מודעה פעילה' : 'מודעות פעילות'}</span>${areas.length ? `<span class="dir-areas">${areas.map(c => `<span>${escH(c)}</span>`).join('')}</span>` : ''}</small></span>
      <i class="ti ti-chevron-left dir-go" aria-hidden="true"></i></a></li>`;
  }).join('')}</ul>`
    : `<div class="dir-empty"><i class="ti ti-building-store" aria-hidden="true"></i><p>${ADIR.city ? 'עדיין אין כאן עסקים מהעיר הזו.' : 'עדיין אין כאן עסקים.'}</p>${ADIR.city ? '<button type="button" class="btn btn-line sm" data-dir-all>הצגת כל הארץ</button>' : ''}</div>`;
  box.removeAttribute('aria-busy');
}
const _route13 = route;
route = function (id, smooth) { const was = curView; _route13(id, smooth); if (curView === 'agents' && was !== 'agents') dirRender(); };
document.addEventListener('click', e => {
  const tb = e.target.closest('[data-dir-role]'); if (tb) { if (ADIR.role !== tb.dataset.dirRole) { ADIR.role = tb.dataset.dirRole; dirRender(); } return; }
  if (e.target.closest('[data-dir-all]')) { ADIR.city = ''; const i = $('#dirCityIn'); if (i) i.value = ''; dirRender(); return; }
  const lk = e.target.closest('[data-dir-link]'); if (lk) { ADIR.role = lk.dataset.dirLink; if (curView === 'agents') dirRender(); }
});
document.addEventListener('keydown', e => {   // לשוניות: חצים
  const tb = e.target.closest && e.target.closest('[data-dir-role]'); if (!tb || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const all = [...$$('[data-dir-role]')], i = all.indexOf(tb), rtl = document.dir !== 'ltr';
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + ((e.key === 'ArrowLeft') === rtl ? 1 : -1) + all.length) % all.length;
  e.preventDefault(); all[j].focus(); all[j].click();
});
{
  const f = $('#dirCity');
  if (f) {
    const go = async () => { await loadList('cities').catch(() => { }); const i = $('#dirCityIn'), v = i.value.trim(), k = v ? cityKnownName(v) : ''; if (v && !k) { toast('בחרו יישוב מהרשימה'); return; } ADIR.city = k || ''; if (k) i.value = k; dirRender(); };   // מחכים לרשימה המלאה (אחרת רק הערים של ההדגמה)
    f.addEventListener('submit', e => { e.preventDefault(); go(); });
    $('#dirCityIn').addEventListener('change', () => { const v = $('#dirCityIn').value.trim(); if (!v || cityKnownName(v)) go(); });
  }
}
setTimeout(() => { if (curView === 'agents' && !ADIR.seq) dirRender(); }, 0);   // נכנסו ישר ל-#agents
