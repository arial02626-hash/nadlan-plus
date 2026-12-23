/* ===== התפריט התחתון בטלפון — כמו בפייסבוק ואינסטגרם (אריאל 20.12.2026): נעלם בגלילה למטה, חוזר מיד בגלילה למעלה, וגם בראש העמוד ובסופו.
   קודם (חבילה 3ב) באייפון הוא חזר רק בסוף העמוד: פריימים בלי תנועה (0 פיקסלים) איפסו את המונה, ורק קפיצת הגומי בסוף נראתה כמו גלילה למעלה.
   --mbar-h = כל הגובה שהסרגל הצף תופס מתחתית המסך (סרגל, רווח, אזור הבית באייפון וכפתור הפרסום הבולט) — ממנו המרווח בסוף העמוד, כפתור הנגישות, סרגל ההשוואה וההודעות.
   מוסתר גם כשהמקלדת פתוחה בשדה טקסט, כדי שלא יכסה את מה שמקלידים. ===== */
(() => {
  const bar = $('.mbar'); if (!bar || !IS_APP) return;   // באתר בדפדפן אין סרגל תחתון — רק באפליקציה (אריאל 20.12.2026)
  const root = document.documentElement, body = document.body, vv = window.visualViewport;
  // הסרגל צף (חבילה 17): הגובה שהוא תופס = הסרגל + הרווח מתחתיו + מה שבולט למעלה מכפתור הפרסום
  const pub = $('.mb-pub-ic', bar);
  const setH = () => {
    const h = bar.offsetHeight; if (!h) return;
    const up = pub ? Math.max(0, bar.getBoundingClientRect().top - pub.getBoundingClientRect().top) : 0;
    root.style.setProperty('--mbar-h', Math.ceil(h + up + (parseFloat(getComputedStyle(bar).bottom) || 0)) + 'px');
  };
  if (window.ResizeObserver) new ResizeObserver(setH).observe(bar, { box: 'border-box' });
  window.addEventListener('resize', setH);   // סיבוב המסך משנה את אזור הבית (ריפוד) — לא תמיד מדווח ב-ResizeObserver
  setH();
  // גלילה, כמו בפייסבוק: 30px למטה מהנקודה הכי גבוהה מאז שהסרגל הופיע → מסתתר; 6px למעלה מהנקודה הכי נמוכה מאז שהוסתר → חוזר.
  // משווים לנקודת ייחוס ולא סוכמים צעדים, כך שתזוזות קטנות הפוכות (רעד של האצבע, תמונה שנטענת מעל) לא מאפסות.
  // קפיצה של יותר מ-300px בבת אחת (שחזור המיקום בפתיחה, קישור פנימי) לא משנה את המצב.
  let hidden = false, last = Math.max(0, window.scrollY), ref = last, ticking = false, resync = null;
  const hide = h => { hidden = h; body.classList.toggle('mb-hide', h); };
  const show = () => { last = ref = Math.max(0, window.scrollY); hide(false); };
  const onScroll = () => {
    ticking = false;
    const max = Math.max(0, root.scrollHeight - window.innerHeight);
    const y = Math.min(Math.max(window.scrollY, 0), max), prev = last, jump = Math.abs(y - prev) > 300;   // בלי קפיצת הגומי של אייפון מעבר לקצוות
    last = y;
    if (resync && body.classList.contains('mb-typing')) resync();   // המקלדת נסגרה בלי שהשדה איבד פוקוס — בודקים שוב בגלילה
    if (y < 60 || y > max - 4) { ref = y; if (hidden) hide(false); return; }   // בראש העמוד ובסופו — מוצג
    // קפיצה של 300px+ בפריים אחד: למטה — לא משנים (שחזור מיקום, קישור); למעלה — מציגים (הקפצה מהירה במצב חיסכון בסוללה, 30 פריימים בשנייה)
    if (jump) { ref = y; if (hidden && y < prev) hide(false); return; }
    if (hidden) { if (y > ref) ref = y; else if (ref - y > 6) { ref = y; hide(false); } }
    else if (y < ref) ref = y;
    else if (y - ref > 30) { ref = y; hide(true); }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('hashchange', show);
  document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('.mbar')) show(); });   // ניווט במקלדת
  if (!vv) return;
  const TEXT = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=color]):not([type=image]),textarea,[contenteditable]:not([contenteditable=false])';
  // המקלדת פתוחה = המסך הנראה קטן ב-150px+ מהגובה הרגיל. הגובה הרגיל נמדד כשלא מקלידים, כי בדפדפנים
  // שמקטינים את כל הדף כשהמקלדת נפתחת (אנדרואיד בתוך פייסבוק/אינסטגרם) גם innerHeight קטן.
  let base = 0, bw = 0;
  const sync = () => {
    const a = document.activeElement;
    const typing = !!(a && a !== body && a.matches && a.matches(TEXT));
    const h = vv.height * vv.scale;   // בזום בלבד הערך לא משתנה
    if (window.innerWidth !== bw) { bw = window.innerWidth; base = h; }   // סיבוב מסך — מודדים מחדש
    if (!typing) base = Math.max(base, h);
    const kb = Math.max(base, window.innerHeight) - h > 150;
    body.classList.toggle('mb-typing', typing && kb);
  };
  resync = sync;
  vv.addEventListener('resize', sync);
  document.addEventListener('focusin', sync);
  document.addEventListener('focusout', () => setTimeout(sync, 0));
  sync();
})();

