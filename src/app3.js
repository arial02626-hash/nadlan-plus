/* ---------- טפסים וחלונות ---------- */
const dlg = $('#dlg'), dlgBody = $('#dlgBody'); let view = null, prevView = null, mini = null;
const F = {
  name:  { n: 'name', l: 'שם מלא', t: 'text', req: 1, ac: 'name' },
  email: { n: 'email', l: 'אימייל', t: 'email', req: 1, ac: 'email' },
  phone: { n: 'phone', l: 'טלפון', t: 'tel', ac: 'tel' }
};
const FORMS = {
  register: { title: 'הצטרפות ל-NexIL', intro: 'ההרשמה והכניסה לחשבון ייפתחו עם ההשקה. השאירו פרטים ונעדכן אתכם ראשונים.', fields: [F.name, F.email, F.phone], mk: 1, submit: 'הצטרפות' },
  publish: { title: 'פרסום נכס', intro: 'פרסום מודעות ייפתח בקרוב. כל מודעה נבדקת לפני עלייה לאוויר. השאירו פרטים ונחזור אליכם.', fields: [F.name, F.phone, F.email, { n: 'what', l: 'מה מפרסמים?', t: 'select', o: ['דירה למכירה', 'דירה להשכרה', 'נכס מסחרי', 'פרויקט חדש'] }], submit: 'שלחו פרטים' },
  waitlist: { title: 'נדלן בחו״ל — בקרוב', intro: 'מחשבוני תשואה, פרטי היזם ואימות טאבו לנכסים בחו״ל. השאירו מייל ונעדכן כשנפתח.', fields: [F.email, { n: 'country', l: 'איזו מדינה מעניינת אתכם?', t: 'text' }], submit: 'עדכנו אותי' },
  developers: { title: 'פרויקטים חדשים מקבלנים', intro: 'קטגוריית הפרויקטים החדשים בדרך. יזמים וקבלנים — השאירו פרטים ונחזור אליכם.', fields: [F.name, F.email, F.phone, { n: 'company', l: 'שם החברה', t: 'text' }], submit: 'שלחו פרטים' },
  foreclosure: { title: 'כונס נכסים — בקרוב', intro: 'נכסים מכינוסי נכסים יופיעו כאן. השאירו מייל ונעדכן כשהקטגוריה נפתחת.', fields: [F.email], submit: 'עדכנו אותי' },
  pro: { title: 'הצטרפות ל-NexIL Pro', intro: 'בתקופת ההשקה מתווכים ראשונים מצטרפים ללא עלות. השאירו פרטים ונחזור אליכם.', fields: [F.name, F.phone, F.email, { n: 'office', l: 'שם המשרד', t: 'text' }], submit: 'הצטרפות' },
  contact: { title: 'צור קשר', intro: 'שאלה, הצעה או שיתוף פעולה? כתבו לנו.', fields: [F.name, F.email, { n: 'msg', l: 'הודעה', t: 'textarea', req: 1 }], submit: 'שליחה' },
  visit: { title: 'קביעת ביקור בנכס', intro: '', fields: [F.name, Object.assign({}, F.phone, { req: 1 }), { n: 'when', l: 'מתי נוח לכם?', t: 'select', o: ['היום', 'מחר', 'השבוע', 'סוף שבוע'] }], submit: 'שלחו בקשה' },
  alert: { title: 'התראות על נכסים', intro: '', fields: [F.email], submit: 'עדכנו אותי' }
};
// תקציר בלבד: מוצג רגע עד שהנוסח המלא מ-docs/legal נטען (app29.js), או כשאין רשת. בלי מספר גרסה, כדי שלא יתיישן
const LEGAL_SHORT = '<p>זהו תקציר. הנוסח המלא והמחייב נטען אוטומטית. אם הוא לא מופיע תוך כמה שניות, בדקו את החיבור לאינטרנט ופתחו שוב את המסמך.</p>';
const LEGAL = {
  terms: ['תקנון שימוש', LEGAL_SHORT + '<p>עיקרי הדברים: האתר מספק פלטפורמה לפרסום ולחיפוש נכסים ואינו צד לעסקאות בין המשתמשים. הנתונים והניתוחים באתר הם אומדן בלבד ואינם מהווים ייעוץ משפטי, כלכלי או שמאי. פרסום מודעות מותר לבעלי זכות בנכס ולמתווכים בעלי רישיון בתוקף.</p><p><b>מחירים:</b> בתקופת ההשקה השימוש באתר חינמי — לקונים, למפרסמים ולמקצוענים. אין כרגע מנויים או תשלומים באתר. אם יוצעו בעתיד שירותים בתשלום, המחיר והתנאים יפורסמו מראש, וחיוב יתבצע רק למי שבחר בכך במפורש.</p>'],
  privacy: ['מדיניות פרטיות', LEGAL_SHORT + '<p>אנחנו אוספים רק מה שצריך כדי להפעיל את האתר: פרטי חשבון, מודעות, הודעות ופניות. המידע נשמר אצל Supabase, בשרתים בגרמניה. אין באתר תשלומים, עוגיות מעקב או עוגיות פרסום, ואיננו מוכרים מידע אישי.</p><p>המייל שלכם לא נחשף למשתמשים אחרים. הטלפון מוצג במודעה או בדף עסק רק אם בחרתם בכך, ורק למי שלוחץ "הצגת מספר טלפון".</p><p>מודעת נכס או רכב נמחקת לצמיתות 30 יום אחרי שנשלחה, החל מ-31.12.2026.</p><p>מועדפים, חיפושים שמורים וטיוטות סיור נשמרים רק בדפדפן שלכם. בחיפוש הקולי, בחלק מהדפדפנים ההקלטה נשלחת ליצרן הדפדפן לתמלול. אפשר לבקש בכל עת עיון, תיקון או מחיקה של המידע, ולבטל הסכמה לדיוור.</p><p><b>הודעות באתר:</b> כשאתם שולחים הודעה למפרסם, נשמרים תוכן ההודעה, מועד השליחה ומי השתתף בשיחה. רק שני הצדדים רואים את השיחה. אם אחד מהם מדווח עליה, מנהל האתר מקבל עותק של עד 30 ההודעות האחרונות. על הודעה חדשה נשלח מייל התראה קצר בלי תוכן ההודעה, ואפשר לכבות אותו בפרופיל.</p>'],
  security: ['נוהל אבטחת מידע', LEGAL_SHORT + '<p>העקרונות: תקשורת מוצפנת (HTTPS), איסוף מינימלי של מידע, גישה לפניות למפעיל בלבד, ספקי שירות מוכרים, מחיקת נתוני מיקום מתמונות שמועלות, ופרסום מודעות וסיורים רק אחרי אישור.</p>'],
  access: ['הצהרת נגישות', '<p>האתר נבנה בהתאם לתקן הישראלי ת״י 5568 (WCAG 2.0 ברמה AA) ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג-2013.</p>'
    + '<h4>מה עשינו</h4><ul><li>ניווט מלא במקלדת, קישור "דלג לתוכן", ומסגרת בולטת שמסמנת איפה נמצאים. Esc סוגר חלונות.</li><li>שמות לכל הכפתורים והאייקונים, תוויות לכל שדה, והודעות שגיאה בעברית.</li><li>ניגודיות צבעים לפי התקן, ותמונות להמחשה מסומנות כדקורטיביות.</li><li>תפריט נגישות (הכפתור הצף): הגדלת טקסט, ניגודיות גבוהה, הדגשת קישורים, עצירת אנימציות. האתר מכבד גם את הגדרת "הפחתת תנועה" במכשיר.</li></ul>'
    + '<h4>מה עדיין לא נגיש במלואו</h4><ul><li><b>סיורים וירטואליים והדמיות תלת־ממד:</b> אפשר להסתובב במקלדת, אבל התוכן לא מתואר לקורא מסך. כל פרטי הנכס מופיעים בכתב בעמוד הנכס, ואפשר לבקש תיאור מילולי דרך "שאלה על הנכס".</li><li><b>סימון תוכנית דירה:</b> דורש עכבר או מגע. אפשר לשלוח לנו את התוכנית ונכין את ההדמיה.</li><li><b>המפה:</b> כל הנכסים שבה מופיעים גם ברשימה.</li><li><b>סיורים משירותים חיצוניים:</b> הנגישות באחריות השירות החיצוני.</li></ul>'
    + '<p>עדיין לא נעשו בדיקה עם קוראי מסך וסקר של מורשה נגישות. נעדכן את ההצהרה לאחר הסקר, ולפחות פעם בשנה.</p>'
    + '<h4>נתקלתם בבעיה?</h4><p>כתבו לנו דרך <a href="?open=contact" data-open="contact">טופס יצירת הקשר</a> וציינו באיזה עמוד, מה ניסיתם לעשות ובאיזה מכשיר. פרטי רכז הנגישות (שם, טלפון, מייל וכתובת) יפורסמו כאן לפני פתיחת האתר לציבור.</p><p style="color:var(--muted);font-size:.85rem">עדכון אחרון: 2 בדצמבר 2026</p>']
};
/* ----- שליחת טפסים -----
   CONFIG.formEndpoint ריק = מצב הדגמה (נשמר רק בדפדפן). אחרת: כתובת Formspree (https://formspree.io/f/xxxx) או רק המזהה.
   הגנה מספאם בלי reCAPTCHA: שדה מלכודת נסתר (_gotcha, ש-Formspree מסנן) + בדיקת זמן מילוי מינימלי. */
