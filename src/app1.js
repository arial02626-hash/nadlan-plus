/* =====================================================================
   NexIL — הגדרות שאפשר לשנות בלי להיות מפתח
   ===================================================================== */
const UNS = id => 'https://images.unsplash.com/photo-' + id;   // תמונות חינמיות מ-Unsplash (רישיון Unsplash: שימוש חופשי, כולל מסחרי)
const CONFIG = {
  demoMode: true,        // false = מסתיר את סרגל "גרסת הדגמה" (לכבות רק כשיש נכסים אמיתיים!)
  formEndpoint: '',      // מזהה הטופס מ-Formspree (למשל 'xyzabcd' או https://formspree.io/f/xyzabcd). ריק = מצב הדגמה, שום דבר לא נשלח
  theme: 'bougainvillea',// ערכת הצבעים: bougainvillea (ורד עתיק) / sea (כחול אפור) / sunset (חול) / indigo (לבנדר)
  cityInterval: 7000,    // כל כמה מילישניות מתחלף רקע העיר
  supabase: { url: 'https://lyuyfhlyxaiqfeairjwe.supabase.co', key: 'sb_publishable_PxIKeFP7Bk1JKzxwxP2ANQ_WU0gglT0', google: false },   // google: true אחרי שמפעילים את Google ב-Supabase (supabase/README.md)   // שרת ומסד נתונים: כתובת הפרויקט ו-Publishable key מ-Supabase. ריק = מצב הדגמה (הכול נשמר רק בדפדפן)
  // פרטי המפעיל — מופיעים בתקנון, במדיניות הפרטיות ובהצהרת הנגישות (חובה לפי חוק הגנת הצרכן ותקנות הנגישות). ריק = "יעודכן"
  operator: { name: 'אריאל פרויקטים', id: '318778289', address: '', email: 'nadlanplus777@gmail.com', phone: '' },
  pricing: false,   // false = בלי מחירים ומנויים באתר (אריאל, 9.12.2026: "רק בהמשך"). true = עמוד Pro עם מחירים, "המנוי שלי", נעילת כונס נכסים
  billing: { provider: '', checkoutUrl: '' },   // חברת הסליקה למנויים (אחרי השוואת ההצעות: docs/השוואת_סליקה.md). ריק = אין תשלום עדיין (בהדגמה: תשלום לדוגמה)
  analytics: { provider: '', token: '', code: '' },  // מדידת כניסות בלי עוגיות: 'cloudflare' + token, או 'goatcounter' + code. ריק = כבוי. להפעיל רק באישור, ולעדכן את מדיניות הפרטיות
  articlesUrl: 'data/articles.json', // הקובץ שהמערכת היומית מעדכנת. אם הוא לא קיים, מוצגות כתבות לדוגמה
  // רקע מתחלף של ערים: תצלומים אמיתיים. להחלפה: שנו את ה-image (הדביקו UNS('מזהה-התמונה') או כתובת מלאה)
  // by/handle = שם הצלם והכינוי שלו ב-Unsplash (מוצגים כקרדיט). pos = איזה חלק מהתמונה להציג.
  cities: [   // כל המזהים נבדקו מול עמוד התמונה ב-Unsplash (23.11.2026)
    { name: 'תל אביב',  image: UNS('1528791075103-b149f525eb22'), by: 'Dan Gold',          handle: 'danielcgold',    pos: '50% 60%' },
    { name: 'ירושלים',  image: UNS('1614517453351-6c1522fc7a56'), by: 'Raimond Klavins',   handle: 'raimondklavins', pos: '50% 50%' },
    { name: 'חיפה',     image: UNS('1712431729425-f8b2603596a6'), by: 'BehindTheTmuna',    handle: 'behindthetmuna', pos: '50% 50%' },
    { name: 'תל אביב מהים', image: UNS('1652636142954-93119fd21a10'), by: 'Levi Meir Clancy', handle: 'levimeirclancy', pos: '50% 55%' },
    { name: 'תל אביב',  image: UNS('1598087494863-3efcaa241680'), by: 'Shai Pal',          handle: 'shaipal',        pos: '50% 60%' }
  ],
  buildings: [
    { name: 'מגדל מגורים',            image: UNS('1652550118231-3476f5bbe564'), by: 'Levi Meir Clancy', handle: 'levimeirclancy' },
    { name: 'בנייני מגורים',          image: UNS('1605751976085-f6588c6e7db7'), by: 'Guy Tsror',        handle: 'guyts' },
    { name: 'מגדל זכוכית ודקלים',     image: UNS('1670600483696-164eea4972c2'), by: 'Micah Camper',     handle: 'm_camper' }
  ]
};
// צילומי נכסים להמחשה (Unsplash, רישיון חופשי). כל המזהים נבדקו מול עמוד התמונה
const LISTING_PHOTOS = ['1760894492960-5b0a2da0676d', '1675667329644-c57d573f4fa0', '1743349544985-bce683b316cd', '1652550118231-3476f5bbe564',
  '1665249934445-1de680641f50', '1605751976085-f6588c6e7db7', '1746517757473-7c88850e539b'].map(UNS);   // מגדל המשרדים הוצא: לא מתאים לדירות
// עוד צילומים להמחשה מ-Unsplash (רישיון חופשי), נטענו ונבדקו בעין 2.12.2026 — צילום אחר לכל נכס, בלי חזרות
const LISTING_PHOTOS_MORE = ['1784853879843-f3c5aacf2569', '1760235674447-fe0cc115b697', '1545324418-cc1a3fa10c00', '1775733924031-521cd86c69cc', '1624204386084-dd8c05e32226', '1762172453959-38ab954a7aa4',
  '1780653503232-8d0bb70550bb', '1612637968894-660373e23b03', '1757524503555-b62633f47670', '1759691555393-60cd5355d840', '1763827513396-5917fc6c84f3', '1773578978637-c9771e7a9913',
  '1484154218962-a197022b5858', '1622372738946-62e02505feb3', '1556911220-bff31c812dba', '1512918728675-ed5a9ecdebfd'].map(UNS);