/* ===== חבילה 3ג: תפריט "עוד" בראש האתר ===== */
(() => {
  const box = $('#navMore'); if (!box) return; const btn = $('.nav-more-btn', box);
  const set = o => { box.classList.toggle('open', o); btn.setAttribute('aria-expanded', String(o)); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(!box.classList.contains('open')); });
  document.addEventListener('click', e => { if (!box.contains(e.target) || e.target.closest('.nav-more-list a, .nav-more-list button')) set(false); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) { set(false); btn.focus(); } });
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) set(false); });
})();

/* ===== 20.12.2026: הכותרת תמיד נכנסת בשורה אחת (style.css: nav-tight / nav-fold במחשב, hdr-s0 / s1 / s2 בטלפון — מצטברים) =====
   בודקים בלי הצמצום ומחליטים באותו פריים (ResizeObserver רץ לפני הציור), כך שלא רואים קפיצה.
   כשתפריט ☰ פתוח או נסגר לא נוגעים בו — בודקים שוב רק אחרי שאנימציית הסגירה נגמרה (מהסקירה: אחרת הסגירה קפצה בלי אנימציה). */
(() => {
  const hdr = $('.hdr'), nav = $('#nav'); if (!hdr || !nav || !window.ResizeObserver) return;
  const root = document.documentElement, small = matchMedia('(max-width:1180px)');
  const PH = ['hdr-s0', 'hdr-s1', 'hdr-s2'];
  let pending = false, closing = 0;
  const over = () => {
    const r = hdr.getBoundingClientRect();
    return [...hdr.children].some(e => { if (getComputedStyle(e).position === 'fixed') return false; const b = e.getBoundingClientRect(); return b.width > 0 && (b.left < r.left - 1 || b.right > r.right + 1); });
  };
  const step = (a, b) => { if (over()) { root.classList.add(a); if (over()) root.classList.replace(a, b); } };
  const fit = () => {
    if (nav.classList.contains('open') || closing) { pending = true; return; }
    pending = false;
    if (small.matches) {                                            // ☰ כבר מה-CSS; רק כפתורי הכותרת מצטמצמים
      root.classList.remove('nav-tight', 'nav-fold', ...PH);
      for (const c of PH) { if (!over()) break; root.classList.add(c); }
      return;
    }
    root.classList.remove(...PH);
    nav.style.transition = 'none';                                  // בלי אנימציית התפריט בזמן ההחלפה
    root.classList.remove('nav-tight', 'nav-fold'); step('nav-tight', 'nav-fold');
    void nav.offsetWidth; nav.style.transition = '';
  };
  const ro = new ResizeObserver(fit);
  [hdr, nav, $('.hdr-actions', hdr), $('.logo', hdr)].forEach(e => e && ro.observe(e));
  new MutationObserver(() => {
    if (nav.classList.contains('open')) return;
    clearTimeout(closing); closing = setTimeout(() => { closing = 0; if (pending) fit(); }, 450);
  }).observe(nav, { attributes: true, attributeFilter: ['class'] });
})();
