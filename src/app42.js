/* ===== אזור עסקים (אפיון 2.md, Pro Suite; אריאל 11.12.2026) — למתווך / יזם / סוחר / מנהל =====
   (1) דף עסק ציבורי: ?agency=<כתובת> — שם העסק, תיאור, רישיון (מתווך) וכל המודעות המאושרות. 019_agency_store.sql (agency_page).
   (2) ערכת שיתוף לכל מודעה מאושרת: תמונת פוסט (1080×1080) וסטורי (1080×1920) שנוצרות בדפדפן + טקסט מוכן; הקישור עם utm.
   (3) לידים: כל מי שפנה בצ׳אט או הגיש הצעה על המודעות שלך — רשימה ולוח, ייצוא CSV, ולפניהם "נתונים" (app53, חבילה 14).
       השלב נשמר בשרת (032_business_dashboard.sql); ההערות ותאריכי המעקב נשמרים **במכשיר הזה** (localStorage).
   חבילה 14: דף נחיתה לכל מודעה (src/p.html → p/?123), שיתוף לפייסבוק ולוואטסאפ וכרטיס "נכס חדש באזור" לסטורי.
   עוד לא: פיקסלים (פייסבוק/טיקטוק) — רק באישור אריאל ועדכון מדיניות הפרטיות. */