const COMMERCIAL_PHOTOS = ['1758448500688-3ababa93fd67', '1768836180167-6d4a25c421b2', '1765371514743-45bd8e6c0a28', '1479839672679-a46483c0e7c8', '1531973576160-7125cd663d86', '1515263487990-61b07816b324'].map(UNS);
const listingPhoto = l => {   // לפי מקום הנכס בקבוצה שלו (מגורים / מסחרי): יציב, וכל נכס מקבל צילום משלו
  const com = nonRes(l.mode), pool = com ? COMMERCIAL_PHOTOS : LISTING_PHOTOS.concat(LISTING_PHOTOS_MORE);
  const i = LISTINGS.filter(x => nonRes(x.mode) === com).indexOf(l);
  return pool[Math.max(0, i) % pool.length];
};
const UTM = '?utm_source=nadlan_plus&utm_medium=referral';
const imgURL = (base, w, q = 70) => `${base}${base.includes('?') ? '&' : '?'}auto=format&fit=crop&w=${w}&q=${q}`;
const imgSet = (base, ws = [800, 1400, 2200]) => ws.map(w => imgURL(base, w) + ' ' + w + 'w').join(', ');
const creditHTML = c => `צילום: <a href="https://unsplash.com/@${c.handle}${UTM}" target="_blank" rel="noopener">${c.by}</a> ב-<a href="https://unsplash.com/${UTM}" target="_blank" rel="noopener">Unsplash</a>`;

/* ---------- כלים ---------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = new Intl.NumberFormat(LOCALE);   // חבילה 11: מספרים לפי השפה (LOCALE ב-app0.js)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* חבילה 3ג: פונקציה אחת למחיר בכל האתר — 2,850,000 ₪ / 2.85 מיליון ₪. עטוף בבידוד RTL (U+2067…U+2069) כדי שיוצג נכון גם בתוך .num */
// באנגלית: ₪2,850,000 / ₪2.85M (בבידוד LTR). בערבית: כמו בעברית, עם "مليون"
function fmtPrice(n) { const v = nf.format(Math.round(+n || 0)); return LANG === 'en' ? '\u2066₪' + v + '\u2069' : '\u2067' + v + '\u00a0₪\u2069'; }
function short(n) {
  if (!(n >= 1e6)) return fmtPrice(n);
  const m = (n / 1e6).toFixed(2).replace(/\.?0+$/, '');
  return LANG === 'en' ? '\u2066₪' + m + 'M\u2069' : '\u2067' + m + (LANG === 'ar' ? ' مليون' : ' מיליון') + '\u00a0₪\u2069';
}
function pctTxt(v, signed) { const x = +v || 0; return '\u2066' + (signed && x > 0 ? '+' : '') + x + '%\u2069'; }   // 34% ולא %34
function whereTxt(l) { return escH(l.hood && l.hood !== l.city ? l.hood + ', ' + l.city : l.city); }   // בלי "תל אביב, תל אביב" כשאין שכונה
function money(l) { return l.unit === 'month' ? fmtPrice(l.price) : short(l.price); }
function toast(msg) { const t = $('#toast'), d = $$('dialog[open]').pop() || document.body; if (t.parentNode !== d) d.appendChild(t); t.textContent = msg;   /* above an open window */ t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200); }
/* כלל תאריך חכם: 0-3 ימים "עלה היום/לפני X ימים", 4-14 "עודכן השבוע", 15+ "עודכן החודש" */
function dateLabel(d) {
  if (d <= 0) return ['עלה היום', 1];
  if (d === 1) return ['לפני יום', 1];
  if (d === 2) return ['לפני יומיים', 1];
  if (d === 3) return ['לפני 3 ימים', 1];
  if (d <= 14) return ['עודכן השבוע', 0];
  return ['עודכן החודש', 0];
}

