/* =====================================================================
   ערכות צבעים (בורר צבע צף + שמירה בדפדפן)
   ===================================================================== */
const THEMES = [
  { id: 'bougainvillea', name: 'ורד עתיק', c: '#9B5470', c2: '#E2B47C' },
  { id: 'sea',           name: 'כחול אפור', c: '#44658C', c2: '#DDB273' },
  { id: 'sunset',        name: 'חול',      c: '#956850', c2: '#DFB46D' },
  { id: 'indigo',        name: 'לבנדר',    c: '#5F5A8A', c2: '#DDB574' }
];
function favIcon(c, c2) {
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 40'><rect x='3' y='23' width='9' height='15' rx='3' fill='${c2}'/><rect x='15' y='14' width='9' height='24' rx='3' fill='${c}' opacity='.72'/><rect x='27' y='5' width='9' height='33' rx='3' fill='${c}'/></svg>`);
}
function applyTheme(id, save) {
  const t = THEMES.find(x => x.id === id) || THEMES[0];
  document.documentElement.dataset.theme = t.id;
  const m = $('meta[name=theme-color]'); if (m) m.content = t.c;
  const ic = $('link[rel=icon]'); if (ic) ic.href = favIcon(t.c, t.c2);
  if (save) { try { localStorage.setItem('nadlanplus_theme', t.id); } catch (e) { /* בלי שמירה */ } }
  $$('#themePicker [data-theme-id]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeId === t.id)));
  window.dispatchEvent(new CustomEvent('themechange'));
}
function initTheme() {
  let id = CONFIG.theme;
  try { id = localStorage.getItem('nadlanplus_theme') || id; } catch (e) { /* ברירת מחדל */ }
  if (CONFIG.themePicker) {
    const box = document.createElement('div'); box.className = 'theme-picker'; box.id = 'themePicker';
    box.innerHTML = `<button type="button" class="tp-toggle" aria-expanded="false" aria-controls="tpList" aria-label="החלפת צבעי האתר"><i class="ti ti-palette"></i></button>
      <div class="tp-list" id="tpList" role="group" aria-label="ערכות צבעים">${THEMES.map(t => `<button type="button" data-theme-id="${t.id}" aria-pressed="false" aria-label="${t.name}" title="${t.name}"><span style="background:linear-gradient(135deg,${t.c} 55%,${t.c2} 56%)"></span><em>${t.name}</em></button>`).join('')}</div>`;
    document.body.appendChild(box);
    const tg = $('.tp-toggle', box);
    tg.addEventListener('click', () => { const o = box.classList.toggle('open'); tg.setAttribute('aria-expanded', String(o)); });
    box.addEventListener('click', e => { const b = e.target.closest('[data-theme-id]'); if (b) applyTheme(b.dataset.themeId, true); });
    document.addEventListener('click', e => { if (!box.contains(e.target)) { box.classList.remove('open'); tg.setAttribute('aria-expanded', 'false'); } });
  }
  applyTheme(id, false);
}

/* ----- three.js 0.159 לצופה ה-360° (app9.js), וקריאת משתני צבע ----- */
const THREE_SRC = 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.min.js';
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#ff9ec4';
let THREE_NS = null;
