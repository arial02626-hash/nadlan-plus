/* ===== חיפוש חופשי חכם + שורת חיפוש קבועה בעמוד הנכסים (אריאל, 9.12.2026) =====
   כותבים במילים רגילות — "4 חדרים בחולון עד 2.5 מיליון עם מרפסת" — והחיפוש מבין: סוג (מכירה/השכרה/מסחרי),
   חדרים, תקציב, שטח, מאפיינים (מרפסת, ממ״ד, חניה…) ומקום. הכול בדפדפן, בלי שירות חיצוני ובלי עלות.
   מילים שלא מתאימות לשום מקום באתר ("שקטה", "יפה") לא מוחקות תוצאות — פשוט לא נלקחות בחשבון. */
const SMART_FEATS = [   // [שם, איך כותבים בחיפוש, איך זה מופיע במודעה (תגיות + תיאור)]
  ['מרפסת', /מרפס/, /מרפס/], ['ממ״ד', /ממ"?ד|מרחב מוגן/, /ממ"?ד|ממ״ד|מרחב מוגן/], ['מעלית', /מעלית/, /מעלית/],
  ['חניה', /חני[יה]|חניות/, /חני[יה]|חניות/], ['חצר / גינה', /חצר|גינה/, /חצר|גינה/], ['משופצת', /משופצ|שיפוץ/, /משופצ|שיפוץ/],
  ['קרוב לים', /(ליד|קרוב ל|נוף ל|מול ה)ה?ים/, /לים|הים/], ['נוף', /נוף/, /נוף/], ['מרוהטת', /מרוהט|ריהוט/, /מרוהט|ריהוט/],
  ['מיזוג', /מזגן|מיזוג/, /מזגן|מיזוג/], ['בניין חדש', /בני?ין חדש|חדשה מקבלן|מקבלן/, /בני?ין חדש|מקבלן/], ['כניסה מיידית', /כניסה מי?ידית|מי?ידי/, /מי?ידית/]
];
const SMART_ALIAS = [[/ת"א|תא(?=\s)|ת״א/g, 'תל אביב'], [/ר"ג/g, 'רמת גן'], [/פ"ת/g, 'פתח תקווה'], [/פתח תקוה/g, 'פתח תקווה'], [/ב"ש/g, 'באר שבע'], [/ראשל"צ|ראשון(?! לציון)/g, 'ראשון לציון'], [/י-ם|ירושליים/g, 'ירושלים']];
const SMART_NUMW = { 'אחד': 1, 'אחת': 1, 'שניים': 2, 'שתיים': 2, 'שני': 2, 'שתי': 2, 'שלוש': 3, 'שלושה': 3, 'ארבע': 4, 'ארבעה': 4, 'חמש': 5, 'חמישה': 5, 'שש': 6, 'שישה': 6 };
const SMART_STOP = new Set(('נדלן נדל"ן דירה דירת דירות בית בתים נכס נכסים יחידה עם של על את אני מחפש מחפשת מחפשים רוצה רוצים צריך צריכה מעוניין מעוניינת ' +
  'באזור אזור ליד קרוב בסביבת בסביבה או גם רק לפחות מעל עד בין מתחת פחות יותר ומעלה כולל בערך כ חדר חדרים חד ש"ח שח שקל שקלים מיליון מליון אלף ' +
  'מטר מטרים מ"ר מר קומה לי לנו למשפחה זוג טובה טוב יפה יפה גדולה גדול קטנה קטן חדשה חדש שקטה שקט מרווחת מרווח למכירה להשכרה מכירה השכרה שכירות ' +
  'לקנות לשכור קנייה בעיר עיר שכונה שכונת ברחוב רחוב והכי הכי מאוד ממש בבקשה תקציב מקסימום מינימום').split(' '));
const smartNorm = s => String(s || '').replace(/[״“”]/g, '"').replace(/[׳‘’]/g, "'").replace(/(\d),(\d{3})/g, '$1$2').replace(/(\d),(\d{3})/g, '$1$2').replace(/\s+/g, ' ').trim();
// מילה עם אות שימוש בהתחלה ("בחולון", "ובתל") — מתאימה גם בלי האות
// מחזיר את הצורה שנמצאה ("בתל" → "תל"), או '' אם לא נמצאה. מילה של 2 אותיות נבדקת כמילה שלמה (לא "גן" בתוך "מגן")
const smartFind = (hay, t) => { const w = x => x.length > 2 ? hay.includes(x) : (' ' + hay + ' ').includes(' ' + x + ' ');
  if (w(t)) return t; if (t.length >= 3 && /^[ובלמהש]/.test(t) && w(t.slice(1))) return t.slice(1); if (t.length >= 4 && /^[ובלמהש]{2}/.test(t) && w(t.slice(2))) return t.slice(2); return ''; };
const smartTokIn = (hay, t) => !!smartFind(hay, t);
const smartHay = l => (l.street + ' ' + l.hood + ' ' + l.city + ' ' + (l.kind || '')).replace(/-/g, ' ');
// סוגי נכסים מטקסט חופשי (אריאל, 10.12.2026): [סוג באתר, איך כותבים, קבוצה h=מגורים c=מסחרי b=עסק]. הספציפי קודם
const SMART_KINDS = [
  ['מגרש מסחרי', /מגרש\s+מסחרי/, 'c'], ['קרקע חקלאית', /קרקע\s+חקלאית/, 'c'], ['בניין משרדים', /בני?ין\s+משרדים/, 'c'], ['אולם תצוגה', /אולם\s+תצוגה/, 'c'],
  ['חלל עבודה משותף', /חלל\s+עבודה|קו-?וורקינג|co-?working/, 'c'], ['מבנה תעשייה', /מבנה\s+תעשי|מפעל|תעשייה/, 'c'], ['לוגיסטיקה', /לוגיסטי|מרלו"ג/, 'c'],
  ['מלון / אירוח', /מלון|צימר|אכסני/, 'c'], ['קליניקה', /קליניק/, 'c'], ['חניון', /חניון/, 'c'],
  ['זכיינות', /זכיינ|פרנצ'?ייז/, 'b'], ['יופי וטיפוח', /מספר[הת]|קוסמטיק|מכון יופי|ציפורניים/, 'b'], ['כושר וספורט', /מכון כושר|חדר כושר|סטודיו (?:ל)?(?:כושר|פילאטיס|יוגה)/, 'b'],
  ['מזון ומשקאות', /מאפי|פיצרי|גלידרי|קיוסק|מכולת/, 'b'], ['אונליין / אינטרנט', /אונליין|אתר אינטרנט|חנות אינטרנטית/, 'b'], ['חינוך וחוגים', /גן ילדים|חוגים|מעון/, 'b'],
  ['מסעדה / בית קפה', /מסעד|בית קפה|בר(?=\s)/, 'b'], ['חנות / קמעונאות', /חנות/, 'b'],
  ['מסעדה / בית קפה', /מסעד|בית קפה/, 'c'], ['משרד', /משרד/, 'c'], ['חנות', /חנות|חנויות/, 'c'], ['מחסן', /מחסן/, 'c'],
  ['דירת גן', /דיר(?:ת|ות)\s+גן/, 'h'], ['גג / פנטהאוז', /פנטהאוז|פנטהאוס|דירת\s+גג|דירות\s+גג/, 'h'], ['טריפלקס', /טריפלקס/, 'h'], ['דופלקס', /דופלקס/, 'h'],
  ['סטודיו / לופט', /סטודיו|לופט/, 'h'], ['יחידת דיור', /יחידת\s+דיור|יח"ד/, 'h'], ['דו משפחתי', /דו[ -]?משפחת/, 'h'],
  ['בית פרטי / קוטג׳', /קוטג'?|בית\s+פרטי|בתים\s+פרטיים|וילה|וילות/, 'h'], ['משק / נחלה', /נחלה|משק(?:\s+חקלאי)?(?=\s)/, 'h'], ['מגרש', /מגרש|קרקע/, 'h'],
  ['דיור מוגן', /דיור\s+מוגן/, 'h'], ['בניין מגורים', /בני?ין\s+(?:מגורים|שלם)/, 'h']
];
let SMART_CACHE = { k: null, v: null };
function smartParse(raw) {
  raw = I18N.toHe(raw);   // חבילה 11: "Haifa 3 rooms" → "חיפה 3 חדרים"
  const key = raw + '|' + LISTINGS.length + '|' + S.mode + '|' + S.sub;
  if (SMART_CACHE.k === key) return SMART_CACHE.v;
  let t = ' ' + smartNorm(raw) + ' ';
  SMART_ALIAS.forEach(([re, to]) => { t = t.replace(re, to); });
  Object.entries(SMART_NUMW).forEach(([w, n]) => { t = t.replace(new RegExp(`(^|\\s)${w}(?=\\s)`, 'g'), `$1${n}`); });
  t = t.replace(/(\d+)\s*וחצי/g, (m, n) => (+n + 0.5) + '');
  const p = { mode: null, sub: null, kind: null, rooms: null, price: null, size: null, feats: [], place: [], said: [] };
  const cut = m => { t = t.replace(m, ' '); };
  // סוג
  const isHome = /דיר|בית|פנטהאוז|דופלקס|גן(?=\s)/.test(t);
  if (/להשכרה|שכירות|לשכור|השכרה/.test(t)) p.mode = 'rent';
  if (/למכירה|לקנות|קנייה|מכירה/.test(t)) p.mode = 'buy';
  if (!isHome && /מסחרי|משרד|חנות|מחסן(?=\s)|מבנה תעשי/.test(t)) { p.sub = p.mode === 'buy' ? 'sale' : p.mode === 'rent' ? 'rent' : S.sub; p.mode = 'commercial'; }   // לא נכתב מכירה/השכרה: מה שנבחר בחלונית
  if (/עסק(?:ים)?\s+למכירה|זכיינות|מכירת עסק/.test(t)) { p.mode = 'business'; p.sub = null; }
  { const bizCtx = p.mode === 'business' || (!p.mode && S.mode === 'business');   // סוג נכס
    const k = SMART_KINDS.find(([, re, g]) => (g !== 'b' || bizCtx) && (g !== 'c' || !bizCtx) && re.test(t));
    if (k) { p.kind = k[0]; t = t.replace(k[1], ' ');
      if (k[2] === 'h' && nonRes(p.mode || S.mode)) p.mode = 'buy';
      if (k[2] === 'c' && p.mode !== 'commercial') { p.sub = p.mode === 'buy' ? 'sale' : p.mode === 'rent' ? 'rent' : S.sub; p.mode = 'commercial'; } } }
  if (!p.mode && isHome && nonRes(S.mode)) p.mode = 'buy';   // "דירה" אחרי חיפוש מסחרי — חוזרים למגורים
  // חדרים
  let m = t.match(/(\d+(?:\.5)?)\s*(?:-|עד|או)\s*(\d+(?:\.5)?)\s*(?:חד'|חד(?=\s)|חדרים)/);
  if (m) { p.rooms = [+m[1], +m[2]]; cut(m[0]); }
  else if ((m = t.match(/(\d+(?:\.5)?)\s*(?:חד'|חד(?=\s)|חדרים|חדר(?=\s))/))) { p.rooms = [+m[1], +m[1]]; cut(m[0]); }
  else if ((m = t.match(/דירת\s+(\d(?:\.5)?)(?!\d)/))) { p.rooms = [+m[1], +m[1]]; cut(m[0]); }
  if (p.rooms && !p.mode && nonRes(S.mode)) p.mode = 'buy';   // מספר חדרים = מגורים
  // שטח
  const sz = '(\\d{2,4})\\s*(?:מ"ר|מ\'ר|מטר(?:ים)?|מר(?=\\s))';
  if ((m = t.match(new RegExp('בין\\s*(\\d{2,4})\\s*(?:ל-?|עד)\\s*' + sz)))) { p.size = [+m[1], +m[2]]; cut(m[0]); }
  else if ((m = t.match(new RegExp('(?:עד|מתחת ל-?)\\s*' + sz)))) { p.size = [0, +m[1]]; cut(m[0]); }
  else if ((m = t.match(new RegExp('(מעל|לפחות|מ-)?\\s*' + sz)))) { p.size = [m[1] ? +m[2] : Math.round(+m[2] * 0.9), 0]; cut(m[0]); }   // "100 מ״ר" = בערך (מ-90); "מעל 100" = מ-100
  // תקציב
  const mode = p.mode || S.mode, money = (n, u) => { n = +n; if (/מיליון|מליון|^מ'$|^m$/i.test(u || '')) return n * 1e6; if (/אלף|^k$/i.test(u || '')) return n * 1e3;
    if (n < 30 && (mode === 'buy' || (mode === 'commercial' && p.sub === 'sale'))) return n * 1e6;   // "עד 2.5" בקנייה = מיליון
    return n >= 1000 ? n : null; };
  const num = '(\\d+(?:\\.\\d+)?)\\s*(מיליון|מליון|מ\'|m|אלף|k)?\\s*(?:ש"ח|שח|₪|שקל(?:ים)?)?';
  if ((m = t.match(new RegExp('בין\\s*' + num + '\\s*(?:ל-?|עד)\\s*' + num, 'i')))) {
    const lo = money(m[1], m[2] || m[4]), hi = money(m[3], m[4]); if (lo != null && hi != null) { p.price = [lo, hi]; cut(m[0]); } }
  if (!p.price && (m = t.match(new RegExp('(?:עד|מתחת ל-?|לא יותר מ-?|תקציב(?: של)?|מקסימום)\\s*' + num, 'i')))) { const v = money(m[1], m[2]); if (v != null) { p.price = [0, v]; cut(m[0]); } }
  if (!p.price && (m = t.match(new RegExp('(?:מעל|לפחות|החל מ-?)\\s*' + num, 'i')))) { const v = money(m[1], m[2]); if (v != null) { p.price = [v, 0]; cut(m[0]); } }
  if (!p.price && (m = t.match(/(\d+(?:\.\d+)?)\s*(מיליון|מליון|אלף)/))) { const v = money(m[1], m[2]); if (v != null) { p.price = [0, v]; cut(m[0]); } }
  // מאפיינים
  SMART_FEATS.forEach(f => { const mm = t.match(f[1]); if (mm) { p.feats.push(f); cut(mm[0]); } });
  // מקום: מילים שמופיעות באמת באתר (עיר, שכונה, רחוב). מילה שלא מופיעה בשום מקום — לא נלקחת בחשבון
  const vocab = LISTINGS.map(smartHay).concat(Object.keys(typeof CITY_CENTER !== 'undefined' ? CITY_CENTER : {})).join(' | ').replace(/-/g, ' ');
  t.replace(/[^֐-׿a-zA-Z0-9"' ]/g, ' ').split(' ').filter(Boolean).forEach(w => {
    if (w.length < 2 || SMART_STOP.has(w) || SMART_STOP.has(w.replace(/^[ובלמהש]/, '')) || /^\d+$/.test(w)) return;
    const f = smartFind(vocab, w); if (f) p.place.push(f); else p.said.push(w);
  });
  SMART_CACHE = { k: key, v: p };
  return p;
}
// מחילים את מה שהובן על המסננים (רק מה שנכתב — שאר הבחירות נשארות)
const setRooms = l => { S.rooms = new Set(l); $$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', S.rooms.has(c.dataset.r))); };
// מה שנכתב בטקסט, כערכים של המסננים לפי סוג העסקה הפעיל (גם לחיפושים השמורים, app7)
function smartVals(p) {
  const R = RANGES[rkey()], cl = (v, k) => Math.max(R[k][0], Math.min(R[k][1], v)), rng = k => p[k] && [cl(p[k][0], k), p[k][1] ? cl(p[k][1], k) : R[k][1]];
  const rooms = new Set(), b = r => r <= 2 ? '1' : r >= 5 ? '5' : String(Math.floor(r));
  if (p.rooms && !nonRes(S.mode)) for (let r = p.rooms[0]; r <= p.rooms[1]; r += 0.5) rooms.add(b(r));
  return { kind: p.kind && kindsFor(S.mode).includes(p.kind) ? p.kind : '', rooms: rooms.size ? [...rooms] : null, price: rng('price'), size: rng('size') };
}
function smartApply(p, raw) {
  // מתחילים נקי, ומחזירים רק את מה שהגולש קבע בעצמו בחלונית (S.src = own). מעבר בין מכירה להשכרה מהטקסט שומר חדרים ושטח, לא תקציב
  const same = !!raw && raw === S.q;   // אותו טקסט שוב (שינו משהו בחלונית ולחצו "חיפוש"): מה שהגולש שינה אחרי הטקסט הוא המילה האחרונה
  const change = !same && !!p.mode && (p.mode !== S.mode || (p.mode === 'commercial' && p.sub && p.sub !== S.sub)), homes = !nonRes(S.mode) && !nonRes(p.mode || S.mode);
  const own = k => S.src[k] === 'own' && (!change || (homes && k !== 'price')), was = RANGES[rkey()], keep = { rooms: own('rooms') && [...S.rooms], price: own('price') && S.price, size: own('size') && S.size };
  if (change) {
    if (p.mode === 'commercial' && p.sub) { S.sub = p.sub; $$('#subWrap [data-s]').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === p.sub)); }
    setMode(p.mode);
  } else syncRanges();
  S.src = {}; setRooms(keep.rooms || []); if (keep.rooms) S.src.rooms = 'own';
  [['price', rPrice], ['size', rSize]].forEach(([k, r]) => { const v = keep[k], to = RANGES[rkey()][k]; if (!v) return; S.src[k] = 'own'; r.val(v[0] <= was[k][0] ? to[0] : v[0], v[1] >= was[k][1] ? to[1] : v[1]); });
  const v = smartVals(p);
  if (!same) { S.kind = v.kind; if (typeof fillKindSel === 'function') fillKindSel(); }   // סוג נכס מהחיפוש (או ניקוי)
  if (v.rooms && !(same && keep.rooms)) { S.src.rooms = 'text'; setRooms(v.rooms); }
  [['price', rPrice], ['size', rSize]].forEach(([k, r]) => { if (v[k] && !(same && keep[k])) { S.src[k] = 'text'; r.val(...v[k]); } });
  $$('#q, #q2').forEach(i => { i.value = raw; });
}
const rngTxt = (k, a, b) => {   // טווח במילים. 0 = בלי גבול בצד הזה
  if (k === 'size') return b ? (a ? `${a}–${b} מ״ר` : `עד ${b} מ״ר`) : `החל מ-${a} מ״ר`;
  const u = S.mode === 'buy' || rkey() === 'c_sale' ? 'm' : 'mo', f = v => outFmt(v, 1e15, u); return b ? (a ? `${f(a)}–${f(b)}` : `עד ${f(b)}`) : `החל מ-${f(a)}`;
};
const openRng = (k, v) => { const r = RANGES[rkey()][k]; return [v[0] > r[0] ? v[0] : 0, v[1] < r[1] ? v[1] : 0]; };
function smartChipsHTML(p) {   // תמיד לפי הסינון שפעיל עכשיו, גם כשהגיעו לרשימה מקישור ולא מחיפוש
  const out = [];
  if (p.mode && p.mode === S.mode) out.push(p.mode === 'commercial' ? (S.sub === 'sale' ? 'מסחרי למכירה' : 'מסחרי להשכרה') : { buy: 'למכירה', rent: 'להשכרה', business: 'עסקים למכירה' }[p.mode]);
  if (S.kind) out.push(S.kind);
  if (p.place.length) out.push(p.place.join(' '));
  const txt = k => S.src[k] === 'text' && p[k], rng = k => openRng(k, S[k]);
  const price = txt('price') || (narrowed('price') ? rng('price') : null), size = txt('size') || (narrowed('size') ? rng('size') : null), rooms = S.rooms.size && !nonRes(S.mode), rt = rooms && txt('rooms');
  if (rt) out.push(rt[0] === rt[1] ? `${rt[0]} חדרים` : `${rt[0]}–${rt[1]} חדרים`);
  else if (rooms) out.push($$('#rooms .chip[aria-pressed=true]').map(c => c.textContent.trim()).join(', ') + ' חדרים');
  if (price) out.push(rngTxt('price', ...price));
  if (size) out.push(rngTxt('size', ...size));
  p.feats.forEach(x => out.push(x[0]));
  if (!out.length) return '';
  const own = (rooms && !rt) || (price && !txt('price')) || (size && !txt('size')) || (S.kind && S.kind !== p.kind);   // יש סינון שלא נכתב בטקסט
  return `<span class="sc-lbl"><i class="ti ti-filter"></i>${own ? 'סינון:' : 'הבנו מהחיפוש:'}</span>${out.map(x => `<span class="sc-chip">${escH(x)}</span>`).join('')}<button type="button" class="sc-clear" data-smart-clear><i class="ti ti-x"></i>ניקוי</button>`;
}
function renderSmartChips() {
  const host = $('#smartChips'); if (!host) return;
  const h = smartChipsHTML(smartParse(S.q)); if (host._h !== h) { host._h = h; host.innerHTML = h; }   // נקרא מכל renderAll (app2)
}
function initSmartSearch() {
  const f = $('#listSearch'); if (!f) return;
  f.addEventListener('submit', e => { e.preventDefault(); runSearch($('#q2').value); });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-smart-clear]')) return;
    S.q = ''; S.kind = ''; S.src = {}; $$('#q, #q2').forEach(i => { i.value = ''; }); setRooms([]);
    fillKindSel(); syncRanges(); renderAll();
  });
  $('#q').addEventListener('input', e => { $('#q2').value = e.target.value; });
}