/* ---------- נתוני הדגמה ---------- */
// premium: 1 = מודעת פרימיום (מנוי בתשלום). מסומנת "פרימיום · מקודם" ומוצגת ראשונה — חובה לסמן תוכן ממומן
const LISTINGS = [
  // למכירה
  { id: 'b1', mode: 'buy', street: 'רחוב פלורנטין 14', hood: 'פלורנטין', city: 'תל אביב-יפו', price: 2850000, rooms: 3, sqm: 72, floor: 3, days: 0, tags: ['מעלית', 'משופץ', 'ממ״ד'], match: 94, lat: 32.0575, lng: 34.7700, demand: 88, deal: -6, drop: 4 },
  { id: 'b2', premium: 1, mode: 'buy', street: 'רחוב שבזי 21', hood: 'נווה צדק', city: 'תל אביב-יפו', price: 6400000, rooms: 4, sqm: 105, floor: 2, days: 1, tags: ['מרפסת', 'חניה'], match: 81, lat: 32.0608, lng: 34.7648, demand: 79, deal: 3 },
  { id: 'b3', mode: 'buy', street: 'רחוב ארלוזורוב 88', hood: 'הצפון הישן', city: 'תל אביב-יפו', price: 4950000, rooms: 4, sqm: 98, floor: 4, days: 2, tags: ['מעלית', 'ממ״ד', 'בניין חדש'], match: 89, lat: 32.0900, lng: 34.7790, demand: 92, deal: -4 },
  { id: 'b4', mode: 'buy', street: 'רחוב איינשטיין 40', hood: 'רמת אביב', city: 'תל אביב-יפו', price: 5800000, rooms: 5, sqm: 130, floor: 6, days: 5, tags: ['מעלית', 'נוף', 'חניה'], match: 77, lat: 32.1133, lng: 34.7915, demand: 64, deal: 1 },
  { id: 'b5', mode: 'buy', street: 'רחוב ז׳בוטינסקי 56', hood: 'הבורסה', city: 'רמת גן', price: 2450000, rooms: 3, sqm: 78, floor: 5, days: 9, tags: ['מעלית', 'ממ״ד'], match: 91, lat: 32.0840, lng: 34.8030, demand: 71, deal: -8, drop: 3 },
  { id: 'b6', mode: 'buy', kind: 'דירת גן', street: 'רחוב כצנלסון 19', hood: 'גבעתיים', city: 'גבעתיים', price: 3600000, rooms: 4, sqm: 100, floor: 1, days: 20, tags: ['חצר', 'משופץ'], match: 86, lat: 32.0710, lng: 34.8100, demand: 58, deal: -2, drop: 5 },
  { id: 'b7', premium: 1, mode: 'buy', kind: 'גג / פנטהאוז', street: 'רחוב המעפילים 7', hood: 'הרצליה פיתוח', city: 'הרצליה', price: 7200000, rooms: 5, sqm: 150, floor: 8, days: 3, tags: ['נוף לים', 'חניה', 'בניין חדש'], match: 72, lat: 32.1650, lng: 34.8000, demand: 83, deal: 5 },
  { id: 'b8', mode: 'buy', street: 'רחוב בלפור 33', hood: 'מרכז', city: 'בת ים', price: 2050000, rooms: 3, sqm: 70, floor: 2, days: 1, tags: ['קרוב לים', 'משופץ'], match: 83, lat: 32.0170, lng: 34.7500, demand: 52, deal: -9 },
  { id: 'b9', mode: 'buy', street: 'רחוב סוקולוב 12', hood: 'מרכז', city: 'חולון', price: 2750000, rooms: 4, sqm: 95, floor: 3, days: 12, tags: ['מעלית', 'ממ״ד'], match: 88, lat: 32.0110, lng: 34.7745, demand: 49, deal: -5 },
  { id: 'b10', mode: 'buy', kind: 'בית פרטי / קוטג׳', street: 'רחוב הנרקיס 4', hood: 'נווה עמל', city: 'הרצליה', price: 6900000, rooms: 6, sqm: 210, days: 6, tags: ['חצר', 'חניה', 'ממ״ד'], match: 79, lat: 32.1700, lng: 34.8420, demand: 66, deal: -3 },
  { id: 'b11', mode: 'buy', kind: 'דו משפחתי', street: 'רחוב הדקל 11', hood: 'נאות אפקה', city: 'חולון', price: 4300000, rooms: 5, sqm: 170, days: 11, tags: ['חצר', 'מרפסת'], match: 74, lat: 32.0200, lng: 34.7900, demand: 55, deal: -1 },
  // להשכרה
  { id: 'r1', mode: 'rent', unit: 'month', street: 'רחוב שינקין 32', hood: 'לב העיר', city: 'תל אביב-יפו', price: 7800, rooms: 3, sqm: 65, floor: 2, days: 0, tags: ['מרוהטת חלקית', 'מזגן', 'כניסה מיידית'], match: 92, lat: 32.0634, lng: 34.7716, demand: 90, deal: -3 },
  { id: 'r2', premium: 1, mode: 'rent', unit: 'month', street: 'שדרות רוטשילד 41', hood: 'לב העיר', city: 'תל אביב-יפו', price: 11500, rooms: 3, sqm: 85, floor: 4, days: 2, tags: ['מעלית', 'מרפסת'], match: 80, lat: 32.0646, lng: 34.7745, demand: 95, deal: 4 },
  { id: 'r3', mode: 'rent', unit: 'month', street: 'רחוב דיזנגוף 150', hood: 'לב העיר', city: 'תל אביב-יפו', price: 6400, rooms: 2, sqm: 50, floor: 3, days: 7, tags: ['משופצת', 'מזגן'], match: 87, lat: 32.0794, lng: 34.7740, demand: 84, deal: -5 },
  { id: 'r4', mode: 'rent', unit: 'month', street: 'רחוב הרואה 9', hood: 'הבורסה', city: 'רמת גן', price: 8900, rooms: 4, sqm: 100, floor: 7, days: 1, tags: ['ממ״ד', 'חניה', 'מעלית'], match: 85, lat: 32.0840, lng: 34.8030, demand: 68, deal: -2 },
  { id: 'r5', mode: 'rent', unit: 'month', street: 'רחוב פינס 5', hood: 'נווה צדק', city: 'תל אביב-יפו', price: 10200, rooms: 3, sqm: 70, floor: 1, days: 16, tags: ['חצר', 'מעוצבת'], match: 76, lat: 32.0608, lng: 34.7648, demand: 77, deal: 6 },
  { id: 'r6', mode: 'rent', unit: 'month', street: 'רחוב ויצמן 22', hood: 'גבעתיים', city: 'גבעתיים', price: 6900, rooms: 3, sqm: 80, floor: 2, days: 4, tags: ['ממ״ד', 'מרפסת'], match: 90, lat: 32.0710, lng: 34.8100, demand: 55, deal: -7 },
  { id: 'r7', mode: 'rent', unit: 'month', street: 'רחוב וולפסון 8', hood: 'פלורנטין', city: 'תל אביב-יפו', price: 5900, rooms: 2, sqm: 48, floor: 3, days: 0, tags: ['מרוהטת', 'כניסה מיידית'], match: 88, lat: 32.0560, lng: 34.7716, demand: 86, deal: -4 },
  // עסקים למכירה (דוגמה)
  { id: 'bz1', mode: 'business', kind: 'מסעדה / בית קפה', street: 'רחוב אבן גבירול 70', hood: 'לב העיר', city: 'תל אביב-יפו', price: 780000, sqm: 90, days: 2, tags: ['ציוד מלא', 'רישיון עסק', 'פעיל 6 שנים'], lat: 32.0820, lng: 34.7815, demand: 70, deal: 0 },
  { id: 'bz2', mode: 'business', kind: 'יופי וטיפוח', street: 'רחוב ביאליק 30', hood: 'מרכז', city: 'רמת גן', price: 240000, sqm: 55, days: 5, tags: ['קהל לקוחות קבוע', 'שכירות נמוכה'], lat: 32.0830, lng: 34.8140, demand: 52, deal: 0 },
  { id: 'bz3', mode: 'business', kind: 'זכיינות', street: 'רחוב סוקולוב 40', hood: 'מרכז', city: 'הרצליה', price: 1150000, sqm: 120, days: 9, tags: ['זכיינות ארצית', 'הדרכה מהרשת'], lat: 32.1640, lng: 34.8450, demand: 61, deal: 0 },
  // מסחרי — השכרה
  { id: 'cr1', premium: 1, mode: 'commercial', sub: 'rent', unit: 'month', kind: 'משרד', street: 'שדרות רוטשילד 22', hood: 'לב העיר', city: 'תל אביב-יפו', price: 18500, sqm: 120, floor: 5, days: 0, tags: ['מיזוג מרכזי', 'חניה', 'מעלית'], match: 90, lat: 32.0640, lng: 34.7738, demand: 80, deal: -3 },
  { id: 'cr2', mode: 'commercial', sub: 'rent', unit: 'month', kind: 'משרד', street: 'רחוב אבא הלל 3', hood: 'הבורסה', city: 'רמת גן', price: 12900, sqm: 85, floor: 11, days: 3, tags: ['מעלית', 'נוף'], match: 84, lat: 32.0828, lng: 34.8046, demand: 66, deal: -6 },
  { id: 'cr3', mode: 'commercial', sub: 'rent', unit: 'month', kind: 'חנות', street: 'רחוב דיזנגוף 90', hood: 'לב העיר', city: 'תל אביב-יפו', price: 24000, sqm: 60, floor: 0, days: 8, tags: ['חזית לרחוב', 'מדרכה רחבה'], match: 78, lat: 32.0788, lng: 34.7735, demand: 91, deal: 4 },
  { id: 'cr4', mode: 'commercial', sub: 'rent', unit: 'month', kind: 'מחסן', street: 'אזור התעשייה', hood: 'חולון', city: 'חולון', price: 31000, sqm: 450, floor: 0, days: 15, tags: ['רמפת העמסה', 'גובה 7 מ׳'], match: 82, lat: 32.0140, lng: 34.7800, demand: 45, deal: -8 },
  // מסחרי — מכירה
  { id: 'cs1', mode: 'commercial', sub: 'sale', kind: 'משרד', street: 'רחוב המדע 5', hood: 'הרצליה פיתוח', city: 'הרצליה', price: 5900000, sqm: 200, floor: 4, days: 4, tags: ['חניות', 'מיזוג מרכזי'], match: 79, lat: 32.1640, lng: 34.8030, demand: 61, deal: 2 },
  { id: 'cs2', mode: 'commercial', sub: 'sale', kind: 'חנות', street: 'רחוב יפת 60', hood: 'יפו', city: 'תל אביב-יפו', price: 3100000, sqm: 75, floor: 0, days: 10, tags: ['חזית רחבה', 'תיירות'], match: 83, lat: 32.0510, lng: 34.7500, demand: 74, deal: -5 }
];
const RANGES = {
  buy:    { price: [0, 8e6, 50000],  size: [30, 250, 5] },
  rent:   { price: [0, 20000, 250],  size: [20, 200, 5] },
  c_rent: { price: [0, 40000, 500],  size: [20, 500, 10] },
  c_sale: { price: [0, 10e6, 100000], size: [20, 500, 10] },
  biz:    { price: [0, 5e6, 25000],   size: [0, 500, 10] }
};
/* סוגי נכסים (אריאל, 10.12.2026): מגורים, מסחרי ועסקים למכירה. מודעה ישנה בלי סוג = "דירה" (מגורים) / "אחר" */
const HOME_KINDS = ['דירה', 'דירת גן', 'גג / פנטהאוז', 'דופלקס', 'טריפלקס', 'סטודיו / לופט', 'יחידת דיור', 'בית פרטי / קוטג׳', 'דו משפחתי', 'משק / נחלה', 'מגרש', 'דיור מוגן', 'בניין מגורים', 'יחידת נופש', 'מרתף', 'משק עזר', 'קבוצת רכישה', 'מחסן', 'חניה', 'כללי'];
const COM_KINDS = ['משרד', 'חנות', 'מחסן', 'אולם תצוגה', 'קליניקה', 'מבנה תעשייה', 'לוגיסטיקה', 'חלל עבודה משותף', 'מסעדה / בית קפה', 'מגרש מסחרי', 'חניון', 'בניין משרדים', 'מלון / אירוח', 'קרקע חקלאית', 'אחר'];
const BIZ_KINDS = ['מסעדה / בית קפה', 'חנות / קמעונאות', 'מזון ומשקאות', 'יופי וטיפוח', 'כושר וספורט', 'שירותים ומשרד', 'תעשייה וייצור', 'הסעות ותחבורה', 'חינוך וחוגים', 'אונליין / אינטרנט', 'זכיינות', 'אחר'];
const NO_ROOMS = ['מגרש', 'מחסן', 'חניה'], NO_FLOOR = ['בית פרטי / קוטג׳', 'דו משפחתי', 'משק / נחלה', 'משק עזר', 'מגרש', 'בניין מגורים', 'חניה'];
const nonRes = m => m === 'commercial' || m === 'business';
const kindsFor = m => m === 'commercial' ? COM_KINDS : m === 'business' ? BIZ_KINDS : HOME_KINDS;
const kindOf = l => l.kind || (nonRes(l.mode) ? 'אחר' : 'דירה');
const PLACES = [
  { t: 'city', n: 'תל אביב-יפו', s: 'עיר', c: 1840 }, { t: 'city', n: 'רמת גן', s: 'עיר', c: 640 },
  { t: 'city', n: 'גבעתיים', s: 'עיר', c: 310 }, { t: 'city', n: 'הרצליה', s: 'עיר', c: 420 },
  { t: 'city', n: 'חולון', s: 'עיר', c: 380 }, { t: 'city', n: 'בת ים', s: 'עיר', c: 290 },
  { t: 'city', n: 'ירושלים', s: 'עיר', c: 1260 }, { t: 'city', n: 'חיפה', s: 'עיר', c: 970 },
  { t: 'hood', n: 'פלורנטין', s: 'שכונה, תל אביב-יפו', c: 212 }, { t: 'hood', n: 'נווה צדק', s: 'שכונה, תל אביב-יפו', c: 96 },
  { t: 'hood', n: 'הצפון הישן', s: 'שכונה, תל אביב-יפו', c: 301 }, { t: 'hood', n: 'רמת אביב', s: 'שכונה, תל אביב-יפו', c: 158 },
  { t: 'hood', n: 'לב העיר', s: 'שכונה, תל אביב-יפו', c: 244 }, { t: 'hood', n: 'הבורסה', s: 'שכונה, רמת גן', c: 87 },
  { t: 'street', n: 'שינקין', s: 'רחוב, תל אביב-יפו', c: 48 }, { t: 'street', n: 'רוטשילד', s: 'רחוב, תל אביב-יפו', c: 63 },
  { t: 'street', n: 'דיזנגוף', s: 'רחוב, תל אביב-יפו', c: 77 }, { t: 'street', n: 'ארלוזורוב', s: 'רחוב, תל אביב-יפו', c: 52 }
];
const ICON = { city: 'ti-building-community', hood: 'ti-map-pin', street: 'ti-road', agent: 'ti-building-store', prj: 'ti-building-skyscraper' };

