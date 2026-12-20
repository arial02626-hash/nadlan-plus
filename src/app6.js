/* =====================================================================
   כתבות מהשוק: טעינה מ-data/articles.json (שהמערכת היומית מעדכנת), תצוגה ו"מה נבדק"
   כלים נוספים: עלות רכישה כוללת, צ'קליסט ביקור, נגישות, חיפוש קולי, שיתוף והדפסה
   ===================================================================== */
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? escH(u) : '#';

const ART_CATS = [
  { id: 'market',     name: 'שוק ומחירים',     icon: 'ti-chart-line' },
  { id: 'mortgage',   name: 'משכנתאות וריבית', icon: 'ti-calculator' },
  { id: 'new',        name: 'פרויקטים ותכנון', icon: 'ti-building-skyscraper' },
  { id: 'rent',       name: 'שכירות',          icon: 'ti-key' },
  { id: 'commercial', name: 'מסחרי',           icon: 'ti-briefcase' },
  { id: 'law',        name: 'חוק ומיסוי',      icon: 'ti-gavel' },
  { id: 'cars',       name: 'רכב',             icon: 'ti-car' },
  { id: 'abroad',     name: 'נדל״ן בחו״ל',     icon: 'ti-world' },
  { id: 'guide',      name: 'מדריכים',         icon: 'ti-book-2' }
];
const VERIFY = {
  confirmed:  { t: 'אומת',          i: 'ti-circle-check', k: 'ok' },
  partial:    { t: 'אומת חלקית',    i: 'ti-alert-triangle', k: 'mid' },
  unverified: { t: 'לא אומת',       i: 'ti-help-circle', k: 'no' }
};
/* כתבות לדוגמה: מוצגות רק כשאין עדיין קובץ כתבות אמיתי. מסומנות כדוגמה, בלי נתוני שוק מומצאים. */
const SAMPLE_ARTICLES = [
  { id: 's1', sample: true, category: 'law', date: '', title: 'מס רכישה: איך מחשבים אותו ומה כדאי לבדוק לפני החתימה', dek: 'המס מחושב במדרגות ולא באחוז אחד מהמחיר. כך קוראים את החישוב.',
    body: [{ h: 'איך זה עובד', p: 'מס הרכישה לא נגבה כאחוז אחד מכל המחיר. הוא מחושב במדרגות: כל חלק מהמחיר מחויב בשיעור משלו. לכן ההפרש בין דירה יחידה לדירה נוספת גדול יותר ממה שנראה במבט ראשון.' }, { h: 'מה בודקים', p: 'לפני החתימה בודקים באתר רשות המסים מה המדרגות התקפות היום, האם הרכישה נחשבת דירה יחידה, ואם קיים פטור או הקלה. את החישוב הסופי עושה עורך הדין.' }],
    claims: [{ text: 'מדרגות מס הרכישה לדירה יחידה תקפות מ-16.1.2024 עד 15.1.2028, והפטור הוא עד 1,978,745 ₪.', status: 'confirmed', note: 'מופיע במדריך רשות המסים ובאתר כל זכות. לדירה נוספת חלים שיעורים אחרים, והם נקבעו כהוראת שעה.', sources: [0, 1] }],
    sources: [{ title: 'מדריך מיסוי מקרקעין 2026, טבלאות חישוב', publisher: 'gov.il', url: 'https://www.gov.il/BlobFolder/generalpage/guide-for-seller-right-in-land/he/Guides_knowrightinland_2026.pdf' }, { title: 'חישוב מס רכישה', publisher: 'כל זכות', url: 'https://www.kolzchut.org.il/he/%D7%97%D7%99%D7%A9%D7%95%D7%91_%D7%9E%D7%A1_%D7%A8%D7%9B%D7%99%D7%A9%D7%94' }], readMin: 3 },
  { id: 's2', sample: true, category: 'guide', date: '', title: 'מדריך: איך בודקים תשואה לפני שקונים דירה להשקעה', dek: 'שלוש בדיקות פשוטות שחוסכות טעויות יקרות, בלי להיות כלכלנים.',
    body: [{ h: 'התשואה ברוטו', p: 'שכירות חודשית כפול 12, חלקי מחיר הדירה. דירה שנקנתה ב-2,000,000 ₪ ומושכרת ב-6,000 ₪ לחודש נותנת 3.6% ברוטו בשנה.' }, { h: 'מה מורידים', p: 'מהתשואה ברוטו מורידים ארנונה שמשלם הבעלים בתקופות ריקות, תחזוקה, ביטוח, ומס על השכירות אם הוא חל עליכם. כך מגיעים לתשואה נטו.' }, { h: 'מה משווים', p: 'משווים לשכירות של דירות דומות באותה שכונה, ולא לשכירות הכי גבוהה שראיתם במודעה אחת.' }],
    claims: [{ text: '6,000 ₪ × 12 ÷ 2,000,000 ₪ = 3.6%', status: 'confirmed', note: 'חישוב אריתמטי.', sources: [] }], sources: [], readMin: 2 },
  { id: 's3', sample: true, category: 'mortgage', date: '', title: 'פריים, קבועה וצמודה: מה ההבדל בין מסלולי משכנתא', dek: 'הסבר קצר על שלושת המסלולים הנפוצים ועל השאלה הנכונה לשאול את היועץ.',
    body: [{ h: 'מסלול פריים', p: 'הריבית משתנה לפי ריבית בנק ישראל. התשלום החודשי יכול לעלות או לרדת במהלך השנים.' }, { h: 'קבועה', p: 'הריבית נקבעת מראש ולא משתנה. התשלום ידוע, אבל לרוב מתחילים בריבית גבוהה יותר.' }, { h: 'צמודה למדד', p: 'הקרן מתעדכנת לפי מדד המחירים לצרכן. התשלום ההתחלתי נמוך יותר, וההתחייבות גדלה כשהמחירים עולים.' }],
    claims: [], sources: [], readMin: 2 },
  { id: 's4', sample: true, category: 'rent', date: '', title: 'לפני שחותמים על חוזה שכירות: שבע בדיקות שקל לפספס', dek: 'רשימה קצרה לשוכרים: מה לבקש, מה לצלם ומה לא לוותר עליו.',
    body: [{ h: 'מי המשכיר', p: 'מבקשים לוודא שהמשכיר הוא בעל הדירה או מוסמך להשכיר אותה, ומבקשים נסח טאבו עדכני.' }, { h: 'מצב הדירה', p: 'מצלמים את הדירה ביום הכניסה: קירות, רצפות, ברזים ומכשירים. התמונות עם תאריך חוסכות ויכוחים בסוף החוזה.' }, { h: 'מה כתוב בחוזה', p: 'בודקים מי משלם ועד בית וארנונה, מי מתקן תקלות, מה תקופת ההודעה המוקדמת, ומה גובה הערבות ומתי היא חוזרת.' }],
    claims: [], sources: [], readMin: 2 },
  { id: 's5', sample: true, category: 'cars', date: '', title: 'קונים רכב יד שנייה: חמש בדיקות לפני שמעבירים כסף', dek: 'מה בודקים במאגר, במכון ובמסמכים — כדי לא לקנות רכב עם הפתעות.',
    body: [{ h: 'מספר הרישוי', p: 'מזינים את מספר הרישוי במאגר הרכב הפתוח של משרד התחבורה ובודקים שהיצרן, הדגם והשנה תואמים למה שהמוכר אמר, ומה הייתה הבעלות הקודמת.' }, { h: 'בדיקה במכון', p: 'בדיקה במכון מורשה לפני הקנייה מגלה תאונות ותיקונים שלא רואים בעין. כדאי לתאם אותה מראש עם המוכר.' }, { h: 'שעבודים וחובות', p: 'לפני ההעברה בודקים שאין על הרכב שעבוד או עיקול, ומבצעים את העברת הבעלות יחד, בדואר או באתר משרד התחבורה.' }],
    claims: [], sources: [], readMin: 3 },
  { id: 's6', sample: true, category: 'cars', date: '', title: 'הלוואה לרכב או ליסינג: שלוש שאלות שעוזרות להחליט', dek: 'ההחזר החודשי הוא רק חלק מהתמונה. כך משווים בין מסלולים.',
    body: [{ h: 'כמה תשלמו בסך הכול', p: 'מחשבים את סך כל התשלומים לאורך התקופה, כולל מקדמה ותשלום בלון בסוף, ולא רק את ההחזר החודשי.' }, { h: 'של מי הרכב בסוף', p: 'בהלוואה הרכב שלכם. בליסינג תפעולי מחזירים אותו בסוף התקופה. זה משנה את ההחלטה.' }, { h: 'מה קורה אם רוצים לצאת', p: 'שואלים מראש מה העמלה על פירעון מוקדם או על החזרת רכב לפני הזמן.' }],
    claims: [], sources: [], readMin: 2 }
];
let ARTS = { list: SAMPLE_ARTICLES, sample: true, updated: '' }, ART_CAT = 'all';

