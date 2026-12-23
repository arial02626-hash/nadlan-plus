/* =====================================================================
   מודעות רכב של משתמשים: טופס ב"החשבון שלי", אישור בניהול, הצגה במדור רכב וב-Reels
   אותו תהליך כמו נכסים: נכנסים במייל → ממלאים → נשלח לאישור → מנהל מאשר → עולה לאתר.
   מסד הנתונים: supabase/migrations/003_car_listings.sql
   ===================================================================== */
const CAR_MAKES = ['טויוטה', 'יונדאי', 'קיה', 'מאזדה', 'סקודה', 'מיצובישי', 'סוזוקי', 'שברולט', 'פולקסווגן', 'ניסאן', 'רנו', 'פיג׳ו', 'סיטרואן', 'הונדה', 'סובארו', 'פורד', 'BYD', 'טסלה', 'ג׳ילי', 'MG', 'שקודה', 'מרצדס', 'BMW', 'אאודי', 'וולוו', 'לקסוס', 'דאצ׳יה', 'סיאט', 'אופל', 'ג׳יפ'];
const CAR_FUELS = ['בנזין', 'היברידי', 'פלאג-אין', 'חשמלי', 'דיזל', 'גז'];
const CAR_GEARS = ['אוטומט', 'ידני', 'רובוטי'];
const carPrice = c => fmtPrice(c.price);