/* ---------- מצב ---------- */
const S = { commute: null, mode: 'buy', sub: 'rent', kind: '', q: '', price: null, size: null, rooms: new Set(), src: {}, layer: 'price', area: null, fav: new Set(), sort: 'new', limit: 6, favOnly: false, cmp: [] };
const rkey = () => S.mode === 'commercial' ? 'c_' + S.sub : S.mode === 'business' ? 'biz' : S.mode;
function filtered() {
  const R = RANGES[rkey()];
  const [pl, ph] = S.price || [R.price[0], R.price[1]];
  const [sl, sh] = S.size || [R.size[0], R.size[1]];
  const sp = S.q.trim() ? smartParse(S.q) : null, toks = sp ? sp.place : [], feats = sp ? sp.feats : [];   // חיפוש חופשי חכם (app33)
  const bucket = r => r <= 2 ? '1' : r >= 5 ? '5' : String(Math.floor(r));
  return LISTINGS.filter(l => {
    if (l.mode !== S.mode) return false;
    if (S.mode === 'commercial' && l.sub !== S.sub) return false;
    if (S.kind && kindOf(l) !== S.kind) return false;
    if (toks.length) { const hay = smartHay(l); if (!toks.every(t => smartTokIn(hay, t.replace(/-/g, ' ')))) return false; }
    if (feats.length) { const txt = (l.tags || []).join(' ') + ' ' + (l.description || ''); if (!feats.every(f => f[2].test(txt))) return false; }
    if (l.price < pl || (ph < R.price[1] && l.price > ph)) return false;
    if (l.sqm && ((sl > R.size[0] && l.sqm < sl) || (sh < R.size[1] && l.sqm > sh))) return false;   // מודעה בלי שטח / קטנה מהמינימום בסרגל — לא נעלמת
    if (!nonRes(S.mode) && S.rooms.size && !S.rooms.has(bucket(l.rooms))) return false;
    if (S.area && !S.area.contains([l.lat, l.lng])) return false;
    if (S.commute && commuteMin(l) > S.commute.max) return false;
    if (S.comm && !inCommunity(l, S.comm)) return false;
    if (typeof advHomeOk === 'function' && !advHomeOk(l)) return false;   // סינון מתקדם (app34)
    return true;
  });
}

