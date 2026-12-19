/* ===== התפריט התחתון בטלפון — כמו בפייסבוק ואינסטגרם (אריאל 20.12.2026): נעלם בגלילה למטה, חוזר מיד בגלילה למעלה, וגם בראש העמוד ובסופו.
   קודם (חבילה 3ב) באייפון הוא חזר רק בסוף העמוד: פריימים בלי תנועה (0 פיקסלים) איפסו את המונה, ורק קפיצת הגומי בסוף נראתה כמו גלילה למעלה.
   --mbar-h = הגובה האמיתי של הסרגל, כולל אזור הבית באייפון — ממנו המרווח בסוף העמוד, כפתור הנגישות, סרגל ההשוואה וההודעות.
   מוסתר גם כשהמקלדת פתוחה בשדה טקסט, כדי שלא יכסה את מה שמקלידים. ===== */
(() => {
  const bar = $('.mbar'); if (!bar) return;
  const root = document.documentElement, body = document.body, vv = window.visualViewport;
  const setH = () => { const h = bar.offsetHeight; if (h) root.style.setProperty('--mbar-h', h + 'px'); };
  if (window.ResizeObserver) new ResizeObserver(setH).observe(bar, { box: 'border-box' });
  window.addEventListener('resize', setH);   // סיבוב המסך משנה את אזור הבית (ריפוד) — לא תמיד מדווח ב-ResizeObserver
  setH();
  // גלילה: למטה (30px) → מסתתר; למעלה (6px) → חוזר מיד
  const hide = h => body.classList.toggle('mb-hide', h);
  let lastY = Math.max(0, window.scrollY), run = 0, ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = Math.max(0, root.scrollHeight - window.innerHeight);
    const y = Math.min(Math.max(window.scrollY, 0), max), d = y - lastY;   // בלי קפיצת הגומי של אייפון מעבר לקצוות
    lastY = y;
    if (y < 60 || y > max - 4) { run = 0; hide(false); return; }          // בראש העמוד ובסופו — מוצג
    if (!d) return;                                                        // פריים בלי תנועה — לא מאפסים
    run = (d > 0) === (run > 0) ? run + d : d;                             // צוברים תנועה באותו כיוון
    if (run > 30) hide(true); else if (run < -6) hide(false);
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('hashchange', () => { run = 0; hide(false); });
  document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('.mbar')) hide(false); });   // ניווט במקלדת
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
