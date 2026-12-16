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

/* ===== חבילה 3ג: תפריט "עוד" בראש האתר ===== */
(() => {
  const box = $('#navMore'); if (!box) return; const btn = $('.nav-more-btn', box);
  const set = o => { box.classList.toggle('open', o); btn.setAttribute('aria-expanded', String(o)); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(!box.classList.contains('open')); });
  document.addEventListener('click', e => { if (!box.contains(e.target) || e.target.closest('.nav-more-list a, .nav-more-list button')) set(false); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) { set(false); btn.focus(); } });
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) set(false); });
})();