/* ----- שורה ב"המודעות שלי" ----- */
function carRowHTML(c) {
  const ph = (c.photos || [])[0];
  return `<article class="acc-row" data-cid="${c.id}"><div class="acc-ph">${ph ? `<img data-ph="${escH(ph)}" alt="">` : '<i class="ti ti-car"></i>'}</div>
    <div class="acc-main"><b><i class="ti ti-car" aria-hidden="true"></i> ${escH(c.make)} ${escH(c.model)} ${c.year}</b><span>${carPrice(c)} · ${escH(c.city)}${c.km ? ' · ' + nf.format(c.km) + ' ק״מ' : ''}</span>
      <span class="st st-${c.status}">${STATUS_LABEL[c.status]}</span>${c.status === 'rejected' && c.reject_reason ? `<small class="tv-err">סיבה: ${escH(c.reject_reason)}</small>` : ''}</div>
    <div class="acc-btns">${c.status === 'approved' ? `<button class="tl" data-view-car="uc${c.id}"><i class="ti ti-eye"></i>צפייה</button>` : ''}${c.status !== 'removed' ? `<button class="tl" data-edit-car="${c.id}"><i class="ti ti-pencil"></i>עריכה</button><button class="tl" data-remove-car="${c.id}"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : `<button class="tl" data-edit-car="${c.id}"><i class="ti ti-refresh"></i>פרסום מחדש</button>`}</div></article>`;
}

/* ----- טופס מודעת רכב ----- */
async function openCarEditor(id) {
  const u = Backend.user(); if (!u) { startCarPublish(); return; } if (profileIncomplete(u)) { needProfile(); return; } if (!closePrjForm()) return;
  const c = id ? (await Backend.myCars()).find(x => String(x.id) === String(id)) : null;
  const box = pubOpen(c ? 'עריכת מודעת רכב' : 'פרסום רכב', 'car');
  ACC.kind = 'car'; ACC.editing = id || 'new'; ACC.newPhotos = []; ACC.keptPhotos = c ? [...(c.photos || [])] : []; ACC.video = c && c.video || null; ACC.newVideo = null;
  const v = (k, d = '') => escH(c && c[k] != null ? c[k] : d), sel = (k, x) => c && String(c[k]) === String(x) ? ' selected' : '';
  const yNow = new Date().getFullYear(), years = Array.from({ length: yNow - 1989 }, (_, i) => yNow + 1 - i);
  const FUEL_IC = { 'בנזין': 'ti-gas-station', 'היברידי': 'ti-leaf', 'פלאג-אין': 'ti-plug-connected', 'חשמלי': 'ti-bolt', 'דיזל': 'ti-droplet', 'גז': 'ti-flame' };
  const GEAR_IC = { 'אוטומט': 'ti-automatic-gearbox', 'ידני': 'ti-manual-gearbox', 'רובוטי': 'ti-steering-wheel' };
  const chk = (k, x, d) => (c ? String(c[k]) === String(x) : d) ? ' checked' : '';
  box.innerHTML = `<form id="carForm" class="adv-form adv-req lst-form pub-form" novalidate>
    ${c && c.status === 'approved' ? '<p class="demo-note"><i class="ti ti-info-circle"></i>המודעה באוויר. אחרי שמירה היא תחזור לבדיקה קצרה לפני שהשינויים יופיעו.</p>' : ''}
    <section class="pub-step" data-title="יצרן ודגם">
      <fieldset><legend>איזה רכב?</legend>
      <div class="adv-2"><label><span>יצרן *</span><input name="make" required maxlength="40" list="carMakes" data-ac="maker" value="${v('make')}" autocomplete="off" placeholder="למשל: BYD, טויוטה"></label><label><span>דגם *</span><input name="model" required maxlength="60" value="${v('model')}" placeholder="למשל: קורולה היברידית"></label></div>
      <datalist id="carMakes">${CAR_MAKES.map(m => `<option value="${m}">`).join('')}</datalist>
      <label><span>סוג</span><select name="body">${Object.entries(CAR_BODY).map(([k, t]) => `<option value="${k}"${sel('body', k)}>${t}</option>`).join('')}</select></label>
      <label><span>מספר רישוי (לא חובה)</span><input name="plate" inputmode="numeric" dir="ltr" maxlength="10" value="${v('plate')}" placeholder="12-345-67"></label>
      <p class="pub-help">עם מספר רישוי, קונים יכולים לבדוק את הרכב במאגר של משרד התחבורה בלחיצה. זה מגדיל אמון.</p></fieldset></section>
    <section class="pub-step" data-title="שנה וקילומטראז׳" hidden>
      <fieldset><legend>שנה וקילומטראז׳</legend>
      <div class="adv-2"><label><span>שנה *</span><select name="year" required>${years.map(y => `<option${sel('year', y) || (!c && y === yNow - 3 ? ' selected' : '')}>${y}</option>`).join('')}</select></label>
      <label><span>קילומטראז׳</span><input name="km" type="number" inputmode="numeric" min="0" max="3000000" value="${v('km')}"></label></div></fieldset></section>
    <section class="pub-step" data-title="סוג הנעה" hidden>
      <fieldset><legend>סוג הנעה</legend><div class="pub-tiles">${CAR_FUELS.map((x, i) => `<label class="tile"><input type="radio" name="fuel" value="${x}"${chk('fuel', x, i === 0)}><span><i class="ti ${FUEL_IC[x] || 'ti-engine'}" aria-hidden="true"></i>${x}</span></label>`).join('')}</div></fieldset></section>
    <section class="pub-step" data-title="יד ותיבת הילוכים" hidden>
      <fieldset><legend>יד</legend><div class="pub-chips seg-chips">${[0, 1, 2, 3, 4, 5, 6].map(h => `<label class="chk"><input type="radio" name="hand" value="${h}"${chk('hand', h, h === 1)}><span>${h === 0 ? 'חדש (0 ק״מ)' : handTxt(h)}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>תיבת הילוכים</legend><div class="pub-tiles">${CAR_GEARS.map((x, i) => `<label class="tile"><input type="radio" name="gear" value="${x}"${chk('gear', x, i === 0)}><span><i class="ti ${GEAR_IC[x]}" aria-hidden="true"></i>${x}</span></label>`).join('')}</div></fieldset></section>
    <section class="pub-step" data-title="תמונות וסרטון" hidden>
      <fieldset><legend>תמונות (עד 12)</legend><p class="pub-help">התמונה הראשונה היא הראשית.</p><div class="lst-photos" id="lstPhotos"></div>
      <label class="ed-drop"><input type="file" id="lstFiles" accept="image/jpeg,image/png,image/webp" multiple><i class="ti ti-photo-plus"></i><b>הוספת תמונות</b><span>מקדימה, מאחור, מהצד ומבפנים. מומלץ לטשטש את לוחית הרישוי אם לא רוצים שתופיע.</span></label></fieldset>
      <fieldset><legend>סרטון קצר ל-Reels (לא חובה)</legend><div id="lstVideo"></div>
      <label class="ed-drop"><input type="file" id="lstVid" accept="video/mp4,video/webm,video/quicktime"><i class="ti ti-video-plus"></i><b>הוספת סרטון</b><span>סרטון אנכי מהטלפון, עד 60 שניות ועד 50MB. מופיע ב-Reels רכב באפליקציה.</span></label></fieldset></section>
    <section class="pub-step" data-title="מחיר ופרסום" hidden>
      <fieldset><legend>מחיר ומיקום</legend>
      <div class="adv-2"><label><span>מחיר (₪) *</span><input name="price" type="number" inputmode="numeric" min="500" max="99999999" required value="${v('price')}"></label>
      <label><span>עיר *</span><input name="city" required maxlength="40" data-ac="city" data-strict value="${v('city')}" autocomplete="off"></label></div>
      <datalist id="carCities">${Object.keys(CITY_CENTER).map(x => `<option value="${x}">`).join('')}</datalist>
      <label><span>תיאור</span><textarea name="description" rows="4" maxlength="2000" placeholder="מצב הרכב, טיפולים, תוספות, סיבת מכירה…">${v('description')}</textarea></label><p class="pub-help">טיפ: מודעה עם תיאור מקבלת יותר פניות.</p></fieldset>
      <fieldset><legend>לפני השליחה</legend>
      <label class="chk"><input type="checkbox" name="show_phone"${c && c.show_phone === false ? "" : " checked"}><span>להציג את מספר הטלפון שלי במודעה (מוצג רק למי שלוחץ "הצגת מספר טלפון")</span></label>
      <label class="chk"><input type="checkbox" name="consent" required><span>הרכב שלי או שאני מורשה למכור אותו, הפרטים נכונים, ויש לי זכות להשתמש בתמונות *</span></label></fieldset>
      <div class="pub-preview"></div></section>
    ${pubFootHTML(c ? 'שמירה ושליחה לאישור' : 'שליחה לאישור')}</form>`;
  const f = $('#carForm'), valid = bindValidation(f);
  const dr = !c && pubDraftLoad('car'); if (dr) pubDraftApply(f, dr);
  renderEditorPhotos(); renderEditorVideo(); if (!c) pubDraftWatch(f, 'car'); pubSteps(f, { draftKey: c ? null : 'car' });
  $('#lstFiles').addEventListener('change', async e => {
    const files = [...e.target.files], room = 12 - ACC.keptPhotos.length - ACC.newPhotos.length;
    if (files.length > room) toast(`אפשר עוד ${Math.max(0, room)} תמונות`);
    for (const file of files.slice(0, Math.max(0, room))) { try { const bm = await toBitmap(file), b = await encode(bm, 1600); if (bm.close) bm.close(); ACC.newPhotos.push(b); } catch (ex) { toast('תמונה אחת לא נקראה'); } }
    e.target.value = ''; renderEditorPhotos();
  });
  $('#lstVid').addEventListener('change', async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast('הסרטון גדול מ-50MB. אפשר לקצר אותו בטלפון ולנסות שוב.'); return; }
    const dur = await videoDuration(file); if (dur > 61) { toast(`הסרטון ארוך מדי (${Math.round(dur)} שניות). עד 60 שניות.`); return; }
    ACC.newVideo = file; ACC.video = null; renderEditorVideo();
  });
  f.addEventListener('submit', async e => {
    e.preventDefault(); const err = $('.form-err', f); err.hidden = true;
    const plate = f.plate.value.replace(/\D/g, '');
    f.plate.setCustomValidity(plate && (plate.length < 5 || plate.length > 8) ? 'מספר רישוי: 5 עד 8 ספרות' : '');
    if (!valid() || !f.plate.checkValidity()) { const bad = $('[aria-invalid=true]', f) || f.plate; pubShowField(bad); bad.focus(); bad.reportValidity(); return; }
    const fd = new FormData(f), b = $('button[type=submit]', f), label = b.innerHTML;
    const row = { show_phone: !!fd.get('show_phone'), make: fd.get('make').trim(), model: fd.get('model').trim(), year: +fd.get('year'), hand: +fd.get('hand'), km: fd.get('km') !== '' ? Math.round(+fd.get('km')) : null,
      price: Math.round(+fd.get('price')), city: fd.get('city').trim(), body: fd.get('body'), fuel: fd.get('fuel'), gear: fd.get('gear'), plate: plate || null, description: fd.get('description').trim() || null };
    if (!(row.price > 0)) { f.price.setCustomValidity('צריך מחיר'); f.price.reportValidity(); return; }
    b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
    try {
      const up = ACC.newPhotos.length ? await Backend.uploadPhotos(ACC.newPhotos) : [];
      row.photos = [...ACC.keptPhotos, ...up]; if (c) row.id = c.id;
      row.video = ACC.newVideo ? await Backend.uploadVideo(ACC.newVideo) : ACC.video;
      await Backend.saveCar(row); ACC.editing = null; ACC.kind = 'home'; pubDone('car');
    } catch (ex) { console.warn(ex); b.disabled = false; b.innerHTML = label; err.textContent = 'השליחה נכשלה. בדקו חיבור ונסו שוב.'; err.hidden = false; }
  });
}

