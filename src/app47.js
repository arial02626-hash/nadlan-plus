/* ============ חבילה 4: תמונות וסרטונים חדים, בלי להאט את האתר ============
   תמונה שהועלתה מ-17.12.2026 נשמרת בשלושה גדלים: <שם>_h.webp (1600), _h-800, _h-400.
   במודעה נשמר רק הראשי; את הקטנים מוצאים לפי השם. תמונה ישנה (בלי _h) מוצגת כמו שהיא. */
const PH_RE = /_h\.(webp|jpg)(?=$|[?#])/;
const phUrl = (u, w) => (w >= 1600 || !PH_RE.test(String(u))) ? u : String(u).replace(PH_RE, (_, x) => `_h-${w}.${x}`);
const phAll = u => PH_RE.test(String(u)) ? [u, phUrl(u, 800), phUrl(u, 400), String(u).replace(PH_RE, '_h-800.jpg'), String(u).replace(PH_RE, '_h-400.jpg')].filter((v, i, a) => a.indexOf(v) === i) : [u];
const PH_ERR = ' onerror="this.style.display=\'none\'"';
/* kind: 'main' — התמונה הראשית בדף מודעה (1600, נטענת מיד); 'card' — ברשימה (400 או 800 לפי המסך, נטענת בגלילה) */
function phImg(u, kind, cls) {
  const c = cls ? ` class="${cls}"` : '';
  if (kind === 'main') return `<img${c} src="${escH(u)}" alt="" decoding="async" fetchpriority="high"${PH_ERR}>`;
  const set = PH_RE.test(String(u)) ? ` srcset="${escH(phUrl(u, 400))} 400w, ${escH(phUrl(u, 800))} 800w" sizes="(max-width: 720px) 92vw, 360px"` : '';
  return `<img${c} src="${escH(phUrl(u, 800))}"${set} alt="" loading="lazy" decoding="async"${PH_ERR}>`;
}
/* גלריה בדף נכס: עד עכשיו הוצגה רק התמונה הראשונה */
function phThumbs(list) {
  if (!list || list.length < 2) return '';
  return `<div class="car-gal-th ld-th">${list.map((p, i) => `<button type="button" data-ld-ph="${i}" data-full="${escH(p)}" aria-label="תמונה ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}><img src="${escH(phUrl(p, 400))}" alt="" loading="lazy"></button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ld-ph]'); if (!b) return;
  const box = b.closest('.listing-dlg'), im = box && $('.ld-photo img.lp', box); if (!im) return;
  im.style.display = ''; im.src = b.dataset.full; $$('[data-ld-ph]', box).forEach(x => x.toggleAttribute('aria-current', x === b));
});
/* סרטון במודעה: באיכות המקורית, עם תמונת פתיחה, נטען רק כשלוחצים על הפעלה */
function vidHTML(l) {
  if (!l || !l.video) return '';
  const poster = l.photos && l.photos[0] ? ` poster="${escH(phUrl(l.photos[0], 800))}"` : '';
  return `<figure class="ld-vid"><video src="${escH(l.video)}"${poster} controls playsinline preload="none" aria-label="סרטון של המודעה"></video></figure>`;
}
