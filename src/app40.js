/* ===== שלב 3 באפיון (2.md): בדיקת מחיר מהתיאור, מצב משקיע, סיבוב 360° לרכב (אריאל, 11.12.2026) =====
   (1) descCheckHTML — מילים בתיאור ובתגיות (חניה, מרפסת, "דרוש שיפוץ", "ללא מעלית"…) מוצגות כגורמים שמעלים/מורידים מחיר,
       וליד בדיקת המחיר משפט שמחבר ביניהם. איכותני בלבד — בלי אחוזים מומצאים. בלי שירות חיצוני.
   (2) מצב משקיע — כפתור בסרגל הנכסים: ציון הזדמנות 1–100 על הכרטיס (פער מול עסקאות + תשואה משוערת + ירידת מחיר אם ידועה),
       מיון "ציון הזדמנות" ו"רק מתחת לממוצע". הציון הוא חישוב — לא המלצה.
   (3) רכב עם סרטון: "תצוגת סיבוב" — 24 פריימים נחתכים מהסרטון בדפדפן (video + canvas), גוררים לסיבוב, גלגלת/צביטה לזום.
       בלי אחסון נוסף ובלי שינוי במסד הנתונים. */
const DF_POS = [['חניה', /חני[יה]ה|חנייה/], ['מרפסת', /מרפס[ות]/], ['מעלית', /מעלית/], ['ממ״ד', /ממ["״']?ד/], ['משופצת', /משופ[צץ]|שופ[צץ]|חדש מקבלן|חדשה מקבלן/], ['מחסן', /מחסן/], ['נוף', /נוף/], ['גינה / חצר', /גינה|חצר/], ['מיזוג', /מיזוג|מזגנים/]];
const DF_NEG = [['דרוש שיפוץ', /דרוש[הה]? שיפוץ|דורש[תה]? שיפוץ|לשיפוץ|מצב מקורי|טעונ[הה]? שיפוץ/], ['ללא מעלית', /(ללא|בלי|אין) מעלית/], ['ללא חניה', /(ללא|בלי|אין) חני/], ['ללא ממ״ד', /(ללא|בלי|אין) ממ/], ['רעש / כביש ראשי', /רעש|כביש ראשי|רחוב סואן/], ['זכויות / רישום לא מוסדרים', /(לא|טרם) רשומ|לא מוסדר|חריגת בנייה/]];
function descFactors(l) {
  const t = ' ' + [l.description || '', ...(l.tags || [])].join(' ') + ' ';
  const neg = DF_NEG.filter(([, re]) => re.test(t)).map(x => x[0]);
  const pos = DF_POS.filter(([n, re]) => re.test(t) && !neg.includes('ללא ' + n)).map(x => x[0]);
  if (neg.includes('דרוש שיפוץ')) { const i = pos.indexOf('משופצת'); if (i >= 0) pos.splice(i, 1); }
  if (neg.includes('ללא מעלית') && !(l.floor >= 3)) neg.splice(neg.indexOf('ללא מעלית'), 1);
  return { pos, neg };
}
function descCheckHTML(l) {
  if (!l || l.mode !== 'buy' || typeof dealsFor !== 'function') return '';
  const d = dealsFor(l), f = descFactors(l); if (!d || (!f.pos.length && !f.neg.length && d.lvl === 'mid')) return '';
  let s = '';
  if (d.lvl === 'low') s = f.neg.length ? `המחיר מתחת לממוצע — ייתכן שזה מוסבר ב: ${f.neg.join(', ')}.` : 'המחיר מתחת לממוצע ובתיאור אין סיבה ברורה לכך — כדאי לשאול את המפרסם ולבדוק את הנכס.';
  else if (d.lvl === 'high') s = f.pos.length ? `המחיר מעל הממוצע — חלק מזה עשוי להיות מוסבר ב: ${f.pos.join(', ')}.` : 'המחיר מעל הממוצע ובתיאור לא מוזכרים יתרונות מיוחדים — כדאי לבדוק מה מצדיק אותו.';
  else s = 'המחיר בטווח הממוצע. מה מהתיאור משפיע:';
  const chip = (n, up) => `<span class="df-chip ${up ? 'up' : 'down'}"><i class="ti ti-arrow-${up ? 'up' : 'down'}"></i>${escH(n)}</span>`;
  return `<div class="df-box"><p><i class="ti ti-list-search"></i> ${escH(s)}</p>${f.pos.length || f.neg.length ? `<div class="df-chips">${f.pos.map(n => chip(n, true)).join('')}${f.neg.map(n => chip(n, false)).join('')}</div>` : ''}<p class="sm tc-note">לפי מילים בתיאור ובתגיות בלבד. לא שומה.</p></div>`;
}

// ---- מצב משקיע ----
const INVM = { on: localStorage.getItem('nadlanplus_invmode') === '1', under: false };
function oppScore(l) {
  const d = typeof dealsFor === 'function' ? dealsFor(l) : null; if (!d) return null;
  const r = typeof invRent === 'function' ? invRent(l) : null, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let s = 50 + cl(-d.diff * 100, -30, 30) * 1.2;
  if (r) s += cl(((r.yLo + r.yHi) / 2 - 3) * 6, -10, 10);
  if (l.drop) s += cl(l.drop, 0, 10);
  return { score: Math.round(cl(s, 1, 100)), d };
}
function invChipHTML(l) {
  if (!INVM.on) return ''; const o = oppScore(l); if (!o) return '';
  const lv = o.score >= 70 ? 'low' : o.score >= 45 ? 'mid' : 'high';
  return `<span class="pc-chip ${lv} opp-chip" title="ציון מחושב: פער מול עסקאות, תשואה משוערת${l.drop ? ', ירידת מחיר' : ''}. לא המלצה."><i class="ti ti-target-arrow"></i>הזדמנות ${o.score} · ${o.d.diff > 0 ? '+' : ''}${Math.round(o.d.diff * 100)}%${l.drop ? ` · ירד ${l.drop}%` : ''}</span>`;
}
SORTS.opp = (a, b) => ((oppScore(b) || {}).score || 0) - ((oppScore(a) || {}).score || 0);
function invModeUI() {
  const sel = $('#sortSel'); if (!sel || $('#invModeBtn')) return;
  if (!sel.querySelector('[value="opp"]')) sel.insertAdjacentHTML('beforeend', '<option value="opp">ציון הזדמנות (מצב משקיע)</option>');
  sel.closest('label').insertAdjacentHTML('beforebegin', `<button type="button" class="chip" id="invModeBtn" aria-pressed="${INVM.on}"><i class="ti ti-target-arrow"></i> מצב משקיע</button><button type="button" class="chip" id="invUnderBtn" aria-pressed="false" ${INVM.on ? '' : 'hidden'}>רק מתחת לממוצע</button>`);
  $('#invModeBtn').addEventListener('click', () => {
    INVM.on = !INVM.on; localStorage.setItem('nadlanplus_invmode', INVM.on ? '1' : '0');
    $('#invModeBtn').setAttribute('aria-pressed', INVM.on); $('#invUnderBtn').hidden = !INVM.on;
    if (INVM.on && S.sort === 'new') { S.sort = 'opp'; sel.value = 'opp'; }
    if (!INVM.on) { INVM.under = false; $('#invUnderBtn').setAttribute('aria-pressed', 'false'); if (S.sort === 'opp') { S.sort = 'new'; sel.value = 'new'; } }
    S.limit = 6; renderGrid();
  });
  $('#invUnderBtn').addEventListener('click', e => { INVM.under = !INVM.under; e.currentTarget.setAttribute('aria-pressed', INVM.under); S.limit = 6; renderGrid(); });
}
function invModeOk(l) { if (!INVM.on || !INVM.under) return true; const d = typeof dealsFor === 'function' ? dealsFor(l) : null; return !!d && d.lvl === 'low'; }
invModeUI();

// ---- רכב: תצוגת סיבוב מהסרטון ----
function car360HTML(c) {
  if (!c || !c.video) return '';
  return `<div class="c360"><button type="button" class="btn ghost sm" data-c360="${escH(c.video)}"><i class="ti ti-360-view"></i> תצוגת סיבוב — גוררים כדי לסובב</button><div class="c360-stage" hidden><canvas class="c360-cv" aria-label="תצוגת סיבוב של הרכב. גוררים ימינה ושמאלה; חצים במקלדת."></canvas><p class="sm c360-msg" aria-live="polite"></p></div></div>`;
}
async function c360Load(btn) {
  const wrap = btn.closest('.c360'), st = $('.c360-stage', wrap), cv = $('.c360-cv', wrap), msg = $('.c360-msg', wrap);
  btn.hidden = true; st.hidden = false; msg.textContent = 'מכינים את התצוגה…';
  const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = btn.dataset.c360;
  try {
    await new Promise((ok, bad) => { v.onloadedmetadata = ok; v.onerror = bad; setTimeout(bad, 20000); });
    if (!isFinite(v.duration)) { v.currentTime = 1e9; await new Promise(ok => { v.ondurationchange = () => isFinite(v.duration) && ok(); setTimeout(ok, 4000); }); v.currentTime = 0; }
    if (!isFinite(v.duration) || !v.duration) throw new Error('duration');
    const N = 24, W = Math.min(960, v.videoWidth || 960), H = Math.round(W * (v.videoHeight || 540) / (v.videoWidth || 960)), frames = [];
    cv.width = W; cv.height = H; const g = cv.getContext('2d');
    for (let i = 0; i < N; i++) {
      await new Promise(ok => { v.onseeked = ok; setTimeout(ok, 3000); v.currentTime = Math.min(v.duration - 0.05, v.duration * i / N); });
      const f = document.createElement('canvas'); f.width = W; f.height = H; f.getContext('2d').drawImage(v, 0, 0, W, H); frames.push(f);
      if (!i) g.drawImage(f, 0, 0); msg.textContent = `מכינים… ${Math.round((i + 1) / N * 100)}%`;
    }
    msg.textContent = 'גוררים לסיבוב · גלגלת או צביטה לזום · חצים במקלדת';
    let idx = 0, zoom = 1, sx = null, si = 0; cv.tabIndex = 0;
    const draw = () => { g.clearRect(0, 0, W, H); const w = W * zoom, h = H * zoom; g.drawImage(frames[idx], (W - w) / 2, (H - h) / 2, w, h); };
    const step = n => { idx = ((idx + n) % N + N) % N; draw(); };
    cv.addEventListener('pointerdown', e => { sx = e.clientX; si = idx; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (sx === null) return; const n = Math.round((e.clientX - sx) / (cv.clientWidth / N / 1.2)); idx = ((si + n) % N + N) % N; draw(); });
    cv.addEventListener('pointerup', () => { sx = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(1, Math.min(3, zoom - e.deltaY / 500)); draw(); }, { passive: false });
    let pd = 0; cv.addEventListener('touchmove', e => { if (e.touches.length !== 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pd) { zoom = Math.max(1, Math.min(3, zoom * d / pd)); draw(); } pd = d; }, { passive: true });
    cv.addEventListener('touchend', () => { pd = 0; });
    cv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1); if (e.key === '+') { zoom = Math.min(3, zoom + 0.25); draw(); } if (e.key === '-') { zoom = Math.max(1, zoom - 0.25); draw(); } });
  } catch (e) { msg.textContent = 'לא הצלחנו להכין תצוגת סיבוב מהסרטון. אפשר לצפות בסרטון עצמו.'; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-c360]'); if (b) c360Load(b); });