/* ---------- רקע ערים מתחלף (ציורי פסטל) ---------- */
function blocks(r, o) {
  let x = o.x0 ?? -20, out = '';
  while (x < (o.x1 ?? 1460)) {
    const w = o.wMin + r() * (o.wMax - o.wMin), h = o.hMin + r() * (o.hMax - o.hMin), base = o.base ? o.base(x) : 430;
    out += `<rect x="${x.toFixed(0)}" y="${(base - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3"/>`;
    x += w + 2 + r() * (o.gap ?? 8);
  }
  return `<g fill="${o.fill}" opacity="${o.op}">${out}</g>`;
}
function citySVG(i) {
  const r = rng(101 + i * 17), pid = 'cw' + (citySVG.n = (citySVG.n || 0) + 1), win = `<pattern id="${pid}" width="14" height="16" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="6" height="7" rx="1.5" fill="#fff" opacity=".55"/></pattern>`;
  let g = '';
  if (i === 0) { // תל אביב — מגדלים + מגדלי עזריאלי
    g += blocks(r, { hMin: 90, hMax: 210, wMin: 38, wMax: 78, fill: 'var(--mint-2)', op: .7 });
    g += blocks(r, { hMin: 120, hMax: 290, wMin: 40, wMax: 84, fill: 'var(--mint-3)', op: .6, gap: 14 });
    g += `<g style="fill:var(--brand-2)" opacity=".5"><rect x="930" y="110" width="74" height="320" rx="37"/><rect x="1020" y="150" width="78" height="280" rx="4"/><polygon points="1112,430 1112,170 1184,430"/></g>`;
    g += `<g fill="url(#${pid})" opacity=".8"><rect x="1020" y="150" width="78" height="280"/><rect x="930" y="110" width="74" height="320"/></g>`;
    g += blocks(r, { hMin: 50, hMax: 140, wMin: 44, wMax: 90, fill: 'var(--brand-3)', op: .42, gap: 20 });
  } else if (i === 1) { // ירושלים — בתי אבן מדורגים + גשר המיתרים
    g += blocks(r, { hMin: 50, hMax: 130, wMin: 54, wMax: 100, fill: 'var(--stone)', op: .8 });
    g += blocks(r, { hMin: 40, hMax: 100, wMin: 50, wMax: 96, fill: 'var(--sk1)', op: .75, gap: 4 });
    let cren = ''; for (let k = 0; k < 28; k++) cren += `<rect x="${60 + k * 17}" y="316" width="10" height="16"/>`;
    g += `<g style="fill:var(--sk2)" opacity=".85"><rect x="60" y="330" width="476" height="100"/>${cren}</g>`;
    g += `<g style="fill:var(--sk3)" opacity=".85"><rect x="300" y="268" width="60" height="62"/><path d="M296 268a34 34 0 0 1 68 0z"/><rect x="328" y="226" width="4" height="22"/></g>`;
    let cab = ''; for (let k = 0; k <= 9; k++) cab += `<line x1="1030" y1="96" x2="${760 + k * 55}" y2="356"/>`;
    for (let k = 1; k <= 7; k++) cab += `<line x1="1030" y1="96" x2="${1030 + k * 42}" y2="356"/>`;
    g += `<g style="stroke:var(--brand-2)" stroke-width="1.6" opacity=".55">${cab}</g><g style="fill:var(--brand-2)" opacity=".6"><polygon points="1022,430 1038,430 1033,96 1027,96"/><rect x="740" y="354" width="620" height="9" rx="4"/></g>`;
    g += blocks(r, { hMin: 30, hMax: 80, wMin: 56, wMax: 110, fill: 'var(--sk3)', op: .5, gap: 18 });
  } else { // חיפה — הכרמל, מדרגות, כיפה, ים ונמל
    const pts = [[0, 120], [300, 160], [700, 270], [1100, 360], [1460, 395]];
    const slope = x => { for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return 395; };
    g += `<path d="M0 430L0 ${pts[0][1] - 10}L300 ${pts[1][1] - 10}L700 ${pts[2][1] - 10}L1100 ${pts[3][1] - 10}L1460 ${pts[4][1] - 10}L1460 430Z" style="fill:var(--sk1)" opacity=".8"/>`;
    g += blocks(r, { hMin: 40, hMax: 100, wMin: 40, wMax: 78, fill: 'var(--mint-2)', op: .8, gap: 10, base: x => slope(x) + 6 });
    g += blocks(r, { hMin: 24, hMax: 70, wMin: 36, wMax: 70, fill: 'var(--mint-3)', op: .7, gap: 16, base: x => slope(x) + 40 });
    g += `<g style="fill:var(--brand-2)" opacity=".65"><rect x="500" y="${slope(530) - 52}" width="64" height="50"/><path d="M496 ${slope(530) - 52}a36 36 0 0 1 72 0z"/></g>`;
    g += `<rect x="0" y="392" width="1460" height="40" style="fill:var(--blue-soft)" opacity=".9"/><path d="M0 402q40-10 80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`;
    g += `<g style="stroke:var(--brand-2)" stroke-width="5" opacity=".55" fill="none"><path d="M1190 392V300h70M1190 300l-40 40M1330 392V310h70M1330 310l-40 36"/></g>`;
  }
  return `<svg viewBox="0 0 1440 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>${win}</defs><g class="drift">${g}</g></svg>`;
}
function initCities() {
  const host = $('#heroPhotos'), dots = $('#cityDots'), nameEl = $('#cityName'), credEl = $('#heroCredit');
  const items = CONFIG.cities, els = [];
  function load(i) {                         // טוען תמונה רק כשצריך. אם נכשל, נשאר הציור כרקע
    const c = items[i], el = els[i]; if (!c.image || el.dataset.loaded) return;
    if (!host.offsetParent || viewOf(location.hash.slice(1)) !== 'home') { if (!load.wait) { load.wait = 1; addEventListener('hashchange', () => setTimeout(() => { if (host.offsetParent) { load(cur); load((cur + 1) % items.length); } }, 60)); } return; }   // חבילה 4: לא טוענים את תמונות הרקע כשדף הבית לא מוצג
    el.dataset.loaded = '1';
    const img = new Image(); img.alt = ''; img.decoding = 'async'; img.sizes = '100vw'; img.srcset = imgSet(c.image); img.src = imgURL(c.image, 1400);
    img.style.objectPosition = c.pos || '50% 50%';
    if (i === 0) img.fetchPriority = 'high';
    img.addEventListener('load', () => el.classList.add('ready')); img.addEventListener('error', () => el.classList.add('fail'));
    el.prepend(img);
  }
  items.forEach((c, i) => {
    const d = document.createElement('div'); d.className = 'city' + (i === 0 ? ' on' : ''); d.innerHTML = citySVG([0, 1, 2, 0, 0][i] || 0);
    host.appendChild(d); els.push(d);
    const b = document.createElement('button'); b.setAttribute('aria-label', c.name); b.type = 'button';
    b.addEventListener('click', () => { show(i); clearInterval(initCities.t); });
    dots.appendChild(b);
  });
  let cur = 0;
  function show(i) {
    cur = i; load(i); load((i + 1) % items.length);
    els.forEach((el, k) => el.classList.toggle('on', k === i));
    $$('button', dots).forEach((b, k) => b.setAttribute('aria-current', k === i));
    nameEl.textContent = items[i].name; credEl.innerHTML = items[i].by ? creditHTML(items[i]) : '';
  }
  show(0);
  if (!reduce) initCities.t = setInterval(() => show((cur + 1) % items.length), CONFIG.cityInterval);
}