const FORM_MIN_MS = 1500;
const TYPE_LABEL = { register: 'הצטרפות', publish: 'פרסום נכס', waitlist: 'רשימת המתנה — חו״ל', developers: 'פרויקטים חדשים', foreclosure: 'כונס נכסים', pro: 'הצטרפות ל-Pro', contact: 'צור קשר', visit: 'קביעת ביקור', alert: 'התראות', tour3d: 'ביקוש לסיור תלת־ממדי', advertise: 'בקשת פרסום', car: 'פנייה על רכב', carloan: 'הצעת מימון לרכב', unit: 'התעניינות בדירה בפרויקט', project_ad: 'בקשת הצעת מחיר לפרסום פרויקט' };
function formUrl() {
  const v = String(CONFIG.formEndpoint || '').trim();
  if (/^[a-z0-9]{6,12}$/i.test(v)) return 'https://formspree.io/f/' + v;
  return /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(v) ? v : '';
}
async function submitLead(type, data, opened) {
  const { _gotcha, ...clean } = data;
  if (_gotcha || (opened && Date.now() - opened < FORM_MIN_MS)) return 'sent';   // נראה כמו בוט: "מצליחים" בשקט ולא שולחים
  // שמות שדות בעברית במייל שמגיע. email ו-subject נשארים באנגלית: Formspree משתמש בהם לכתובת התשובה ולנושא
  const HE = { name: 'שם', phone: 'טלפון', msg: 'הודעה', what: 'מה מפרסמים', when: 'מתי נוח', listing: 'נכס', company: 'חברה', office: 'משרד', country: 'מדינה', consent: 'אישר תקנון ופרטיות', marketing: 'מסכים לקבל עדכונים', advertiser: 'מפרסם', field: 'תחום', slots: 'מקומות מבוקשים', cities: 'ערים', start: 'מתאריך', duration: 'משך', budget: 'תקציב חודשי', headline: 'כותרת המודעה', text: 'טקסט המודעה', cta: 'כפתור', url: 'קישור', disclaimer: 'אזהרת אשראי', car: 'רכב', price: 'מחיר', down: 'מקדמה', months: 'חודשים', rate: 'ריבית שנתית (%)', balloon: 'בלון (%)', project: 'פרויקט', unit: 'דירה', pname: 'שם הפרויקט', city: 'עיר', units: 'מספר יחידות', adtype: 'סוג פרסום רצוי' };
  const rec = { subject: 'NexIL — ' + (TYPE_LABEL[type] || type), 'סוג פנייה': TYPE_LABEL[type] || type };
  for (const [k, v] of Object.entries(clean)) rec[HE[k] || k] = v === 'on' ? 'כן' : v;
  rec['נשלח'] = new Date().toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' }); rec['עמוד'] = location.origin + location.pathname + location.hash;
  const url = formUrl();
  if (SRV === 'wait') await Promise.race([SRV_READY, new Promise(r => setTimeout(r, 10000))]);   // שלחו לפני שהחיבור לשרת מוכן
  if (!url && (SRV === 'wait' || SRV === 'down')) return navigator.onLine === false ? 'offline' : 'error';   // באתר עם שרת לא "שומרים" פנייה בדפדפן בלבד
  if (typeof Backend !== 'undefined' && backendLive()) {   // עם שרת: כל פנייה נשמרת במסד ומופיעה בניהול → פניות
    try { await Backend.addLead(type, rec); if (!url) return 'sent'; } catch (e) { if (!url) return navigator.onLine === false ? 'offline' : 'error'; }
  }
  if (url) {
    if (navigator.onLine === false) return 'offline';
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(rec), signal: ac.signal });
      return r.ok ? 'sent' : r.status === 429 ? 'busy' : 'error';
    } catch (e) { return navigator.onLine === false ? 'offline' : 'error'; }
    finally { clearTimeout(to); }
  }
  try { const k = 'nadlanplus_leads', a = JSON.parse(localStorage.getItem(k) || '[]'); a.push(rec); localStorage.setItem(k, JSON.stringify(a.slice(-50))); } catch (e) { /* ignore */ }
  return 'demo';
}
const OK = { sent: 'תודה! קיבלנו את הפרטים ונחזור אליך בקרוב.', demo: 'תודה! זו גרסת הדגמה — הפרטים נשמרו רק בדפדפן הזה ועדיין לא נשלחו אלינו.' };
const FAIL = { offline: 'אין חיבור לאינטרנט. הפרטים לא נשלחו — בדקו את החיבור ונסו שוב.', busy: 'יש כרגע עומס. הפרטים לא נשלחו — נסו שוב בעוד דקה.', error: 'משהו השתבש והפרטים לא נשלחו. נסו שוב בעוד רגע.' };
/* בדיקת שדות בעברית */
const telOk = v => /^(\+972|0)(5\d|[23489]|7\d)\d{7}$/.test(v.replace(/[\s\-().]/g, ''));
function fieldMsg(el) {
  const v = el.value.trim();
  if (el.validity.valueMissing || (el.required && !v)) return el.type === 'checkbox' ? 'צריך לאשר כדי להמשיך' : 'זה שדה חובה';
  if (el.type === 'email' && v && (el.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))) return 'כתובת המייל לא נראית תקינה (למשל name@gmail.com)';
  if (el.type === 'tel' && v && !telOk(v)) return 'מספר הטלפון לא נראה תקין (למשל 050-1234567)';
  if (el.name === 'name' && v && v.length < 2) return 'נא לכתוב שם מלא';
  if (el.minLength > 0 && v && v.length < el.minLength) return el.type === 'password' || el.name === 'password' ? `הסיסמה צריכה להיות לפחות ${el.minLength} תווים` : `לפחות ${el.minLength} תווים`;
  return '';
}
function bindValidation(f) {
  const els = $$('input:not([type=hidden]):not([name=_gotcha]),textarea,select', f);
  const check = el => { el.setCustomValidity(fieldMsg(el)); return el.validity.valid; };
  els.forEach(el => { el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') { el.setAttribute('aria-invalid', String(!check(el))); } }); el.addEventListener('blur', () => { if (el.value) el.setAttribute('aria-invalid', String(!check(el))); }); });
  return () => { let ok = true; els.forEach(el => { const v = check(el); el.setAttribute('aria-invalid', String(!v)); ok = ok && v; }); return ok; };
}
const HONEY = '<label class="hp" aria-hidden="true">אל תמלאו שדה זה<input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label>';
function fieldHTML(f) {
  const lab = f.l + (f.req ? ' *' : ''), req = f.req ? ' required' : '', ac = f.ac ? ` autocomplete="${f.ac}"` : '';
  if (f.t === 'select') return `<label>${lab}<select name="${f.n}">${f.o.map(o => `<option>${o}</option>`).join('')}</select></label>`;
  if (f.t === 'textarea') return `<label>${lab}<textarea name="${f.n}" rows="3" maxlength="2000"${req}></textarea></label>`;
  return `<label>${lab}<input type="${f.t}" name="${f.n}"${req}${ac}${f.t === 'tel' ? ' inputmode="tel" dir="ltr"' : f.t === 'email' ? ' dir="ltr"' : ''} maxlength="120"></label>`;
}
function formHTML(type, intro) {
  const c = FORMS[type];
  return `<form id="leadForm" novalidate>${c.fields.map(fieldHTML).join('')}${HONEY}
    <label class="chk"><input type="checkbox" name="consent" required><span>אני מאשר/ת את <a href="?doc=terms" data-legal="terms">התקנון</a> ואת <a href="?doc=privacy" data-legal="privacy">מדיניות הפרטיות</a> *</span></label>
    ${c.mk ? '<label class="chk"><input type="checkbox" name="marketing"><span>אשמח לקבל עדכונים והצעות במייל (אפשר לבטל בכל עת)</span></label>' : ''}
    <div class="form-err" role="alert" hidden></div>
    <button class="btn btn-primary btn-lg" type="submit">${c.submit}</button></form>`;
}
const legalHTML = (k, id) => `<h3 id="${id}">${LEGAL[k][0]}</h3>${LANG !== 'he' ? '<p class="a-flag"><i class="ti ti-info-circle"></i>המסמך זמין כרגע בעברית בלבד. הנוסח העברי הוא הנוסח המחייב.</p>' : ''}<div class="legal" data-doc="${k}"${HE_ONLY}>${LEGAL[k][1]}</div>`;
function openDlg(type, data = {}) {
  prevView = view; view = { type, data };
  let h = '';
  if (type === 'legal') {
    h = `<button class="x" aria-label="סגירה" data-close><i class="ti ti-x"></i></button>${legalHTML(data.k, 'dlgTitle')}${prevView && prevView.type !== 'legal' ? '<button class="btn btn-line" data-back>חזרה</button>' : ''}`;
  } else if (type === 'listing') {
    h = listingHTML(data.l);
  } else if (type === 'html') {
    h = `<button class="x${data.ovX ? ' x-ov' : ''}" aria-label="סגירה" data-close><i class="ti ti-x"></i></button>${data.html}`;
  } else {
    const c = FORMS[type === 'login' ? 'register' : type]; if (!c) return;
    let intro = c.intro, title = c.title;
    if (type === 'visit') intro = `ביקור בנכס: ${data.l.street}, ${data.l.city}. נחזור אליכם לתיאום.`;
    if (type === 'alert') intro = 'נעדכן אתכם כשנכס מתאים עולה לאתר.';
    if (type === 'contact' && data.l) { title = 'שאלה על הנכס'; intro = `${data.l.street}, ${data.l.city}. כתבו את השאלה ונחזור אליכם.`; }
    h = `<button class="x" aria-label="סגירה" data-close><i class="ti ti-x"></i></button><h3 id="dlgTitle">${title}</h3>${intro ? `<p style="color:var(--muted)">${intro}</p>` : ''}${formHTML(type === 'login' ? 'register' : type)}`;
  }
  dlg.classList.toggle('wide', type === 'listing' || !!data.wide);
  dlgBody.innerHTML = h;
  if (!dlg.open) dlg.showModal();
  if (type === 'listing') mountMini(data.l);
  if (type === 'legal' && typeof loadLegal === 'function') loadLegal(data.k);   // תקציר → הנוסח המלא, גם כשהחלון כבר פתוח
  if (data.after) data.after();
  const f = $('#leadForm', dlgBody);
  if (f) {
    const opened = Date.now(), valid = bindValidation(f);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('.form-err', f); err.hidden = true;
      if (!valid()) { const bad = $('[aria-invalid=true]', f); if (bad) { bad.focus(); bad.reportValidity(); } return; }
      const fd = Object.fromEntries(new FormData(f)), b = $('button[type=submit]', f), label = b.innerHTML;
      if (data.l) fd.listing = `${data.l.street}, ${data.l.city} (${data.l.id})`;
      b.disabled = true; b.innerHTML = '<span class="tv-spin sm"></span>שולח…';
      const res = await submitLead(type === 'login' ? 'register' : type, fd, opened);
      if (FAIL[res]) { b.disabled = false; b.innerHTML = label; err.textContent = FAIL[res]; err.hidden = false; return; }
      f.outerHTML = `<div class="ok" role="status" tabindex="-1">${OK[res] || OK.sent}</div>`;
      const ok = $('.ok', dlgBody); if (ok) ok.focus();
    });
  }
}
/* תקנון או פרטיות מתוך חלון שיש בו טופס: חלון שני מעליו. קודם המסמך החליף את הטופס, ומה שהוקלד נמחק */
function openLegalOver(k) {
  let d = $('#dlg2');
  if (!d) { d = document.createElement('dialog'); d.id = 'dlg2'; d.setAttribute('aria-labelledby', 'dlg2Title'); d.innerHTML = '<div class="dlg"></div>'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close2]')) d.close(); }); }
  $('.dlg', d).innerHTML = `<button class="x" aria-label="סגירה" data-close2><i class="ti ti-x"></i></button>${legalHTML(k, 'dlg2Title')}<button class="btn btn-line" data-close2>חזרה לטופס</button>`;   // רק הפנים: toast() יכול לשבת בתוך החלון
  if (!d.open) d.showModal();
  d.scrollTop = 0; if (typeof loadLegal === 'function') loadLegal(k);
}
function closeDlg() { if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { const d2 = $('#dlg2'); if (d2 && d2.open && !dlg.open) d2.close(); if (mini) { mini.remove(); mini = null; } view = null; prevView = null; });
dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });

