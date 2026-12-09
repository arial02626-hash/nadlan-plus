/* =====================================================================
   סינון לפי אזור קהילתי (אריאל, 8.12.2026)
   - אפשרות סינון שקטה בתוך "תקציב, גודל וחדרים" — לא מודגשת, בלי תג על כרטיסים או מודעות.
   - הסינון הוא לפי אופי ידוע ומפורסם של היישוב או השכונה בלבד — לא לפי המפרסם ולא לפי הקונה.
     כל מודעה פתוחה לכל אחד, ואסור למפרסם להגביל מי יקנה או ישכור (חוק איסור הפליה במוצרים ובשירותים).
   - הרשימה כללית ולא ממצה. לתיקון/הוספה: עורכים את COMMUNITY כאן. hoods = שכונות בעיר מעורבת.
   ===================================================================== */
const COMMUNITY = {
  haredi: { label: 'קהילה חרדית',
    cities: ['בני ברק', 'ביתר עילית', 'מודיעין עילית', 'אלעד', 'עמנואל', 'רכסים', 'קריית יערים'],
    hoods: { 'בית שמש': ['רמת בית שמש ב', 'רמת בית שמש ג', 'רמת בית שמש ד', 'בית שמש העתיקה - קריה חרדית'],
             'ירושלים': ['גאולה', 'מאה שערים', 'רוממה', 'הר נוף', 'רמות', 'רמת שלמה', 'קריית צאנז', 'סנהדריה', 'עזרת תורה'] } },
  dati: { label: 'קהילה דתית-לאומית',
    cities: ['שילה', 'עלי', 'בית אל', 'עופרה', 'קדומים', 'קריית ארבע', 'הר ברכה', 'אלון שבות', 'נווה צוף'],
    hoods: {} },
  arab: { label: 'חברה ערבית',
    cities: ['נצרת', 'אום אל-פחם', 'רהט', 'סח׳נין', 'טייבה', 'טירה', 'כפר קאסם', 'באקה אל-גרבייה', 'שפרעם', 'טמרה'],
    hoods: { 'תל אביב-יפו': ['יפו', 'עג׳מי', 'יפו ד'], 'חיפה': ['ואדי ניסנאס', 'חליסה', 'כבאביר', 'עבאס'],
             'לוד': [], 'רמלה': [], 'עכו': [] } }   // רשימה ריקה = עיר מעורבת: כל העיר נכללת
};
// מרכזי ערים, כדי שאפשר יהיה לפרסם שם מודעה (מיקום משוער על המפה)
const COMMUNITY_CENTERS = {
  'בני ברק': [32.0807, 34.8338], 'ביתר עילית': [31.6996, 35.1178], 'מודיעין עילית': [31.9327, 35.042], 'אלעד': [32.0522, 34.951], 'בית שמש': [31.747, 34.9881],
  'עמנואל': [32.161, 35.135], 'רכסים': [32.749, 35.099], 'קריית יערים': [31.803, 35.103], 'שילה': [32.053, 35.292], 'עלי': [32.064, 35.27], 'בית אל': [31.944, 35.224],
  'עופרה': [31.956, 35.261], 'קדומים': [32.212, 35.159], 'קריית ארבע': [31.529, 35.121], 'הר ברכה': [32.188, 35.269], 'אלון שבות': [31.655, 35.125], 'נווה צוף': [32.009, 35.123],
  'נצרת': [32.6996, 35.3035], 'אום אל-פחם': [32.519, 35.153], 'רהט': [31.393, 34.754], 'סח׳נין': [32.864, 35.297], 'טייבה': [32.266, 35.008], 'טירה': [32.234, 34.95],
  'כפר קאסם': [32.115, 34.976], 'באקה אל-גרבייה': [32.418, 35.042], 'שפרעם': [32.805, 35.17], 'טמרה': [32.853, 35.198], 'לוד': [31.951, 34.888], 'רמלה': [31.929, 34.873], 'עכו': [32.928, 35.082]
};
Object.keys(COMMUNITY_CENTERS).forEach(c => { if (!CITY_CENTER[c]) CITY_CENTER[c] = COMMUNITY_CENTERS[c]; });

const commNorm = s => String(s || '').replace(/[׳'"״\-–]/g, ' ').replace(/\s+/g, ' ').trim();
function inCommunity(l, k) {
  const C = COMMUNITY[k]; if (!C) return true;
  const city = commNorm(l.city), hood = commNorm(l.hood);
  if (C.cities.some(c => commNorm(c) === city)) return true;
  const e = Object.entries(C.hoods).find(([c]) => commNorm(c) === city); if (!e) return false;
  return !e[1].length || e[1].some(h => hood && (hood.includes(commNorm(h)) || commNorm(h).includes(hood)));
}
function initCommunity() {
  const wrap = $('#roomsWrap'); if (!wrap || $('#commWrap')) return;
  wrap.insertAdjacentHTML('afterend', `<div class="full comm-wrap" id="commWrap"><label class="lbl" for="commSel"><span>אזור קהילתי</span></label>
    <select id="commSel"><option value="">ללא העדפה</option>${Object.entries(COMMUNITY).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('')}</select>
    <small class="comm-note">לפי האופי הידוע של היישוב או השכונה. כל המודעות פתוחות לכל אחד.</small></div>`);
  $('#commSel').addEventListener('change', e => { S.comm = e.target.value || null; S.limit = 6; renderAll(true); });
}

/* ===== רשת ביטחון: פעולה שנכשלה (רשת / הרשאה) לא משאירה את הגולש בלי תגובה ===== */
if (!HTMLFormElement.prototype.requestSubmit) HTMLFormElement.prototype.requestSubmit = function () {   // ספארי ישן (iOS 15)
  const b = document.createElement('button'); b.type = 'submit'; b.hidden = true; this.appendChild(b); b.click(); b.remove();
};
let lastErrToast = 0, lastAct = 0;
addEventListener('click', () => { lastAct = Date.now(); }, true); addEventListener('submit', () => { lastAct = Date.now(); }, true);
addEventListener('unhandledrejection', e => {
  console.warn('פעולה נכשלה', e.reason);
  if (Date.now() - lastAct > 8000) return;                       // רק כשהגולש עשה משהו עכשיו (לא שגיאות רקע של ספריות)
  if (Date.now() - lastErrToast < 4000) return; lastErrToast = Date.now();
  toast(navigator.onLine === false ? 'אין חיבור לאינטרנט. נסו שוב כשהחיבור יחזור.' : 'הפעולה לא הצליחה. נסו שוב בעוד רגע.');
  $$('button[disabled]').forEach(b => { if (b.querySelector('.tv-spin')) b.disabled = false; });   // כפתור שנתקע על "שולח…"
});