/* ----- ניהול: מודעות רכב לאישור ----- */
function admCarHTML(c, actions) {
  const o = c.owner || {};
  return `<article class="adm-item" data-cid="${c.id}">
    <div class="adm-photos">${(c.photos || []).slice(0, 4).map(p => `<img data-ph="${escH(p)}" alt="">`).join('') || '<span class="tv-hint">בלי תמונות</span>'}${c.video ? `<video data-vid="${escH(c.video)}" muted playsinline controls preload="metadata" class="adm-vid" aria-label="סרטון ל-Reels"></video>` : ''}</div>
    <div class="adm-main"><b><i class="ti ti-car" aria-hidden="true"></i> רכב · ${escH(c.make)} ${escH(c.model)} ${c.year}</b>
      <span>${carPrice(c)} · ${escH(c.city)} · ${c.hand === 0 ? 'חדש' : handTxt(c.hand || 1)}${c.km != null ? ' · ' + nf.format(c.km) + ' ק״מ' : ''} · ${CAR_BODY[c.body] || ''}${c.fuel ? ' · ' + escH(c.fuel) : ''}${c.plate ? ` · רישוי <span dir="ltr">${escH(c.plate)}</span>` : ''}</span>
      ${c.description ? `<p class="adm-desc">${escH(c.description)}</p>` : ''}
      <small>מפרסם: ${escH(o.full_name || '—')} · ${ROLE_LABEL[o.role] || ''}${o.company ? ' · ' + escH(o.company) : ''}${o.phone ? ` · <span dir="ltr">${escH(o.phone)}</span>` : ''} · עודכן ${fmtDate(c.updated_at)}</small>
      <span class="st st-${c.status}">${STATUS_LABEL[c.status]}</span>${c.reject_reason ? `<small class="tv-err">סיבת דחייה: ${escH(c.reject_reason)}</small>` : ''}</div>
    <div class="adm-btns">${actions}</div></article>`;
}
async function admCarsBlock(status) {
  const list = Backend.allCars ? await Backend.allCars(status).catch(() => []) : [];
  if (!list.length) return '';
  return `<h3 class="adm-sub"><i class="ti ti-car"></i>מודעות רכב</h3>` + list.map(c => admCarHTML(c, status === 'pending' || c.status === 'pending'
    ? `<button class="btn btn-primary" data-adm-car-approve="${c.id}"><i class="ti ti-check"></i>אישור</button><button class="btn btn-line" data-adm-car-reject="${c.id}"><i class="ti ti-x"></i>דחייה</button>`
    : c.status === 'approved' ? `<button class="btn btn-line" data-adm-car-status="${c.id}:removed"><i class="ti ti-arrow-down-circle"></i>הורדה</button>` : `<button class="btn btn-line" data-adm-car-approve="${c.id}">אישור</button>`)).join('');
}
function initCarListings() {
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest('#adminRoot')) return;
    const id = el => +el || el;
    const ap = t.closest('[data-adm-car-approve]'); if (ap) { await Backend.setCarStatus(id(ap.dataset.admCarApprove), 'approved'); toast('מודעת הרכב אושרה ועלתה לאתר'); renderAdmin(); loadUserCars(); return; }
    const rj = t.closest('[data-adm-car-reject]'); if (rj) { const why = prompt('סיבת הדחייה (המפרסם יראה אותה):', 'חסרים פרטים או תמונות של הרכב'); if (why === null) return; await Backend.setCarStatus(id(rj.dataset.admCarReject), 'rejected', why.slice(0, 300)); toast('המודעה נדחתה'); renderAdmin(); return; }
    const st = t.closest('[data-adm-car-status]'); if (st) { const [i, s] = st.dataset.admCarStatus.split(':'); await Backend.setCarStatus(id(i), s); renderAdmin(); loadUserCars(); }
  });
  // פרימיום שניתן בניהול משפיע גם על רכבים
  document.addEventListener('click', e => { if (e.target.closest('#adminRoot [data-adm-prem]')) setTimeout(loadUserCars, 400); });
}
