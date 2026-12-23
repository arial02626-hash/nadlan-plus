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
      active: x.homes.length + x.cars.length, count: x.n, avg: x.av == null ? null : Math.round(x.av * 10) / 10, score: x.score, since: x.u.created_at || null }));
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
  if (a.followers != null) facts.insertAdjacentHTML('beforeend', `<li class="fol-li"${+a.followers ? '' : ' hidden'}><i class="ti ti-users" aria-hidden="true"></i><span data-fol-n="${escH(a.slug || AG.slug)}">${folTxt(a.followers)}</span></li>`);
  const areas = (a.areas || []).filter(Boolean), q = encodeURIComponent(a.address || '');
  facts.insertAdjacentHTML('afterend', `<div class="ag-more">
    ${areas.length ? `<p class="ag-areas"><span class="ag-lbl"><i class="ti ti-map-pin" aria-hidden="true"></i>אזורי פעילות</span><span class="chips">${areas.map(c => `<span class="chip-s">${escH(c)}</span>`).join('')}</span></p>` : ''}
    ${a.role === 'dealer' && a.address ? `<p class="ag-addr"><i class="ti ti-building" aria-hidden="true"></i><span${UC(true)}>${escH(a.address)}</span><span class="ag-nav"><a href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener">Waze</a><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google Maps</a></span></p>` : ''}
    ${a.role === 'dealer' && a.hours ? `<p class="ag-hours"><i class="ti ti-clock" aria-hidden="true"></i><span${UC(true)}>${escH(a.hours)}</span></p>` : ''}
    <div class="contact-acts ag-acts">${folBtnHTML({ slug: a.slug || AG.slug, name: a.name, followers: a.followers, mine: a.following })}${a.phone ? `<button type="button" class="btn btn-line" data-ag-phone="${escH(a.slug || AG.slug)}"><i class="ti ti-phone"></i>הצגת מספר טלפון</button>` : ''}<button type="button" class="btn btn-ghost" data-ag-share><i class="ti ti-share"></i>שיתוף הדף</button></div></div>`);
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
      <div><b>${logo ? 'לוגו' : 'תמונת פרופיל או לוגו'}</b><small class="tc-note">${u.role === 'developer' ? 'JPG, PNG או WebP. התמונה מוקטנת ומופיעה בדף העסק ובכרטיסי הפרויקטים שלך.' : 'JPG, PNG או WebP. התמונה מוקטנת ומופיעה בדף העסק ובמדריך המשרדים.'}</small>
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

/* ---------- מדריך: #agents ----------
   חבילה 13: סוג העסק ועיר. חבילה 17: שלוש לשוניות — "לידי" (המיקום נשאר במכשיר; נשלחים רק שמות הערים הקרובות),
   "מומלצים באזור" (צ׳יפים של ערים) ו"חיפוש חופשי" (שם) — כרטיס עם תג "הכי מדורג", עוקבים ומעקב, וסינון "במעקב שלי".
   "הכי מדורג" = הציון המשוקלל הגבוה ברשימה שמוצגת, רק עם 3 המלצות מאושרות ומעלה. עוקבים: מספר אמיתי בלבד (033). */
const DIR_GEO = {   // מרכז העיר בקירוב של קילומטר — רק לבחירת הערים הקרובות
  'תל אביב-יפו': [32.08, 34.78], 'ירושלים': [31.77, 35.21], 'חיפה': [32.79, 34.99], 'ראשון לציון': [31.97, 34.79], 'פתח תקווה': [32.09, 34.88], 'אשדוד': [31.80, 34.65], 'נתניה': [32.33, 34.86], 'באר שבע': [31.25, 34.79],
  'בני ברק': [32.08, 34.83], 'חולון': [32.01, 34.78], 'רמת גן': [32.07, 34.82], 'אשקלון': [31.67, 34.57], 'רחובות': [31.89, 34.81], 'בת ים': [32.02, 34.75], 'בית שמש': [31.75, 34.99], 'כפר סבא': [32.18, 34.91], 'הרצליה': [32.16, 34.84],
  'חדרה': [32.43, 34.92], 'מודיעין-מכבים-רעות': [31.90, 35.01], 'נצרת': [32.70, 35.30], 'לוד': [31.95, 34.89], 'רמלה': [31.93, 34.87], 'רעננה': [32.18, 34.87], 'הוד השרון': [32.15, 34.89], 'גבעתיים': [32.07, 34.81], 'נהריה': [33.01, 35.10],
  'קרית אתא': [32.81, 35.11], 'קרית גת': [31.61, 34.76], 'אילת': [29.56, 34.95], 'עכו': [32.93, 35.08], 'כרמיאל': [32.92, 35.30], 'טבריה': [32.79, 35.53], 'עפולה': [32.61, 35.29], 'יבנה': [31.88, 34.74], 'נס ציונה': [31.93, 34.80],
  'ראש העין': [32.10, 34.96], 'קרית מוצקין': [32.84, 35.08], 'קרית ביאליק': [32.83, 35.09], 'קרית ים': [32.85, 35.07], 'קרית אונו': [32.06, 34.86], 'רמת השרון': [32.15, 34.84], 'אור יהודה': [32.03, 34.85], 'צפת': [32.96, 35.50],
  'דימונה': [31.07, 35.03], 'אריאל': [32.11, 35.17], 'מעלה אדומים': [31.78, 35.30], 'קרית שמונה': [33.21, 35.57], 'נתיבות': [31.42, 34.59], 'שדרות': [31.52, 34.60], 'אופקים': [31.31, 34.62], 'ערד': [31.26, 35.21], 'אום אל-פחם': [32.52, 35.15],
  'טייבה': [32.27, 35.01], 'רהט': [31.39, 34.75], 'שפרעם': [32.81, 35.17], 'סח׳נין': [32.86, 35.30], 'יקנעם עילית': [32.66, 35.10], 'זכרון יעקב': [32.57, 34.95], 'גדרה': [31.81, 34.78], 'קרית מלאכי': [31.73, 34.75], 'נוף הגליל': [32.71, 35.32], 'מגדל העמק': [32.68, 35.24], 'כפר יונה': [32.32, 34.93]
};
const DIR_CHIPS = ['תל אביב-יפו', 'ירושלים', 'חיפה', 'ראשון לציון', 'פתח תקווה', 'אשדוד', 'נתניה', 'באר שבע', 'חולון', 'רמת גן', 'הרצליה', 'רחובות', 'בת ים', 'אשקלון'];
const ADIR = { role: 'broker', tab: 'area', city: '', q: '', near: null, mine: false, seq: 0 };
const dirScore = b => b.score != null ? +b.score : ((+b.avg || 0) * (+b.count || 0) + 12) / ((+b.count || 0) + 3);   // כמו בשרת: בסיס 4.0 במשקל 3
async function dirRows() {
  if (ADIR.mine) return Backend.agencyDirectory(null, null, { mine: true });   // כל סוגי העסקים יחד
  if (ADIR.tab === 'free') return Backend.agencyDirectory(ADIR.role, null, { q: ADIR.q });
  if (ADIR.tab !== 'near') return Backend.agencyDirectory(ADIR.role, ADIR.city || null);
  if (!ADIR.near) return null;   // עוד לא ביקשו מיקום
  const lists = await Promise.all(ADIR.near.map(n => Backend.agencyDirectory(ADIR.role, n.c))), seen = new Map();
  lists.forEach((rows, i) => rows.forEach(b => { if (!seen.has(b.slug)) seen.set(b.slug, { ...b, near: ADIR.near[i].c }); }));   // קודם העיר הקרובה ביותר
  return [...seen.values()];
}
function dirCardHTML(b, top) {
  const n = +b.count || 0, act = +b.active || 0, areas = (b.near ? [b.near, ...(b.areas || []).filter(c => c !== b.near)] : b.areas || []).slice(0, 3);
  return `<li class="dir-card">${bizImgHTML(b.image, b.name, 'dir-img')}
    <div class="dir-main">${b.slug === top ? '<span class="dir-best"><i class="ti ti-award" aria-hidden="true"></i>הכי מדורג</span>' : ''}
      <a class="dir-name" href="?${bizParam(b.role)}=${encodeURIComponent(b.slug)}" data-agency-link="${escH(b.slug)}"${UC(true)}>${escH(b.name)}</a>
      <span class="dir-rate">${n ? `${starsHTML(+b.avg)}<b class="num">${(+b.avg).toFixed(1)}</b><small>${n === 1 ? 'המלצה אחת' : `${nf.format(n)} המלצות`}</small>` : '<small>עדיין אין המלצות</small>'}</span>
      <small class="dir-meta"><span><b class="num">${nf.format(act)}</b> ${act === 1 ? 'מודעה פעילה' : 'מודעות פעילות'}</span>${b.followers == null ? '' : `<span data-fol-n="${escH(b.slug)}"${+b.followers ? '' : ' hidden'}>${folTxt(b.followers)}</span>`}</small>
      ${areas.length ? `<small class="dir-areas"><i class="ti ti-map-pin" aria-hidden="true"></i>${areas.map(c => `<span>${escH(c)}</span>`).join('')}</small>` : ''}</div>
    ${folBtnHTML(b)}</li>`;
}
function dirEmptyHTML() {
  const box = (ic, t, btn = '') => `<div class="dir-empty"><i class="ti ${ic}" aria-hidden="true"></i><p>${t}</p>${btn}</div>`, all = '<button type="button" class="btn btn-line sm" data-dir-all>הצגת כל הארץ</button>';
  if (ADIR.mine) return box('ti-user-plus', 'עוד לא עקבתם אחרי עסקים. לחיצה על "לעקוב" בכרטיס או בדף העסק שומרת אותו כאן.');
  if (ADIR.tab === 'free' && ADIR.q) return box('ti-search', 'לא מצאנו עסק בשם הזה.', all);
  if (ADIR.tab === 'near') return box('ti-map-pin', 'עדיין אין כאן עסקים מהאזור שלכם.', all);
  return box('ti-building-store', ADIR.city ? 'עדיין אין כאן עסקים מהעיר הזו.' : 'עדיין אין כאן עסקים.', ADIR.city ? all : '');
}
function dirChrome() {   // לשוניות, צ׳יפים וכותרת לפי המצב
  $$('[data-dir-role]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dirRole === ADIR.role)));
  const rl = $('.dir-roles'); if (rl) rl.hidden = ADIR.mine;
  $$('[data-dir-tab]').forEach(b => { const on = b.dataset.dirTab === ADIR.tab; b.setAttribute('aria-selected', String(on && !ADIR.mine)); b.tabIndex = on ? 0 : -1; if (on) $('#dirPanel').setAttribute('aria-labelledby', ADIR.mine ? 'dirHead' : b.id); });   // ב"במעקב שלי" אף לשונית לא מסומנת
  $$('[data-dir-pane]').forEach(p => { p.hidden = p.dataset.dirPane !== ADIR.tab || ADIR.mine; });
  const cb = $('#dirCities'), chips = ADIR.city && !DIR_CHIPS.includes(ADIR.city) ? [ADIR.city, ...DIR_CHIPS] : DIR_CHIPS;
  if (cb) {
    const h = [['', 'כל הארץ'], ...chips.map(c => [c, c])].map(([v, t]) => `<button type="button" class="chip" data-dir-city="${escH(v)}" aria-pressed="${ADIR.city === v}">${escH(t)}</button>`).join('');
    if (cb._h !== h) { const f = cb.contains(document.activeElement) ? document.activeElement.dataset.dirCity : null, x = cb.scrollLeft; cb._h = h; cb.innerHTML = h; cb.scrollLeft = x; if (f != null) { const b = $$('[data-dir-city]', cb).find(k => k.dataset.dirCity === f); if (b) b.focus({ preventScroll: true }); } }
  }
  const hd = $('#dirHead'); if (hd) hd.innerHTML = ADIR.mine ? '<span>עסקים במעקב שלי</span>'
    : ADIR.tab === 'near' ? (ADIR.near ? `<span>עסקים לידי</span><small>לפי הערים הקרובות: ${ADIR.near.map(n => `<span>${escH(n.c)}</span>`).join(', ')}</small>` : '')
    : ADIR.tab === 'free' ? `<span>${ADIR.q ? 'תוצאות החיפוש' : 'כל העסקים'}</span>` : ADIR.city ? `<span>מומלצים באזור:</span> <b>${escH(ADIR.city)}</b>` : '<span>כל הארץ</span>';
  const mb = $('#dirMine'); if (mb) { mb.setAttribute('aria-pressed', String(ADIR.mine)); mb.hidden = !(ADIR.mine || (FOL.on && Backend.user())); }
}
async function dirRender() {
  const box = $('#dirList'); if (!box) return;
  const seq = ++ADIR.seq; box.setAttribute('aria-busy', 'true'); dirChrome(); await agReady; if (seq !== ADIR.seq) return;
  const note = $('#dirNote'); let rows = null;
  try { rows = await dirRows(); }
  catch (e) {
    console.warn('מדריך', e);
    if (seq === ADIR.seq) { box.innerHTML = '<p class="tv-err">לא הצלחנו לטעון את הרשימה. נסו שוב.</p>'; box.removeAttribute('aria-busy'); if (note) note.hidden = true; }
    return;
  }
  if (seq !== ADIR.seq) return;
  if (rows && rows.length) FOL.on = rows[0].followers != null;   // השרת מכיר מעקב (033)
  dirChrome();
  if (note) { note.hidden = !rows || rows.length < 2 || ADIR.mine; note.textContent = ADIR.tab === 'near' ? 'הסדר: קודם העיר הקרובה, ובכל עיר לפי דירוג ומספר המודעות הפעילות.' : 'הסדר: דירוג (עם משקל למספר ההמלצות), ואחר כך מספר המודעות הפעילות.'; }
  const best = rows && rows.length > 1 ? rows.slice().sort((a, b) => dirScore(b) - dirScore(a))[0] : null;
  box.innerHTML = !rows ? '' : rows.length ? `<ul class="dir-cards" role="list">${rows.map(b => dirCardHTML(b, best && +best.count >= 3 ? best.slug : null)).join('')}</ul>` : dirEmptyHTML();
  box.removeAttribute('aria-busy');
}
function dirKm(a, b) {   // מרחק בקו אוויר
  const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
function dirLocate() {
  const b = $('#dirGeo'), t = $('span', b);
  if (!navigator.geolocation) { toast('הדפדפן הזה לא תומך במיקום. אפשר לבחור עיר ב"מומלצים באזור".'); return; }
  b.disabled = true; t.textContent = 'מאתרים…';
  const end = () => { b.disabled = false; t.textContent = 'מצאו עסקים לידי'; };
  navigator.geolocation.getCurrentPosition(async pos => {
    await loadList('cities').catch(() => { });
    const me = [pos.coords.latitude, pos.coords.longitude], all = Object.entries(DIR_GEO).map(([c, p]) => ({ c: cityKnownName(c) || c, km: dirKm(me, p) })).sort((x, y) => x.km - y.km);
    end();
    if (all[0].km > 60) { toast('לא מצאנו ערים קרובות למיקום הזה. אפשר לבחור עיר ב"מומלצים באזור".'); return; }
    const near = all.filter(x => x.km <= 20).slice(0, 4); ADIR.near = near.length ? near : all.slice(0, 1); dirRender();
  }, err => { end(); toast(err.code === 1 ? 'אין הרשאה למיקום. אפשר לבחור עיר ב"מומלצים באזור".' : 'לא הצלחנו לאתר את המיקום. נסו שוב או בחרו עיר.'); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
}
const _route13 = route;
route = function (id, smooth) { const was = curView; _route13(id, smooth); if (curView === 'agents' && was !== 'agents') dirRender(); };
document.addEventListener('click', e => {
  const t = e.target, rb = t.closest('[data-dir-role]'); if (rb) { if (ADIR.role !== rb.dataset.dirRole) { ADIR.role = rb.dataset.dirRole; dirRender(); } return; }
  const tb = t.closest('[data-dir-tab]'); if (tb) { if (ADIR.tab !== tb.dataset.dirTab || ADIR.mine) { ADIR.tab = tb.dataset.dirTab; ADIR.mine = false; dirRender(); } return; }
  const cb = t.closest('[data-dir-city]'); if (cb) { ADIR.city = cb.dataset.dirCity; const i = $('#dirCityIn'); if (i) i.value = ''; dirRender(); return; }
  if (t.closest('#dirGeo')) { dirLocate(); return; }
  if (t.closest('#dirMine')) { ADIR.mine = !ADIR.mine; dirRender(); return; }
  if (t.closest('[data-dir-all]')) { Object.assign(ADIR, { tab: 'area', city: '', q: '', mine: false }); ['#dirCityIn', '#dirQ'].forEach(k => { const i = $(k); if (i) i.value = ''; }); dirRender(); return; }
  const lk = t.closest('[data-dir-link]'); if (lk) { ADIR.role = lk.dataset.dirLink; if (curView === 'agents') dirRender(); }
});
document.addEventListener('keydown', e => {   // לשוניות: חצים
  const tb = e.target.closest && e.target.closest('[data-dir-tab]'); if (!tb || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const all = [...$$('[data-dir-tab]')], i = all.indexOf(tb), rtl = document.dir !== 'ltr';
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + ((e.key === 'ArrowLeft') === rtl ? 1 : -1) + all.length) % all.length;
  e.preventDefault(); all[j].focus(); all[j].click();
});
{
  const f = $('#dirCity');
  if (f) {
    const go = async () => { await loadList('cities').catch(() => { }); const i = $('#dirCityIn'), v = i.value.trim(), k = v ? cityKnownName(v) : ''; if (!v) return; if (!k) { toast('בחרו יישוב מהרשימה'); return; } ADIR.city = k; i.value = ''; dirRender(); };   // מחכים לרשימה המלאה (אחרת רק הערים של ההדגמה)
    f.addEventListener('submit', e => { e.preventDefault(); go(); });
    $('#dirCityIn').addEventListener('change', () => { if (cityKnownName($('#dirCityIn').value.trim())) go(); });
  }
  const ff = $('#dirFree'), q = $('#dirQ'); let tm = 0;
  if (ff) {
    const run = () => { clearTimeout(tm); const v = q.value.trim(); if (v === ADIR.q) return; ADIR.q = v; dirRender(); };
    q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 300); });
    ff.addEventListener('submit', e => { e.preventDefault(); run(); if (matchMedia('(max-width:720px)').matches) q.blur(); });
  }
}
setTimeout(() => { if (curView === 'agents' && !ADIR.seq) dirRender(); }, 0);   // נכנסו ישר ל-#agents