/* ---------- עמוד נכס (חלון) עם מפה צדדית ---------- */
function listingHTML(l) {
  const [lab] = dateLabel(l.days), rent = l.mode === 'rent' || (l.mode === 'commercial' && l.sub === 'rent');
  let insight;
  if (l.user) {   // מודעה של משתמש: פרטים אמיתיים, בלי הערכות לדוגמה
    const who = { broker: 'מתווך', developer: 'יזם / קבלן' }[l.owner_role] || 'בעל הנכס';
    insight = `<div class="kv">${l.description ? `<p class="ld-desc"${UC(l.user)}>${escH(l.description)}</p>` : ''}<div><span>מפרסם</span><b>${who}${l.company ? ' · ' + escH(l.company) : ''}</b></div>${l.broker_license ? `<div><span>רישיון תיווך</span><b dir="ltr">${escH(l.broker_license)}</b></div>` : ''}${typeof agCardSlot === 'function' ? agCardSlot('home', String(l.id).slice(1), l.owner_role) : ''}${l.sqm ? `<div><span>מחיר למ״ר</span><b class="num">${fmtPrice(Math.round(l.price / l.sqm))}</b></div>` : ''}<div><span>מיקום במפה</span><b>${!l.approx ? 'מדויק' : l.locArea ? 'משוער (כ-300 מ׳)' : 'משוער, לפי העיר'}</b></div></div>`;
    if (typeof msgBtnHTML === 'function') insight += msgBtnHTML('home', String(l.id).slice(1), `${l.street}, ${l.city}`);
    if (l.mode === 'buy' && typeof offerBtnHTML === 'function') insight += offerBtnHTML('home', String(l.id).slice(1), `${l.street}, ${l.city}`, l.price);
  } else if (l.mode === 'business') {   // עסק לדוגמה — בלי הערכת שכירות/תשואה
    insight = `<div class="kv"><div><span>תחום העסק</span><b>${escH(kindOf(l))}</b></div><div><span>מחיר מבוקש</span><b class="num">${money(l)}</b></div><div><span>לפני קנייה</span><b>בודקים דוחות כספיים, חוזה שכירות ורישיון עסק</b></div></div>`;
  } else if (rent) {
    const same = LISTINGS.filter(x => x.mode === l.mode && x.sub === l.sub && x.id !== l.id && x.city === l.city), lo = Math.round(l.price * .9 / 100) * 100, hi = Math.round(l.price * 1.12 / 100) * 100;
    insight = `<div class="kv"><div><span>שכירות דומה באזור (דוגמה)</span><b class="num">${fmtPrice(lo)}–${fmtPrice(hi)}</b></div><div><span>מחיר למ״ר</span><b class="num">₪${Math.round(l.price / l.sqm)}</b></div>${same.length ? `<div><span>עוד נכסים להשכרה בעיר</span><b>${same.length}</b></div>` : ''}</div>`;
  } else {
    const yl = 3.1 + (l.demand % 10) / 10, rentEst = Math.round(l.price * yl / 100 / 12 / 100) * 100;
    insight = `<div class="kv"><div><span>אם זו דירה להשקעה — שכירות משוערת</span><b><span class="num">${fmtPrice(rentEst)}</span> לחודש</b></div><div><span>תשואה ברוטו משוערת</span><b class="num">${yl.toFixed(1)}%</b></div><div><span>מחיר למ״ר</span><b class="num">${fmtPrice(Math.round(l.price / l.sqm / 100) * 100)}</b></div><div><span>לעומת השוק באזור</span><b class="num">${l.deal > 0 ? '+' : ''}${l.deal}%</b></div></div>`;
  }
  const tb = typeof tourButtons === 'function' ? tourButtons(l) : { photo: '', tool: '' };
  return `<button class="x x-ov" aria-label="סגירה" data-close><i class="ti ti-x"></i></button>
  <div class="listing-dlg"><div style="display:grid;gap:12px;align-content:start">
    <div class="ld-photo" style="position:relative;border-radius:20px;overflow:hidden;aspect-ratio:16/10">${art(l, 'd')}${l.photos && l.photos.length ? '' : '<span class="ld-ph-note">תמונה להמחשה</span>'}${tb.photo}</div>${phThumbs(l.photos)}${vidHTML(l)}
    <div class="price" style="font-size:2rem"><span class="num">${money(l)}</span>${l.unit === 'month' ? '<small>לחודש</small>' : ''}</div>
    <h3 id="dlgTitle"${UC(l.user)}>${escH(l.street)}</h3><div class="where" style="color:var(--muted)">${whereTxt(l)}</div><div><span class="tag">${lab}</span></div>
    <div class="facts">${factsHTML(l)}</div>${l.community ? `<p class="ld-comm"><i class="ti ti-users-group" aria-hidden="true"></i>אזור קהילתי: ${escH(l.community)}</p>` : ''}<div class="tags">${l.tags.map(tagHTML).join('')}</div>
    ${typeof priceCheckHTML === 'function' ? priceCheckHTML(l) : ''}${typeof descCheckHTML === 'function' ? descCheckHTML(l) : ''}${typeof trueCostHTML === 'function' ? trueCostHTML(l) : ''}${typeof investCardHTML === 'function' ? investCardHTML(l) : ''}
    ${l.user ? '' : '<p class="sm" style="font-size:.8rem;color:var(--muted)">נכס לדוגמה להמחשה. הנתונים והחישובים בגרסת ההדגמה אינם אמיתיים.</p>'}</div>
  <div style="display:grid;gap:12px;align-content:start"><div id="miniMap" aria-label="מיקום הנכס במפה"></div>${l.approx ? '<p class="sm loc-approx"><i class="ti ti-info-circle"></i>המיקום במפה משוער</p>' : ''}<div id="nearby" class="nearby"></div>${insight}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" data-visit="${l.id}"><i class="ti ti-calendar-event"></i>קביעת ביקור</button><button class="btn btn-line" data-fav="${l.id}" aria-pressed="${S.fav.has(l.id)}"><i class="ti ti-heart"></i>שמירה</button><button class="btn btn-line" data-ask="${l.id}"><i class="ti ti-message-question"></i>שאלה על הנכס</button></div>
    <div class="ld-tools"><button class="tl" data-cmp="${l.id}" aria-pressed="${S.cmp.includes(l.id)}"><i class="ti ti-scale"></i>השוואה</button><button class="tl" data-shr="l:${l.id}"><i class="ti ti-share-3"></i>שיתוף</button><button class="tl" data-wa="${l.id}"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</button><button class="tl" data-print><i class="ti ti-printer"></i>הדפסה</button>${tb.tool}${rent ? '' : `<button class="tl" data-calc="${l.id}"><i class="ti ti-calculator"></i>חישוב משכנתא</button>`}</div></div></div>${listingExtras(l)}${listingDockHTML(l)}`;
}
/** פס פעולות קבוע בתחתית חלון המודעה (מעל האזור הבטוח של אייפון) */
function listingDockHTML(l) {
  const id = String(l.id), uid = escH(id.slice(1)), title = escH(`${l.street}, ${l.city}`);
  const main = l.user
    ? `<button type="button" class="btn btn-primary" data-phone="home:${uid}" data-phone-title="${title}"><i class="ti ti-phone"></i>התקשרו</button><button type="button" class="btn btn-line" data-msg-start="home:${uid}" data-msg-title="${title}"><i class="ti ti-message-2"></i>צ׳אט</button>`
    : `<button class="btn btn-primary" data-visit="${l.id}"><i class="ti ti-calendar-event"></i>קביעת ביקור</button><button class="btn btn-line" data-wa="${l.id}"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</button>`;
  return `<div class="ld-dock">${main}<button class="btn btn-line ic" data-fav="${l.id}" aria-pressed="${S.fav.has(l.id)}" aria-label="שמירה למועדפים"><i class="ti ti-heart"></i></button><button class="btn btn-line ic" data-shr="l:${l.id}" aria-label="שיתוף"><i class="ti ti-share-3"></i></button></div>`;
}
function mountMini(l) {
  const el = $('#miniMap'); if (!el) return;
  if (!window.L) { el.innerHTML = '<div class="map-fallback">המפה לא נטענה</div>'; return; }
  requestAnimationFrame(() => {
    mini = L.map(el, { center: [l.lat, l.lng], zoom: 15, scrollWheelZoom: false, attributionControl: true });
    addBaseMap(mini);
    if (l.approx) L.circle([l.lat, l.lng], { radius: 350, color: 'var(--brand)', weight: 1.5, fillColor: 'var(--brand-2)', fillOpacity: .12, interactive: false }).addTo(mini);
    L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="pin on ${nonRes(l.mode) ? 'blue' : ''}"><span>${money(l)}</span></div>`, iconSize: [0, 0] }) }).addTo(mini);
    setTimeout(() => mini && mini.invalidateSize(), 80);
  });
  loadNearby(l);
}
function openListing(id) { const l = LISTINGS.find(x => x.id === id); if (l) openDlg('listing', { l }); }

/* ---------- ממשק כללי ---------- */
function initUI() {
  const nav = $('#nav'), burger = $('#burger');
  const closeNav = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; });
  $('#navClose').addEventListener('click', closeNav);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
  const hdr = $('#siteHeader'); const onScroll = () => hdr.classList.toggle('scrolled', scrollY > 8); addEventListener('scroll', onScroll, { passive: true }); onScroll();

  document.addEventListener('click', e => {
    const t = e.target;
    const fav = t.closest('[data-fav]');
    if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
    const cmp = t.closest('[data-cmp]'); if (cmp) { e.stopPropagation(); toggleCmp(cmp.dataset.cmp); return; }
    const vis = t.closest('[data-visit]'); if (vis) { openDlg('visit', { l: LISTINGS.find(x => x.id === vis.dataset.visit) }); return; }
    if (t.closest('[data-close]')) { closeDlg(); return; }
    if (t.closest('[data-back]')) { if (prevView) { const p = prevView; view = null; openDlg(p.type, p.data); } else closeDlg(); return; }
    const lg = t.closest('[data-legal]'); if (lg) { e.preventDefault(); if (lg.closest('#dlg2') || (dlg.open && dlg.contains(lg) && $('form', dlgBody))) openLegalOver(lg.dataset.legal); else openDlg('legal', { k: lg.dataset.legal }); return; }
    const card = t.closest('.card[data-id]'); if (card) { openListing(card.dataset.id); return; }
    const op = t.closest('[data-open]'); if (op) { if (op.tagName === 'A') e.preventDefault(); closeNav(); openDlg(op.dataset.open === 'login' ? 'register' : op.dataset.open); return; }
    const md = t.closest('[data-mode]');
    if (md && !md.closest('#modeTabs')) { setMode(md.dataset.mode); closeNav(); if (md.tagName === 'BUTTON') goTo('listings'); return; }
    const sc = t.closest('[data-scroll]'); if (sc) { e.preventDefault(); goTo(sc.dataset.scroll); return; }
    if (t.closest('.nav a')) closeNav();
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card[data-id]')) { e.preventDefault(); openListing(e.target.dataset.id); } });
  const cta = $('#ctaForm'), ctaOpened = Date.now();
  cta.insertAdjacentHTML('beforeend', HONEY);
  cta.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.currentTarget, inp = f.querySelector('input[type=email]'), hp = f.querySelector('[name=_gotcha]').value;
    inp.setCustomValidity(fieldMsg(inp)); if (!inp.reportValidity()) return;
    const b = $('button[type=submit]', f); b.disabled = true;
    const res = await submitLead('alert', { email: inp.value.trim(), _gotcha: hp }, ctaOpened); b.disabled = false;
    toast(FAIL[res] || (res === 'demo' ? 'תודה! (גרסת הדגמה — עדיין לא נשלח אלינו)' : 'תודה! נעדכן אותך.')); if (!FAIL[res]) f.reset();
  });
  cta.querySelector('input[type=email]').addEventListener('input', e => e.target.setCustomValidity(''));
  // חשיפה בגלילה
  const rv = $$('.reveal'), chart = $('#chart');
  if (reduce || !('IntersectionObserver' in window)) { rv.forEach(r => r.classList.add('in')); chart.classList.add('in'); }
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(r => io.observe(r));
    const io2 = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io2.disconnect(); } }), { threshold: .4 }); io2.observe(chart);
  }
}

/* ---------- הפעלה ---------- */
function init() {
  applyDemoMode();   // חבילה 3ג: דגל אחד (app46)
  initTheme(); initCities(); initSearch(); renderAll(); initInsights(); initArticles(); initUI();
  if (typeof initExtras === 'function') initExtras();
  initV3(); initV4(); initV5();
  if (typeof initTour === 'function') initTour();
  if (typeof initTour3d === 'function') initTour3d();
  if (typeof initPlan === 'function') initPlan();
  if (typeof initV7 === 'function') initV7();
  if (typeof initHomeFeed === 'function') initHomeFeed();
  if (typeof initAdsSystem === 'function') initAdsSystem();
  if (typeof initAdmin === 'function') initAdmin();
  if (typeof initCars === 'function') initCars();
  if (typeof initReels === 'function') initReels();
  if (typeof initCarListings === 'function') initCarListings();
  if (typeof initProjects === 'function') initProjects();
  if (typeof initMessages === 'function') initMessages();
  if (typeof initSubscriptions === 'function') initSubscriptions();
  if (typeof initFcAccess === 'function') initFcAccess();
  if (typeof initAbroadV2 === 'function') initAbroadV2();
  if (typeof initLegalDocs === 'function') initLegalDocs();
  if (typeof initMarket === 'function') initMarket();
  if (typeof initShare === 'function') initShare();
  if (typeof initCommunity === 'function') initCommunity(); if (typeof initSmartSearch === 'function') initSmartSearch(); if (typeof initAdvFilters === 'function') initAdvFilters();
  if (typeof initBackend === 'function') initBackend();
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); initMap(); } }, { rootMargin: '400px' });
  io.observe($('#map-sec'));
}