function daysSince(ds) { if (!ds) return 0; const d = new Date(ds + 'T00:00:00'); return Math.max(0, Math.round((Date.now() - d.getTime()) / 864e5)); }
function artDate(a) { return a.sample || !a.date ? 'דוגמה' : dateLabel(daysSince(a.date))[0]; }
function artCat(id) { return ART_CATS.find(c => c.id === id) || ART_CATS[ART_CATS.length - 1]; }
function artPhoto(a) {                          // תצלום אמיתי לכל כתבה: מהכתבה עצמה, ואם אין, תצלום לפי קטגוריה
  if (a.image && a.image.url) return { url: a.image.url, by: a.image.credit || '' };
  const B = CONFIG.buildings, C = CONFIG.cities, pick = { market: C[0], mortgage: B[3], new: B[1], rent: B[2], commercial: C[4], law: B[0], guide: C[2] }[a.category] || C[0];
  return pick && pick.image ? { url: imgURL(pick.image, 800), by: pick.by } : null;
}
function artArt(a, i) {
  const cols = [['var(--mint)', 'var(--brand-3)', 'var(--brand)'], ['var(--sand)', 'var(--mint-3)', 'var(--brand-2)'], ['var(--blue-soft)', 'rgb(var(--blue-rgb) / .5)', 'var(--blue)']];
  const c = cols[ART_CATS.findIndex(x => x.id === a.category) % 3 || 0], r = rng(40 + i * 7); let bars = '';
  for (let k = 0; k < 9; k++) { const h = 20 + r() * 70; bars += `<rect x="${20 + k * 34}" y="${100 - h}" width="22" height="${h}" rx="5" fill="${c[1 + (k % 2)]}" opacity="${.5 + r() * .5}"/>`; }
  const ph = artPhoto(a);
  return `<svg viewBox="0 0 340 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="340" height="100" fill="${c[0]}"/>${bars}</svg>${ph ? `<img class="art-ph" src="${safeUrl(ph.url)}" alt="" loading="lazy" decoding="async">` : ''}`;
}
function renderArticles() {
  const tabs = $('#artTabs'), box = $('#posts'); if (!tabs || !box) return;
  const have = new Set(ARTS.list.map(a => a.category));
  tabs.innerHTML = [{ id: 'all', name: 'הכל', icon: 'ti-layout-grid' }, ...ART_CATS.filter(c => have.has(c.id))].map(c => `<button type="button" role="tab" class="ct" data-artcat="${c.id}" aria-selected="${c.id === ART_CAT}"><i class="ti ${c.icon}"></i>${c.name}</button>`).join('');
  const list = ARTS.list.filter(a => ART_CAT === 'all' || a.category === ART_CAT).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  box.classList.toggle('few', list.length < 3);
  box.innerHTML = (list.length && LANG !== 'he' ? '<p class="a-flag"><i class="ti ti-info-circle"></i>הכתבות באתר כתובות בעברית.</p>' : '') + (list.length ? list.map((a, i) => `<article class="post"><div class="art">${artArt(a, i)}</div>
    <div class="body"><div class="meta"><span class="ccat"><i class="ti ${artCat(a.category).icon}"></i>${artCat(a.category).name}</span><span class="${a.sample ? 'sample' : ''}">${artDate(a)}</span><span>${a.readMin || 3} דקות קריאה</span></div>
    <h3${HE_ONLY}><button type="button" class="post-link" data-art="${escH(a.id)}">${escH(a.title)}</button></h3><p${HE_ONLY}>${escH(a.dek || '')}</p>
    <div class="acts"><span class="vbadge">${vSummary(a)}</span><span class="sp"><button class="act" data-share-art="${escH(a.id)}" data-k="wa" aria-label="שיתוף בוואטסאפ"><i class="ti ti-brand-whatsapp"></i></button><button class="act" data-share-art="${escH(a.id)}" data-k="copy" aria-label="העתקת קישור"><i class="ti ti-link"></i></button></span></div></div></article>`).join('')
    : '<p class="empty">עוד אין כתבות בקטגוריה הזו.</p>');
  const st = $('#artStatus');
  if (ARTS.sample) { st.hidden = false; st.innerHTML = '<i class="ti ti-info-circle"></i>אלה כתבות לדוגמה, כדי להראות איך תיראה התצוגה. כשהמערכת היומית תופעל, כאן יופיעו כתבות אמיתיות עם מקורות.'; }
  else if (ARTS.updated) { st.hidden = false; st.innerHTML = `<i class="ti ti-refresh"></i>עודכן ${dateLabel(daysSince(ARTS.updated.slice(0, 10)))[0]}. הכתבות נכתבות אוטומטית ונבדקות מול מקורות לפני פרסום.`; }
  else st.hidden = true;
}
function vSummary(a) {
  const c = a.claims || []; if (!c.length) return '<i class="ti ti-file-text"></i>ללא נתונים לבדיקה';
  const ok = c.filter(x => x.status === 'confirmed').length, p = c.filter(x => x.status === 'partial').length;
  return `<i class="ti ti-shield-check"></i>${ok === c.length ? 'כל הנתונים אומתו' : `${ok} מתוך ${c.length} נתונים אומתו${p ? `, ${p} חלקית` : ''}`}`;
}
function openArticle(id) {
  const a = ARTS.list.find(x => x.id === id); if (!a) return;
  const cat = artCat(a.category), src = a.sources || [];
  const body = (a.body || []).map(b => typeof b === 'string' ? `<p>${escH(b)}</p>` : `${b.h ? `<h4>${escH(b.h)}</h4>` : ''}<p>${escH(b.p)}</p>`).join('');
  const claims = (a.claims || []).map(c => { const v = VERIFY[c.status] || VERIFY.unverified;
    return `<li class="cl ${v.k}"><span class="chip-v"><i class="ti ${v.i}"></i>${v.t}</span><div><b>${escH(c.text)}</b>${c.note ? `<small>${escH(c.note)}</small>` : ''}${(c.sources || []).length ? `<small>מקורות: ${(c.sources || []).map(n => `<a href="#a-src-${+n + 1}" data-jump>[${+n + 1}]</a>`).join(' ')}</small>` : ''}</div></li>`; }).join('');
  const html = `<h3 id="dlgTitle">${escH(a.title)}</h3>
    <div class="a-meta"><span class="ccat"><i class="ti ${cat.icon}"></i>${cat.name}</span><span class="${a.sample ? 'sample' : ''}">${artDate(a)}</span><span>${a.readMin || 3} דקות קריאה</span></div>
    ${a.sample ? '<p class="a-flag"><i class="ti ti-info-circle"></i>כתבה לדוגמה, כדי להראות את התצוגה. אין להסתמך עליה כייעוץ.</p>' : ''}
    ${LANG !== 'he' ? '<p class="a-flag"><i class="ti ti-info-circle"></i>הכתבות באתר כתובות בעברית.</p>' : ''}<div${HE_ONLY}><p class="a-dek">${escH(a.dek || '')}</p><div class="a-body">${body}</div></div>
    <section class="a-verify"><h4><i class="ti ti-shield-check"></i>מה נבדק בכתבה</h4>${claims ? `<ul>${claims}</ul>` : '<p class="a-none">הכתבה לא כוללת נתונים מספריים שדורשים בדיקה.</p>'}</section>
    ${src.length ? `<section class="a-src"><h4><i class="ti ti-links"></i>מקורות</h4><ol>${src.map((s, n) => `<li id="a-src-${n + 1}"><a href="${safeUrl(s.url)}" target="_blank" rel="noopener noreferrer">${escH(s.title)}</a>${s.publisher ? `<span>${escH(s.publisher)}</span>` : ''}</li>`).join('')}</ol></section>` : ''}
    <p class="a-note">${a.sample ? '' : 'הכתבה נכתבה אוטומטית על בסיס המקורות שלמעלה ונבדקה מולם. '}אין בה ייעוץ השקעות, משפטי או מיסוי. מצאתם טעות? <a href="?open=contact" data-open="contact">כתבו לנו</a> ונתקן.</p>
    <div class="ld-tools"><button class="tl" data-share-art="${escH(a.id)}" data-k="wa"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</button><button class="tl" data-share-art="${escH(a.id)}" data-k="copy"><i class="ti ti-link"></i>העתקת קישור</button><button class="tl" data-print><i class="ti ti-printer"></i>הדפסה</button></div>`;
  openDlg('html', { html, wide: true });
}
async function initArticles() {
  const box = $('#posts'); if (!box) return;
  renderArticles();
  box.addEventListener('error', e => { if (e.target.classList && e.target.classList.contains('art-ph')) e.target.remove(); }, true);
  document.addEventListener('click', e => {
    const t = e.target, tab = t.closest('[data-artcat]'), op = t.closest('[data-art]'), sh = t.closest('[data-share-art]'), jp = t.closest('[data-jump]');
    if (tab) { ART_CAT = tab.dataset.artcat; renderArticles(); }
    if (op) { e.preventDefault(); openArticle(op.dataset.art); }
    if (jp) { e.preventDefault(); const el = $(jp.getAttribute('href'), dlgBody); if (el) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
    if (sh) {
      const a = ARTS.list.find(x => x.id === sh.dataset.shareArt); if (!a) return; const url = location.href.split('#')[0] + '#blog';
      if (sh.dataset.k === 'copy') { navigator.clipboard && navigator.clipboard.writeText(url).then(() => toast('הקישור הועתק'), () => toast('לא הצלחנו להעתיק')); }
      else window.open(`https://wa.me/?text=${encodeURIComponent('NexIL: ' + a.title + ' ' + url)}`, '_blank', 'noopener');
    }
  });
  if (location.protocol === 'file:') return;    // נפתח כקובץ מקומי: אין שרת, נשארות כתבות הדוגמה
  try {                                         // קובץ הכתבות האמיתי. אם אין, נשארות הדוגמאות
    const r = await fetch(CONFIG.articlesUrl + '?v=' + Math.floor(Date.now() / 36e5), { cache: 'no-cache' });
    if (!r.ok) return; const j = await r.json();
    const list = (j.articles || []).filter(a => a && a.id && a.title && Array.isArray(a.body) && a.body.length);
    if (list.length) { ARTS = { list, sample: !!j.sample, updated: j.updated || '' }; ART_CAT = 'all'; renderArticles(); }
  } catch (e) { /* נשארות כתבות הדוגמה */ }
}

/* ---------- עלות רכישה כוללת ---------- */
const TAX = {
  from: '16.1.2024',                                   // דירה יחידה: אומת מול מדריך רשות המסים (gov.il) ו"כל זכות": תקפות 16.1.2024-15.1.2028. דירה נוספת: 8%/10% הוראת שעה, בדוק הארכה אחרי 2.2027.
  single: [[1978745, 0], [2347040, .035], [6055070, .05], [20183565, .08], [Infinity, .10]],
  extra:  [[6055070, .08], [Infinity, .10]],
  vat: .18, appraiser: 2000
};
function taxOn(price, br) { let prev = 0, t = 0; for (const [lim, rate] of br) { if (price > prev) t += (Math.min(price, lim) - prev) * rate; prev = lim; if (price <= lim) break; } return t; }
function initCost() {
  const p = $('#cPrice'); if (!p) return; let type = 'single';
  const bro = $('#cBroker'), broP = $('#cBrokerPct'), law = $('#cLawyer'), lawP = $('#cLawyerPct'), mor = $('#cMortgage');
  function calc() {
    const price = +p.value, vat = 1 + TAX.vat, tax = taxOn(price, TAX[type]);
    const rows = [['מס רכישה', tax]];
    if (law.checked) rows.push([`עורך דין (${lawP.value}% + מע״מ)`, price * (+lawP.value || 0) / 100 * vat]);
    if (bro.checked) rows.push([`תיווך (${broP.value}% + מע״מ)`, price * (+broP.value || 0) / 100 * vat]);
    if (mor.checked) rows.push(['שמאי למשכנתא (הערכה)', TAX.appraiser * vat]);
    const tot = rows.reduce((s, r) => s + r[1], 0);
    $('#cPriceO').textContent = short(price); $('#cTotal').textContent = fmtPrice(Math.round(tot / 100) * 100);
    $('#cKv').innerHTML = rows.map(r => `<div><span>${r[0]}</span><b class="num">${fmtPrice(Math.round(r[1] / 10) * 10)}</b></div>`).join('') + `<div class="tot"><span>מחיר + עלויות</span><b class="num">${short(Math.round(price + tot))}</b></div><div><span>העלויות כאחוז מהמחיר</span><b class="num">${(tot / price * 100).toFixed(1)}%</b></div>`;
    $('#cNote').textContent = `מס הרכישה מחושב לפי המדרגות שנכנסו לתוקף ב-${TAX.from}. ${type === 'extra' ? 'השיעורים לדירה נוספת (8% ו-10%) נקבעו כהוראת שעה, ויש לבדוק אם היא עדיין בתוקף בתאריך הרכישה. ' : ''}לפני החלטה בדקו בסימולטור של רשות המסים. אחוזי עורך הדין והתיווך אפשר לשנות. לא כולל שיפוץ, ריהוט והובלה.`;
  }
  [p, bro, broP, law, lawP, mor].forEach(i => i.addEventListener('input', calc));
  $('#cType').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; type = b.dataset.t; $$('#cType button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); calc(); });
  calc();
}

/* ---------- צ'קליסט ביקור בדירה ---------- */
const CHECK = [
  ['לפני הביקור', ['לבקש נסח טאבו עדכני: בעלות, שעבודים והערות אזהרה', 'לבדוק מחירי עסקאות אמיתיות באותו רחוב', 'לברר שיש היתר בנייה, ובבניין חדש גם טופס 4', 'לשאול על דמי ועד בית, ארנונה וחובות קודמים']],
  ['בתוך הדירה', ['לפתוח את כל הברזים ולבדוק לחץ וניקוז', 'לחפש רטיבות ועובש: פינות, מתחת לחלונות, תקרת חדר הרחצה', 'להפעיל את המזגנים ואת הדוד ולבדוק את לוח החשמל', 'לבדוק חלונות, תריסים ודלתות: נסגרים, נאטמים ואין חריקות', 'לבדוק את הממ״ד: דלת, חלון וגודל אמיתי', 'לעמוד בחלון ולהקשיב לרעש מהרחוב']],
  ['בבניין ובסביבה', ['מעלית וחדר מדרגות במצב תקין', 'חניה: האם רשומה, מקורה ונגישה', 'לחזור בשעה אחרת ביום ולראות איך השכונה נראית', 'זמן הליכה לתחבורה, גן ילדים ובית ספר']],
  ['לפני החתימה', ['עורך דין בודק את החוזה לפני שמשלמים מקדמה', 'מועדי תשלום ופינוי כתובים במפורש', 'רשימה כתובה של מה נשאר בדירה ומה לא', 'חישוב מלא של עלות הרכישה, כולל מסים ושכר טרחה']]
];
function checkState() { try { return JSON.parse(localStorage.getItem('nadlanplus_check') || '{}'); } catch (e) { return {}; } }
function openChecklist() {
  const st = checkState(); let n = 0, tot = 0;
  const groups = CHECK.map(([g, items], gi) => `<fieldset class="chk"><legend>${g}</legend>${items.map((t, ii) => { const k = gi + '-' + ii; tot++; if (st[k]) n++; return `<label><input type="checkbox" data-ck="${k}" ${st[k] ? 'checked' : ''}><span>${t}</span></label>`; }).join('')}</fieldset>`).join('');
  openDlg('html', { wide: true, html: `<h3 id="dlgTitle">צ׳קליסט ביקור בדירה</h3><p style="color:var(--muted)">מסמנים תוך כדי הביקור. הסימונים נשמרים במכשיר שלכם.</p><div class="chk-bar"><span id="ckOut">${n} מתוך ${tot}</span><div class="chk-prog"><i id="ckBar" style="width:${n / tot * 100}%"></i></div></div>${groups}<div class="ld-tools"><button class="tl" data-print><i class="ti ti-printer"></i>הדפסה</button><button class="tl" id="ckReset"><i class="ti ti-refresh"></i>איפוס</button></div>` });
}
document.addEventListener('change', e => {
  const c = e.target.closest('[data-ck]'); if (!c) return; const st = checkState(); st[c.dataset.ck] = c.checked; try { localStorage.setItem('nadlanplus_check', JSON.stringify(st)); } catch (x) { /* בלי שמירה */ }
  const all = $$('[data-ck]', dlgBody), n = all.filter(i => i.checked).length; $('#ckOut').textContent = `${n} מתוך ${all.length}`; $('#ckBar').style.width = (n / all.length * 100) + '%';
});

/* ---------- נגישות ---------- */
const A11Y = [['big', 'ti-letter-case', 'הגדלת טקסט'], ['bigger', 'ti-zoom-in', 'הגדלה נוספת'], ['contrast', 'ti-contrast-2', 'ניגודיות גבוהה'], ['links', 'ti-link', 'הדגשת קישורים'], ['still', 'ti-player-pause', 'עצירת אנימציות']];
function initA11y() {
  let st = {}; try { st = JSON.parse(localStorage.getItem('nadlanplus_a11y') || '{}'); } catch (e) { /* ברירת מחדל */ }
  const root = document.documentElement, box = document.createElement('div'); box.className = 'a11y'; box.id = 'a11y';
  box.innerHTML = `<button type="button" class="a11y-fab" aria-expanded="false" aria-controls="a11yList" aria-label="תפריט נגישות"><i class="ti ti-accessible"></i></button><div class="a11y-list" id="a11yList" role="group" aria-label="התאמות נגישות">${A11Y.map(([k, i, t]) => `<button type="button" data-a11y="${k}" aria-pressed="false"><i class="ti ${i}"></i>${t}</button>`).join('')}<button type="button" data-a11y="reset"><i class="ti ti-refresh"></i>איפוס</button><a href="?doc=access" data-legal="access">הצהרת נגישות</a>${npVer() ? `<span class="a11y-ver" translate="no">v ${npVer().slice(0, 7)}</span>` : ''}</div>`;
  document.body.appendChild(box);
  function apply() {
    A11Y.forEach(([k]) => { root.classList.toggle('a11y-' + k, !!st[k]); const b = $(`[data-a11y="${k}"]`, box); if (b) b.setAttribute('aria-pressed', String(!!st[k])); });
    if (st.still) { clearInterval(initCities.t); if (window.__phHero) clearInterval(window.__phHero.timer); }
    try { localStorage.setItem('nadlanplus_a11y', JSON.stringify(st)); } catch (e) { /* בלי שמירה */ }
  }
  const fab = $('.a11y-fab', box);
  fab.addEventListener('click', () => { const o = box.classList.toggle('open'); fab.setAttribute('aria-expanded', String(o)); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-a11y]'); if (!b) return; if (b.dataset.a11y === 'reset') st = {}; else st[b.dataset.a11y] = !st[b.dataset.a11y]; apply(); });
  document.addEventListener('click', e => { if (!box.contains(e.target)) { box.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { box.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); } });
  apply();
}

/* ---------- חיפוש קולי ---------- */
function initVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('#micBtn'); if (!SR || !b) return; b.hidden = false; let rec = null;
  b.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = { he: 'he-IL', en: 'en-US', ar: 'ar-IL' }[LANG]; rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = e => { const q = $('#q'); q.value = e.results[0][0].transcript.replace(/[.,!?]+$/, ''); q.dispatchEvent(new Event('input', { bubbles: true })); q.focus(); };
    rec.onerror = () => toast('לא הצלחנו לשמוע. נסו שוב או הקלידו.');
    rec.onend = () => { rec = null; b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); };
    b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); try { rec.start(); } catch (e) { rec = null; b.classList.remove('on'); }
  });
}

/* ---------- שיתוף בוואטסאפ והדפסה מדף נכס ---------- */
function initV3() {
  initCost(); initA11y(); initVoice();
  const cl = $('#openChecklist'); if (cl) cl.addEventListener('click', openChecklist);
  document.addEventListener('click', e => {
    const t = e.target, wa = t.closest('[data-wa]'), pr = t.closest('[data-print]'), rs = t.closest('#ckReset');
    if (wa) { const l = LISTINGS.find(x => x.id === wa.dataset.wa); if (l) window.open('https://wa.me/?text=' + encodeURIComponent(`${l.street}, ${l.city}, ${money(l)} (נכס לדוגמה ב-NexIL) ${location.href.split('#')[0]}`), '_blank', 'noopener'); }
    if (pr) window.print();
    if (rs) { try { localStorage.removeItem('nadlanplus_check'); } catch (x) { /* ללא שמירה */ } openChecklist(); }
  });
}