/* ---------- חיפוש: לשוניות, השלמה אוטומטית, מחוונים ---------- */
function dualRange(host, onChange) {
  host.innerHTML = '<div class="track"><div class="fill"></div></div><input type="range" aria-label="מינימום"><input type="range" aria-label="מקסימום">';
  const [a, b] = $$('input', host), fill = $('.fill', host);
  function paint(fire = true) {
    const lo = Math.min(+a.value, +b.value), hi = Math.max(+a.value, +b.value), p = v => (v - a.min) / (a.max - a.min) * 100;
    fill.style.insetInlineStart = p(lo) + '%'; fill.style.insetInlineEnd = (100 - p(hi)) + '%';
    if (fire) onChange(lo, hi);
  }
  a.addEventListener('input', () => paint()); b.addEventListener('input', () => paint());
  return { set(min, max, step) { for (const i of [a, b]) { i.min = min; i.max = max; i.step = step; } a.value = min; b.value = max; paint(); },
    val(lo, hi) { a.value = lo; b.value = hi; paint(); } };   // חיפוש חופשי (app33) קובע ערכים
}
let rPrice, rSize;
function outFmt(v, max, unit) { return v >= max ? 'ללא הגבלה' : (unit === 'm' ? short(v) : unit === 'mo' ? fmtPrice(v) : nf.format(v)); }
function syncRanges() {
  const R = RANGES[rkey()], unit = S.mode === 'buy' || rkey() === 'c_sale' || rkey() === 'biz' ? 'm' : 'mo';
  S.price = null; S.size = null;
  rPrice.set(...R.price); rSize.set(...R.size);
  $('#priceLbl').textContent = unit === 'm' ? 'תקציב (עד)' : 'שכירות חודשית (עד)';
  $('#roomsWrap').style.display = nonRes(S.mode) ? 'none' : '';
  $('#subWrap').style.display = S.mode === 'commercial' ? '' : 'none';
}
function initSearch() {
  const tabs = $('#modeTabs'), pill = $('#tabPill');
  pill.style.left = '0';
  function movePill() {
    const b = $(`button[data-mode="${S.mode}"]`, tabs); if (!b) return;
    pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`;
    pill.classList.toggle('blue', nonRes(S.mode));
  }
  initSearch.movePill = movePill;
  tabs.addEventListener('click', e => {   // הלשוניות בתוך חלונית הסינון: מה שכבר הוקלד בשדה החיפוש נשאר
    const b = e.target.closest('button[data-mode]'); if (!b) return; const v = $('#q').value; setMode(b.dataset.mode); $$('#q, #q2').forEach(i => { i.value = v; });
  });
  window.addEventListener('resize', movePill);
  document.fonts && document.fonts.ready.then(movePill);
  document.addEventListener('np-i18n-ready', movePill);   // חבילה 11: אחרי התרגום הרוחב של הלשוניות משתנה

  // תת-בחירה למסחרי
  const sub = document.createElement('div'); sub.className = 'full'; sub.id = 'subWrap'; sub.style.display = 'none';
  sub.innerHTML = '<div class="lbl"><span>סוג עסקה</span></div><div class="chips"><button class="chip" type="button" data-s="rent" aria-pressed="true">להשכרה</button><button class="chip" type="button" data-s="sale" aria-pressed="false">למכירה</button></div>';
  $('.adv-inner').appendChild(sub);
  sub.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; S.sub = b.dataset.s; $$('[data-s]', sub).forEach(x => x.setAttribute('aria-pressed', x === b)); S.src = {}; syncRanges(); renderAll(); });

  rPrice = dualRange($('#rPrice'), (lo, hi) => { S.price = [lo, hi]; const R = RANGES[rkey()], u = S.mode === 'buy' || rkey() === 'c_sale' || rkey() === 'biz' ? 'm' : 'mo'; $('#priceOut').innerHTML = `<span class="num">${outFmt(lo, 1e12, u)}</span> – ${hi >= R.price[1] ? 'ללא הגבלה' : `<span class="num">${outFmt(hi, R.price[1], u)}</span>`}`; renderAll(); });
  rSize = dualRange($('#rSize'), (lo, hi) => { S.size = [lo, hi]; const R = RANGES[rkey()]; $('#sizeOut').textContent = lo + ' – ' + outFmt(hi, R.size[1]); renderAll(); });
  $('#rooms').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? S.rooms.add(b.dataset.r) : S.rooms.delete(b.dataset.r); S.src.rooms = 'own'; renderAll(); });
  [['#rPrice', 'price'], ['#rSize', 'size']].forEach(([h, k]) => $(h).addEventListener('input', () => { S.src[k] = 'own'; }, true));   // S.src: הגולש קבע בעצמו (own) או שהגיע מהטקסט (text). חיפוש חדש מאפס רק את מה שהגיע מטקסט (smartApply ב-app33)
  const tg = $('#advToggle'), adv = $('#adv');
  tg.addEventListener('click', () => { const o = adv.classList.toggle('open'); tg.setAttribute('aria-expanded', o); });

  // השלמה אוטומטית
  const q = $('#q'), box = $('#suggest'); let items = [], sel = -1;
  function render(keep) {   // keep: רשימה שהגיעה מאוחר לא מזיזה את מה שכבר נבחר בחיצים
    const was = keep === true && sel >= 0 ? items[sel] : null, moved = !!(was && q.getAttribute('aria-activedescendant'));
    const v = q.value.trim().replace(/-/g, ' ');
    items = (v ? PLACES.filter(p => p.n.replace(/-/g, ' ').includes(v) || p.s.includes(v)) : PLACES.filter(p => [0, 8, 14, 15, 1, 11].includes(PLACES.indexOf(p)))).slice(0, 7);
    if (v && LISTS.cities) { const have = new Set(items.map(p => normHe(p.n))); acMatch(LISTS.cities, v, 7).forEach(c => { if (items.length < 8 && !have.has(c.k)) items.push({ t: 'city', n: c.v, s: 'יישוב' }); }); }   // כל היישובים (app48)
    if (v.length > 1) items.push(...findBiz(q.value));   // מתווכים, סוכנויות ופרויקטים לפי שם (חבילה 17, app54)
    const f = items[0], full = f && normHe(f.n) === normHe(q.value), he = smartNorm(I18N.toHe(v)), words = PRJ_Q.test(he) || CAR_Q.test(he) || he.split(' ').every(w => SMART_STOP.has(w));
    sel = v && f && (full || !(words || ['agent', 'prj'].includes(f.t))) ? 0 : -1;   // נבחר מראש רק יישוב או מקום. עסק, פרויקט ומילה כללית ("בית") — רק כשזה השם המלא; אחרת Enter מחפש
    if (was) { const k = items.findIndex(p => p.t === was.t && p.n === was.n); if (k >= 0) sel = k; }
    if (!items.length) { box.innerHTML = '<li class="foot" role="option" aria-selected="false">לא מצאנו התאמה — אפשר לחפש בכל זאת בטקסט חופשי</li>'; }
    else box.innerHTML = items.map((p, i) => `<li role="option" id="sg${i}" data-i="${i}" aria-selected="${i === sel}"><span class="ico"><i class="ti ${ICON[p.t]}"></i></span><span class="t"${UC(p.own)}>${escH(p.n)}<small>${escH(p.s)}</small></span>${p.c != null ? `<span class="cnt">${nf.format(p.c)} נכסים</span>` : ''}</li>`).join('') + (items.some(p => p.c != null) ? '<li class="foot" role="presentation">מספרי הנכסים להמחשה בלבד</li>' : '');
    box.classList.add('show'); q.setAttribute('aria-expanded', 'true');
    if (moved && sel >= 0) q.setAttribute('aria-activedescendant', 'sg' + sel); else q.removeAttribute('aria-activedescendant');
  }
  function hide() { box.classList.remove('show'); q.setAttribute('aria-expanded', 'false'); }
  function mark() { $$('li[data-i]', box).forEach((li, i) => li.setAttribute('aria-selected', i === sel)); q.setAttribute('aria-activedescendant', sel >= 0 ? 'sg' + sel : ''); }
  function pick(i) {
    const p = items[i]; if (!p) return; hide();
    if (p.t === 'agent' || p.t === 'prj') { q.value = ''; q.blur(); if (p.t === 'agent') openAgency(p.slug); else openProjectPage(p.id); return; }
    q.value = p.n; runSearch();
  }
  const loadBiz = () => bizIndex().then(() => { if (q.value.trim().length > 1 && box.classList.contains('show')) render(true); });
  q.addEventListener('input', () => { render(); if (!BIZ_IDX.p) loadBiz(); });   // גם כשהטקסט הגיע מההקלטה הקולית, בלי פוקוס
  q.addEventListener('focus', () => { render(); loadBiz(); loadList('cities').then(() => { if (q.value.trim() && box.classList.contains('show')) render(true); }); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!box.classList.contains('show')) render(); sel = Math.min(items.length - 1, sel + 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
    else if (e.key === 'Enter' && box.classList.contains('show') && sel >= 0 && items[sel]) { e.preventDefault(); pick(sel); }
    else if (e.key === 'Escape') hide();
  });
  box.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
  document.addEventListener('click', e => { if (!e.target.closest('.field')) hide(); });
  $('#searchForm').addEventListener('submit', async e => {
    e.preventDefault(); hide();
    // בטלפון: סוגרים את המקלדת כדי שיראו את התוצאות (וגם הסרגל התחתון חוזר — 20.12.2026)
    if (matchMedia('(max-width:720px)').matches && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (!await searchByName(q.value.trim())) runSearch();
  });

  const pop = $('#popular');
  ['שינקין', 'פלורנטין', 'רמת גן', 'הרצליה'].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.addEventListener('click', () => { q.value = n; runSearch(); }); pop.appendChild(b); });
  syncRanges(); fillKindSel();
  $('#kindSel')?.addEventListener('change', e => { S.kind = e.target.value; S.limit = 6; renderAll(); });
}
/* "נכס, עיר או מתווך": טקסט שאינו עיר, נכס או מסנן, אבל מופיע בשם של עסק או פרויקט — לתוצאות במדריך או לפרויקט */
const PRJ_Q = /^ה?פרוי?י?קט(ים)?( ה?חדש(ים)?)?$/;
const CAR_Q = /^((יד שניי?ה|חדש(ים|ות|ה)?|משומש(ים|ות|ת)?|ל?מכירה) )*(אוטו|רכב(ים|י)?|מכוני(ת|ות))( (יד שניי?ה|חדש(ים|ות|ה)?|משומש(ים|ות|ת)?|ל?מכירה))*$/;   // גם "רכב למכירה", used cars
async function searchByName(raw) {
  const he = smartNorm(I18N.toHe(raw));   // גם projects / cars באנגלית ובערבית
  if (PRJ_Q.test(he)) { PRJ.cur = null; goTo('projects'); renderProjects(); return true; }
  if (CAR_Q.test(he)) { goTo('cars'); return true; }
  const p = raw ? smartParse(raw) : null;
  if (!p || !p.said.length || p.mode || p.kind || p.rooms || p.price || p.size || p.feats.length || p.place.length) return false;
  await Promise.race([Promise.all([bizIndex(), loadList('cities')]), new Promise(r => setTimeout(r, 1500))]);
  if (cityKnownName(raw)) return false;   // שם של יישוב: תמיד מודעות, גם כשיש עסק בשם דומה
  const hits = findBiz(raw), a = hits.find(h => h.t === 'agent'); if (!hits.length) return false;
  if (a) { Object.assign(ADIR, { role: a.role === 'dealer' ? 'dealer' : 'broker', tab: 'free', q: raw, mine: false }); $('#dirQ').value = raw; goTo('agents'); }
  else if (hits.length === 1) openProjectPage(hits[0].id); else { PRJ.cur = null; goTo('projects'); renderProjects(); }
  return true;
}
const narrowed = k => { const v = S[k], R = RANGES[rkey()][k]; return !!v && (v[0] > R[0] || v[1] < R[1]); };
function searchMark() {   // הסוג והסינון הפעילים נראים בדף הבית גם כשחלונית הסינון סגורה
  $$('.qchip[data-mode]').forEach(c => { if (c.dataset.mode === S.mode) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
  const tg = $('#advToggle'), on = S.mode !== 'buy' || (S.rooms.size > 0 && !nonRes(S.mode)) || narrowed('price') || narrowed('size'); if (!tg || tg.classList.contains('on') === on) return;
  tg.classList.toggle('on', on); tg.setAttribute('aria-label', on ? 'סינון פעיל: סוג עסקה, תקציב, גודל וחדרים' : 'סינון: סוג עסקה, תקציב, גודל וחדרים');
}
function fillKindSel() {   // סינון לפי סוג נכס — הרשימה לפי מגורים / מסחרי / עסקים
  const s = $('#kindSel'); if (!s) return;
  s.innerHTML = `<option value="">${S.mode === 'business' ? 'כל סוגי העסקים' : 'כל סוגי הנכסים'}</option>` + kindsFor(S.mode).map(k => `<option${S.kind === k ? ' selected' : ''}>${k}</option>`).join('');
}
function runSearch(text) {   // text: משורת החיפוש בעמוד הנכסים (#q2); בלי — משורת החיפוש הראשית (#q)
  const raw = text != null ? text : $('#q').value;
  if (typeof smartApply === 'function') smartApply(smartParse(raw), raw);   // מבין סוג, חדרים, תקציב, שטח ומאפיינים מהטקסט
  S.q = raw; S.area = null; resetAreaUI(); renderAll();
  const n = filtered().length;
  toast(n === 1 ? 'נמצא נכס אחד מתאים' : n ? `נמצאו ${n} נכסים מתאימים` : 'לא נמצאו נכסים — נסו להרחיב את החיפוש');
  goTo('listings');   // שורת החיפוש נשארת מעל התוצאות
}
function setMode(m, scroll) {
  if (!RANGES[m === 'commercial' ? 'c_' + S.sub : m === 'business' ? 'biz' : m]) return;
  S.mode = m; S.kind = ''; S.q = ''; S.limit = 6; S.rooms.clear(); S.src = {}; S.area = null; $('#q').value = ''; if ($('#q2')) $('#q2').value = ''; if (typeof HADV !== 'undefined') { HADV.ppsqm = 0; syncAdvBtn('home'); $('#advHost-home') && ($('#advHost-home').hidden = true); }
  $$('#rooms .chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
  $$('#modeTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === m));
  $$('#modeChips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  initSearch.movePill(); syncRanges(); fillKindSel(); resetAreaUI(); renderAll(true);
  $('#listLead').textContent = m === 'buy' ? 'דירות שהתווספו לאחרונה, עם אחוז התאמה לחיפוש שלך.' : m === 'rent' ? 'דירות להשכרה שהתווספו לאחרונה, עם אחוז התאמה לחיפוש שלך.' : m === 'business' ? 'עסקים פעילים למכירה — מסעדות, חנויות, זכיינות ועוד.' : 'משרדים, חנויות, מחסנים ומבני תעשייה — להשכרה ולמכירה.';
}
