/* ===== חבילה 3ב: תפריט תחתון שנעלם בגלילה למטה וחוזר בגלילה למעלה (16.12.2026) ===== */
(() => {
  let lastY = window.scrollY, acc = 0, ticking = false;
  const set = hide => document.body.classList.toggle('mb-hide', hide);
  function onScroll() {
    ticking = false;
    const y = window.scrollY, d = y - lastY; lastY = y;
    if (y < 80) { acc = 0; set(false); return; }                 // בראש העמוד — תמיד מוצג
    acc = (Math.sign(d) === Math.sign(acc)) ? acc + d : d;        // צוברים תנועה באותו כיוון
    if (acc > 24) set(true); else if (acc < -16) set(false);
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('hashchange', () => set(false));
  document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('.mbar')) set(false); });
})();
