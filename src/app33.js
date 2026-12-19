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
const SMART_STOP = new Set(('דירה דירת דירות בית בתים נכס נכסים יחידה עם של על את אני מחפש מחפשת מחפשים רוצה רוצים צריך צריכה מעוניין מעוניינת ' +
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
  const key = raw + '|' + LISTINGS.length + '|' + S.mode;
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
  if (!isHome && /מסחרי|משרד|חנות|מחסן(?=\s)|מבנה תעשי/.test(t)) { p.sub = p.mode === 'buy' ? 'sale' : 'rent'; p.mode = 'commercial'; }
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
function smartApply(p, raw) {
  if (p.mode && (p.mode !== S.mode || (p.mode === 'commercial' && p.sub && p.sub !== S.sub))) {
    if (p.mode === 'commercial' && p.sub) { S.sub = p.sub; $$('#subWrap [data-s]').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === p.sub)); }
    setMode(p.mode);
  } else { S.rooms.clear(); $$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', 'false')); syncRanges(); }
  S.kind = p.kind && kindsFor(S.mode).includes(p.kind) ? p.kind : ''; if (typeof fillKindSel === 'function') fillKindSel();   // סוג נכס מהחיפוש (או ניקוי)   // חיפוש חדש = מתחילים נקי (בלי תקציב/חדרים מהחיפוש הקודם)
  if (p.rooms && !nonRes(S.mode)) {
    const b = r => r <= 2 ? '1' : r >= 5 ? '5' : String(Math.floor(r)); S.rooms.clear();
    for (let r = p.rooms[0]; r <= p.rooms[1]; r += 0.5) S.rooms.add(b(r));
    $$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', S.rooms.has(c.dataset.r)));
  }
  const R = RANGES[rkey()], clamp = (v, i) => Math.max(R[i][0], Math.min(R[i][1], v));
  if (p.price) rPrice.val(clamp(p.price[0], 'price'), p.price[1] ? clamp(p.price[1], 'price') : R.price[1]);
  if (p.size) rSize.val(clamp(p.size[0], 'size'), p.size[1] ? clamp(p.size[1], 'size') : R.size[1]);
  $$('#q, #q2').forEach(i => { i.value = raw; });
}
function smartChipsHTML(p) {
  const out = [], R = RANGES[rkey()], u = S.mode === 'buy' || rkey() === 'c_sale' ? 'm' : 'mo', f = v => outFmt(v, 1e15, u);
  if (p.mode) out.push(p.mode === 'commercial' ? (p.sub === 'sale' ? 'מסחרי למכירה' : 'מסחרי להשכרה') : { buy: 'למכירה', rent: 'להשכרה', business: 'עסקים למכירה' }[p.mode]);
  if (p.kind) out.push(p.kind);
  if (p.place.length) out.push(p.place.join(' '));
  if (p.rooms) out.push(p.rooms[0] === p.rooms[1] ? `${p.rooms[0]} חדרים` : `${p.rooms[0]}–${p.rooms[1]} חדרים`);
  if (p.price) out.push(p.price[1] ? (p.price[0] ? `${f(p.price[0])}–${f(p.price[1])}` : `עד ${f(p.price[1])}`) : `מ-${f(p.price[0])}`);
  if (p.size) out.push(p.size[1] ? (p.size[0] ? `${p.size[0]}–${p.size[1]} מ״ר` : `עד ${p.size[1]} מ״ר`) : `מ-${p.size[0]} מ״ר`);
  p.feats.forEach(x => out.push(x[0]));
  if (!out.length) return '';
  return `<span class="sc-lbl"><i class="ti ti-filter"></i>הבנו מהחיפוש:</span>${out.map(x => `<span class="sc-chip">${escH(x)}</span>`).join('')}<button type="button" class="sc-clear" data-smart-clear><i class="ti ti-x"></i>ניקוי</button>`;
}
function renderSmartChips() {
  const host = $('#smartChips'); if (!host) return;
  host.innerHTML = S.q.trim() ? smartChipsHTML(smartParse(S.q)) : '';
}
function initSmartSearch() {
  const f = $('#listSearch'); if (!f) return;
  f.addEventListener('submit', e => { e.preventDefault(); runSearch($('#q2').value); });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-smart-clear]')) return;
    S.q = ''; $$('#q, #q2').forEach(i => { i.value = ''; }); S.rooms.clear(); $$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
    syncRanges(); renderAll(); renderSmartChips();
  });
  $('#q').addEventListener('input', e => { $('#q2').value = e.target.value; });
}