const BIZ_ROLES = ['broker', 'developer', 'dealer', 'admin'];
const CRM_STAGES = [['new', 'חדש'], ['work', 'בטיפול'], ['visit', 'תיאום צפייה'], ['deal', 'משא ומתן'], ['done', 'טופל']];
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
/* חבילה 14: דף נחיתה קצר לכל מודעה — p/?123 (נכס), p/?c123 (רכב). בהדגמה מקומית עם &demo, כדי שהדף יקרא את אותם נתונים */
const landingUrl = (kind, id) => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}p/?${kind === 'car' ? 'c' : ''}${id}${Backend.mode === 'demo' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '&demo' : ''}`;
const shareUtm = (url, source) => `${url}&utm_source=${source}&utm_medium=post&utm_campaign=listing`;
const isRentAd = x => x.mode === 'rent' || (x.mode === 'commercial' && x.sub === 'rent');
const handTxt42 = x => x.hand === 0 ? 'חדש' : `יד ${x.hand || '-'}`;
const floorTxt42 = f => +f === 0 ? 'קומת קרקע' : `קומה ${f}`;
const adFacts = (x, kind) => kind === 'car' ? `${handTxt42(x)} · ${nf.format(x.km || 0)} ק״מ · ${x.city}`
  : [x.rooms && `${x.rooms} חדרים`, x.sqm && `${x.sqm} מ״ר`, x.floor != null && floorTxt42(x.floor)].filter(Boolean).join(' · ');
function shareText(x, kind) {
  const url = shareUtm(landingUrl(kind, x.id), 'social');
  const t = kind === 'car' ? `🚗 ${x.make} ${x.model} ${x.year} · ${handTxt42(x)} · ${nf.format(x.km || 0)} ק״מ\n💰 ${fmtPrice(x.price)}\n📍 ${x.city}`
    : `🏠 ${isRentAd(x) ? 'להשכרה' : 'למכירה'}: ${x.street}, ${x.city}${x.rooms ? `\n🛏 ${x.rooms} חדרים` : ''}${x.sqm ? ` · ${x.sqm} מ״ר` : ''}${x.floor != null ? ` · ${floorTxt42(x.floor)}` : ''}\n💰 ${fmtPrice(x.price)}${isRentAd(x) ? ' לחודש' : ''}`;
  return { url, text: `${t.split('\n').map(s => I18N.tr(s)).join('\n')}\n\n${I18N.tr('כל הפרטים והתמונות:')}\n${url}` };   // בשפת האתר (רחוב שמשתמש כתב נשאר כמו שהוא)
}

/* ----- תמונות לשיתוף (canvas) ----- */
const kitFont = (size, weight) => `${weight} ${size}px Heebo, Arial, sans-serif`;
/* טקסט ארוך: שבירה לשורות והקטנה עד min; אם עדיין לא נכנס — חיתוך עם "…". אף פעם לא יוצא מהתמונה */
function kitFit(g, text, maxW, size, min, weight, maxLines = 1) {
  const words = String(text || '').split(/\s+/).filter(Boolean), wide = s => g.measureText(s).width > maxW;
  for (let s = size; ; s = Math.max(min, s - 4)) {
    g.font = kitFont(s, weight);
    const lines = []; let cur = '';
    for (let w of words) {
      if (cur && !wide(`${cur} ${w}`)) { cur += ' ' + w; continue; }
      if (cur) lines.push(cur);
      while (s === min && w.length > 1 && wide(w)) { let n = w.length - 1; while (n > 1 && wide(w.slice(0, n))) n--; lines.push(w.slice(0, n)); w = w.slice(n); }   // מילה ארוכה בלי רווחים
      cur = w;
    }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines && !lines.some(wide)) return { size: s, lines };
    if (s <= min) {
      const out = lines.slice(0, maxLines); let last = out[maxLines - 1];
      while (last && wide(last + '…')) last = last.slice(0, -1);
      out[maxLines - 1] = last.trim() + '…'; return { size: s, lines: out };
    }
  }
}
/* מצייר טקסט שנכנס ברוחב; מחזיר את קו הבסיס של השורה האחרונה */
function kitText(g, text, x, y, o) {
  const f = kitFit(g, text, o.w, o.size, o.min || Math.round(o.size * .6), o.weight || 700, o.lines || 1), lh = Math.round(f.size * 1.22);
  g.font = kitFont(f.size, o.weight || 700); f.lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  return y + (f.lines.length - 1) * lh;
}
function kitRound(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function kitCover(g, im, x, y, w, h, r = 0) {   // ממלא את המסגרת בלי לעוות (חיתוך מהמרכז)
  const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
  g.save(); kitRound(g, x, y, w, h, r); g.clip(); g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore();
}
async function kitLoad(src) {
  if (!src) return null;
  try { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = await demoPhotoUrl(src); await im.decode(); return im; } catch (e) { return null; }   // בלי תמונה
}
function kitLogo(g, x, y, k, colors) {   // שלושת העמודים של הלוגו
  [[3, 23, 15], [15, 14, 24], [27, 5, 33]].forEach(([bx, by, bh], i) => { g.fillStyle = colors[i]; kitRound(g, x + bx * k, y + by * k, 9 * k, bh * k, 3 * k); g.fill(); });
}
const kitCarHead = x => x.hand != null && +x.hand === 0 ? 'רכב חדש למכירה' : 'חדש באתר: רכב למכירה';   // "רכב חדש" רק כשהרכב באמת חדש (יד 0)
const kitArea = x => x.hood && x.hood !== x.city ? x.hood : x.city;
/* type: 'post' (1080×1080) | 'story' (1080×1920) | 'card' ("נכס חדש באזור", 1080×1920) */
async function shareImage(x, kind, type) {
  const story = type !== 'post', W = 1080, H = story ? 1920 : 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement), col = v => css.getPropertyValue(v).trim() || '#333';
  const pub = (kind === 'car' ? (typeof CAR_LISTINGS !== 'undefined' ? CAR_LISTINGS : []).find(c => c.id === 'uc' + x.id) : LISTINGS.find(l => l.id === 'u' + x.id)) || {};
  if (document.fonts && document.fonts.load) await Promise.all([400, 600, 800].map(w => document.fonts.load(kitFont(48, w), '\u05d0 a'))).catch(() => {});
  const im = await kitLoad((pub.photos || [])[0] || (x.photos || [])[0] || pub.img);
  const price = I18N.tr(fmtPrice(x.price) + (isRentAd(x) ? ' לחודש' : '')), name = I18N.tr(kind === 'car' ? `${x.make} ${x.model} ${x.year}` : `${x.street}, ${x.city}`), facts = I18N.tr(adFacts(x, kind));
  g.direction = LANG === 'en' ? 'ltr' : 'rtl';
  if (type === 'card') await kitCard(g, x, kind, col, im, { price, name, facts });
  else {
    g.fillStyle = col('--brand'); g.fillRect(0, 0, W, H);
    const ph = story ? 1150 : 660, rtl = LANG !== 'en', tx = rtl ? W - 60 : 60, w = W - 120;
    if (im) kitCover(g, im, 0, 0, W, ph); else kitLogo(g, W / 2 - 22 * 7, ph / 2 - 20 * 7, 7, [col('--sun'), col('--brand-3'), col('--white')]);
    g.fillStyle = col('--white'); g.textAlign = rtl ? 'right' : 'left';
    let y = kitText(g, price, tx, ph + (story ? 140 : 110), { w, size: story ? 110 : 90, weight: 800 });
    y = kitText(g, name, tx, y + (story ? 110 : 85), { w, size: story ? 60 : 50, weight: 600, lines: 2 });
    kitText(g, facts, tx, y + (story ? 90 : 70), { w, size: story ? 48 : 40, weight: 400 });
    g.textAlign = rtl ? 'left' : 'right'; g.font = kitFont(story ? 52 : 42, 800); g.fillText('NexIL', rtl ? 60 : W - 60, H - (story ? 60 : 44));
  }
  return cv;
}
/* כרטיס "נכס חדש באזור" לסטורי: הכול בין 120 ל-1800, ממורכז; בלי מספר טלפון */
async function kitCard(g, x, kind, col, im, t) {
  const W = 1080, H = 1920, u = Backend.user() || {}, biz = BIZ_ROLES.includes(u.role) ? u.company || u.full_name || '' : '';
  g.fillStyle = col('--paper'); g.fillRect(0, 0, W, H);
  g.fillStyle = col('--brand'); g.fillRect(0, 0, W, 660);
  kitLogo(g, W / 2 - 22 * 2, 100, 2, [col('--sun'), col('--brand-3'), col('--white')]);
  g.textAlign = 'center'; g.fillStyle = col('--white');
  const head = I18N.tr(kind === 'car' ? kitCarHead(x) : `נכס חדש ב${kitArea(x)}`), f = kitFit(g, head, W - 140, 104, 60, 800, 2), lh = Math.round(f.size * 1.2);
  g.font = kitFont(f.size, 800); f.lines.forEach((l, i) => g.fillText(l, W / 2, 340 + i * lh - (f.lines.length - 1) * lh / 2 + f.size * .35));
  if (im) kitCover(g, im, 60, 540, W - 120, 720, 44);
  else { g.fillStyle = col('--mint-2'); kitRound(g, 60, 540, W - 120, 720, 44); g.fill(); kitLogo(g, W / 2 - 22 * 8, 900 - 20 * 8, 8, [col('--sun'), col('--brand-2'), col('--brand')]); }
  g.fillStyle = col('--brand-d'); kitText(g, t.price, W / 2, 1385, { w: W - 120, size: 112, weight: 800 });
  g.fillStyle = col('--ink'); const y = kitText(g, t.name, W / 2, 1470, { w: W - 140, size: 52, weight: 600, lines: 2 });
  g.fillStyle = col('--muted'); kitText(g, t.facts, W / 2, y + 66, { w: W - 140, size: 42, weight: 400 });
  if (biz) {
    const logo = await kitLoad(typeof bizImgUrl === 'function' ? bizImgUrl(u.store_image) : ''), d = logo ? 108 : 0, gap = logo ? 24 : 0;
    const b = kitFit(g, biz, W - 160 - d - gap, 48, 32, 700); g.font = kitFont(b.size, 700);
    const tw = g.measureText(b.lines[0]).width, left = (W - (d + gap + tw)) / 2, rtl = LANG !== 'en', cy = 1700;
    if (logo) kitCover(g, logo, rtl ? left + tw + gap : left, cy - d / 2, d, d, d / 2);
    g.fillStyle = col('--ink'); g.textAlign = 'center'; g.fillText(b.lines[0], rtl ? left + tw / 2 : left + d + gap + tw / 2, cy + b.size * .35);
  }
  g.fillStyle = col('--sand'); g.fillRect(0, 1790, W, H - 1790);
  g.direction = 'ltr'; g.textAlign = 'center'; g.fillStyle = col('--brand-d');   // הכתובת הקצרה, בלי utm
  kitText(g, landingUrl(kind, x.id).replace(/^https?:\/\//, '').replace(/&demo$/, ''), W / 2, 1868, { w: W - 80, size: 40, min: 22, weight: 600 });
}

/* שמירה או שיתוף של קובץ: בטלפון — חלון השיתוף של המכשיר (שמירה לתמונות, סטורי…); אחרת הורדה רגילה */
async function saveOrShareFile(blob, name) {
  if (navigator.share && navigator.canShare && typeof File === 'function' && matchMedia('(pointer:coarse)').matches) {
    const files = [new File([blob], name, { type: blob.type })];
    if (navigator.canShare({ files })) {
      try { await navigator.share({ files }); return; } catch (e) { if (e && e.name === 'AbortError') return; }   // ביטול — בשקט; תקלה אחרת — הורדה
    }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function shareKit(kind, id) {
  const list = kind === 'car' ? await Backend.myCars() : await Backend.myListings(), x = list.find(i => String(i.id) === String(id)); if (!x) return;
  const st = shareText(x, kind), land = landingUrl(kind, x.id);
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUtm(land, 'facebook'))}`;
  const wa = text => `https://wa.me/?text=${encodeURIComponent(text.replace('utm_source=social', 'utm_source=whatsapp'))}`;
  const kinds = [['post', 'פוסט'], ['story', 'סטורי'], ['card', kind === 'car' ? kitCarHead(x) : 'נכס חדש באזור']];
  openDlg('html', { kind: 'sharekit', html: `<h3 id="dlgTitle"><i class="ti ti-photo-share"></i> ערכת שיתוף</h3>
    <div class="sk-link"><label class="sk-lab"><span>הקישור לדף המודעה</span><input type="text" readonly dir="ltr" value="${escH(land)}"></label>
      <button type="button" class="btn btn-line sm" data-sk="link"><i class="ti ti-copy"></i>העתקה</button><a class="btn btn-line sm" href="${escH(land)}" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>פתיחה</a></div>
    <div class="offer-acts sk-nets"><a class="btn btn-primary sm" href="${escH(fb)}" target="_blank" rel="noopener"><i class="ti ti-brand-facebook"></i>שיתוף לפייסבוק</a><a class="btn btn-primary sm" data-sk-wa href="${escH(wa(st.text))}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>שיתוף לוואטסאפ</a></div>
    <div class="sk-kinds" role="group" aria-label="סוג התמונה">${kinds.map(([k, t], i) => `<button type="button" data-sk-img="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
    <div class="sk-prev" aria-busy="true"><canvas class="sk-cv" role="img" aria-label="תצוגה מקדימה של התמונה"></canvas></div>
    <div class="offer-acts sk-save"><button type="button" class="btn btn-line sm" data-sk="save" disabled><i class="ti ti-download"></i>שמירת התמונה</button></div>
    <label class="sk-lab"><span>טקסט לפוסט</span><textarea class="sk-text" rows="7">${escH(st.text)}</textarea></label>
    <div class="offer-acts"><button type="button" class="btn btn-line sm" data-sk="copy">העתקת הטקסט</button></div>
    <p class="sm tc-note">הקישור כולל סימון utm, כך שכלי סטטיסטיקה (אם תחברו) יראו שהגולשים הגיעו מהרשתות.</p>` });
  const pc = $('.sk-cv'), box = pc.parentElement, save = $('[data-sk="save"]'), area = $('.sk-text'), waBtn = $('[data-sk-wa]');
  let type = 'post', full = null, seq = 0;
  const draw = async () => {
    const n = ++seq; full = null; save.disabled = true; box.setAttribute('aria-busy', 'true');
    let cv; try { cv = await shareImage(x, kind, type); } catch (e) {
      console.warn(e);
      if (n === seq) toast('לא הצלחנו ליצור את התמונה. נסו שוב.');
      return;
    }
    if (n !== seq) return;   // בינתיים נבחר סוג אחר
    full = cv; pc.width = cv.width / 2; pc.height = cv.height / 2; pc.getContext('2d').drawImage(cv, 0, 0, pc.width, pc.height);
    save.disabled = false; box.removeAttribute('aria-busy');
  };
  const copy = async (text, ok, field) => { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { field.select(); } };
  area.addEventListener('input', () => { waBtn.href = wa(area.value); });
  $('[data-sk="link"]').addEventListener('click', () => copy(land, 'הקישור הועתק', $('.sk-link input')));
  $('[data-sk="copy"]').addEventListener('click', () => copy(area.value, 'הטקסט הועתק', area));
  $$('[data-sk-img]').forEach(b => b.addEventListener('click', () => { type = b.dataset.skImg; $$('[data-sk-img]').forEach(o => o.setAttribute('aria-pressed', String(o === b))); draw(); }));
  save.addEventListener('click', () => {
    const fail = () => toast('התמונה של המודעה לא מאפשרת הורדה. נסו שוב בלי תמונה.'); if (!full) return;
    try { full.toBlob(b => { if (b) saveOrShareFile(b, `nexil-${kind}-${x.id}-${type}.jpg`); else fail(); }, 'image/jpeg', 0.9); } catch (e) { fail(); }
  });
  draw();
}

// ---- (3) לוח לידים ----
const crmKey = () => 'nadlanplus_crm_' + ((Backend.user() || {}).id || '');
const crmLoad = () => { try { return JSON.parse(localStorage.getItem(crmKey())) || {}; } catch (e) { return {}; } };
const crmSave = m => localStorage.setItem(crmKey(), JSON.stringify(m));
async function crmLeads() {   // זורק שגיאה כשהטעינה נכשלה — הרענון (app53) משאיר את מה שכבר מוצג
  const [cs, os] = await Promise.all([Backend.conversations ? Backend.conversations() : [], Backend.offers ? Backend.offers() : []]);
  return [...cs.filter(c => c.mine === 'seller').map(c => ({ key: 'c' + c.id, name: c.other_name, title: c.title, src: 'צ׳אט', at: c.created_at || c.last_at, chat: c.id })),
    ...os.filter(o => o.mine === 'seller').map(o => ({ key: 'o' + o.id, name: o.other_name, title: o.title, src: `הצעה ${fmtPrice(o.amount)}`, at: o.created_at || o.updated_at }))]
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));   // מתי פנו לראשונה, החדשות קודם
}
async function renderBizArea(root) {
  const u = Backend.user(); if (!u || !BIZ_ROLES.includes(u.role)) return;
  const seq = bzStart(u);
  const [homes, cars] = await Promise.all([Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : [], bzFetch()]);
  if (seq !== BZ.seq) return;   // רינדור חדש התחיל — הישן עוצר
  BZ.ads = [...homes.map(l => ({ kind: 'home', id: l.id, status: l.status, title: `${l.street}, ${l.city}` })), ...cars.map(c => ({ kind: 'car', id: c.id, status: c.status, title: `${c.make} ${c.model} ${c.year}` }))];
  const appr = BZ.ads.filter(a => a.status === 'approved');
  const link = u.store_slug ? bizLink(u.store_slug, u.role) : '';   // חבילה 13: ?agent= / ?dealer= / ?agency=
  const sec = document.createElement('section'); sec.className = 'panel biz-area'; sec.id = 'bizArea';
  sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-briefcase"></i> אזור עסקים</h2>
    ${bzStatsBlock()}
    <details class="biz-blk" data-blk="store"${bzOpen('store', !u.store_slug)}><summary><b>דף העסק שלך</b>${link ? ` <a href="${escH(link)}" target="_blank" rel="noopener" dir="ltr" class="sm">${escH(link.replace(/^https?:\/\//, ''))}</a>` : ''}</summary>
      <form class="biz-store"><label><span>כתובת הדף (אותיות באנגלית, ספרות ומקף)</span><input name="store_slug" dir="ltr" pattern="[a-z0-9][a-z0-9\\-]{2,39}" maxlength="40" value="${escH(u.store_slug || '')}" placeholder="my-office"></label>
      <label><span>כמה מילים על העסק (עד 500 תווים)</span><textarea name="store_about" maxlength="500" rows="3">${escH(u.store_about || '')}</textarea></label>
      ${bizExtraHTML(u)}
      <div class="offer-acts"><button class="btn btn-primary sm">שמירה</button>${link ? '<button type="button" class="btn btn-line sm" data-biz-copy>העתקת הקישור</button>' : ''}</div><p class="form-err" hidden></p></form></details>
    <details class="biz-blk" data-blk="share"${bzOpen('share', false)}><summary><b>ערכת שיתוף לרשתות</b> <small>${appr.length} מודעות מאושרות</small></summary>
      ${appr.length ? `<ul class="ag-list">${appr.map(a => `<li><button data-sharekit="${a.kind}:${a.id}"><i class="ti ti-photo-share"></i><span>${escH(a.title)}</span></button></li>`).join('')}</ul>` : '<p class="tv-hint">כשתהיה מודעה מאושרת, אפשר ליצור לה כאן תמונה וטקסט לפוסט.</p>'}</details>
    ${bzLeadsBlock()}`;
  $$('#bizArea').forEach(x => x.remove());
  const after = $('#myOffers', root) || $('#myMessages', root) || $('.acc-grid', root); if (after) after.after(sec); else root.append(sec);
  bzMount(sec);
  $('.biz-store', sec).addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, er = $('.form-err', f), slug = f.store_slug.value.trim().toLowerCase();
    try { await Backend.saveProfile({ store_slug: slug || null, store_about: f.store_about.value.trim() || null, ...bizExtraVals(f) }); toast('נשמר'); delete BZ.open.store; renderBizArea(root); }
    catch (ex) { er.textContent = /duplicate|unique|23505/.test(String(ex.message || ex.code)) ? 'הכתובת הזו כבר תפוסה. בחרו אחרת.' : 'השמירה נכשלה. בדקו את הכתובת (אנגלית קטנה, ספרות ומקף, 3–40 תווים).'; er.hidden = false; }
  });
  const cp = $('[data-biz-copy]', sec); if (cp) cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); toast('הקישור הועתק'); } catch (e) { prompt('הקישור:', link); } });
  sec.addEventListener('click', e => { const k = e.target.closest('[data-sharekit]'); if (k) { const [kind, id] = k.dataset.sharekit.split(':'); shareKit(kind, id); } });
}
