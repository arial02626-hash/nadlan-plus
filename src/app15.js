/* =====================================================================
   דף הבית: מודעות פרימיום ומודעות שעלו או עודכנו לאחרונה
   - בראש הדף (במקום ההולוגרמה): עמודת "פרימיום" עם 3 מודעות של מנויים
   - מתחת לחיפוש: רשת מודעות פרימיום + רשימה של מה שעלה/עודכן לאחרונה, עם סינון לפי סוג
   מודעת פרימיום מסומנת תמיד "פרימיום · מקודם" (תוכן ממומן חייב סימון).
   ===================================================================== */
let FEED_MODE = 'all';
const MODE_LABEL = { buy: 'למכירה', rent: 'להשכרה', commercial: 'מסחרי' };
function heroFeatHTML() {
  const list = LISTINGS.filter(l => l.premium).sort((a, b) => a.days - b.days).slice(0, 3);
  if (!list.length) return '';
  return `<div class="hf-head"><span><i class="ti ti-crown"></i>מודעות פרימיום</span><small>מקודם</small></div>
    ${list.map(l => `<article class="card hf-card" data-id="${l.id}" tabindex="0" role="button" aria-label="${escH(l.street)}, ${escH(l.city)} — ${money(l)}">
      <div class="hf-art">${art(l, 'h')}</div>
      <div class="hf-body"><b class="num">${money(l)}${l.unit === 'month' ? '<small> לחודש</small>' : ''}</b><span>${escH(l.street)}</span><small>${escH(l.hood)}, ${escH(l.city)} · ${MODE_LABEL[l.mode]}</small></div></article>`).join('')}
    <a class="hf-all" href="#listings" data-go="listings">לכל הנכסים <i class="ti ti-arrow-left"></i></a>`;
}
function rowHTML(l) {     // שורת מודעה ברשימה (סגנון לוח מודעות)
  const [lab, hot] = dateLabel(l.days);
  return `<article class="card rowc${l.premium ? ' prem' : ''}" data-id="${l.id}" tabindex="0" role="button" aria-label="${escH(l.street)}, ${escH(l.city)} — ${money(l)}">
    <div class="rw-art">${art(l, 'r')}</div>
    <div class="rw-main"><div class="rw-top"><span class="badge ${hot ? 'hot' : ''}">${hot ? '<i class="ti ti-bolt"></i>' : ''}${lab}</span>${l.premium ? '<span class="prem-tag"><i class="ti ti-crown"></i>פרימיום · מקודם</span>' : ''}<span class="rw-mode">${MODE_LABEL[l.mode]}${l.kind ? ' · ' + escH(l.kind) : ''}</span></div>
      <h3>${escH(l.street)}</h3><div class="where">${escH(l.hood)}, ${escH(l.city)}</div><div class="facts">${factsHTML(l)}</div></div>
    <div class="rw-price"><b class="num">${money(l)}</b>${l.unit === 'month' ? '<small>לחודש</small>' : ''}${l.drop ? `<span class="drop"><i class="ti ti-trending-down"></i>ירד ${l.drop}%</span>` : ''}
      ${shrBtn('l', l.id, 'fav shr-row')}<button class="fav" aria-label="שמירה למועדפים" aria-pressed="${S.fav.has(l.id)}" data-fav="${l.id}"><i class="ti ti-heart"></i></button></div></article>`;
}
function renderHomeFeed() {
  const hf = $('#heroFeat'); if (hf) hf.innerHTML = heroFeatHTML();
  const pg = $('#hfPrem'); if (pg) pg.innerHTML = LISTINGS.filter(l => l.premium).map(l => cardHTML(l, 'p')).join('');
  const rl = $('#hfRecent'); if (!rl) return;
  const list = LISTINGS.filter(l => FEED_MODE === 'all' || l.mode === FEED_MODE).filter(l => l.days <= 14).sort((a, b) => a.days - b.days || (b.premium ? 1 : 0) - (a.premium ? 1 : 0)).slice(0, 8);
  rl.innerHTML = list.length ? list.map(rowHTML).join('') : '<p class="empty">אין מודעות חדשות בקטגוריה הזו השבוע.</p>';
  $$('[data-feed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.feed === FEED_MODE));
}
function initHomeFeed() {
  renderHomeFeed();
  document.addEventListener('click', e => { const b = e.target.closest('[data-feed]'); if (b) { FEED_MODE = b.dataset.feed; renderHomeFeed(); } });
  // פתיחת מודעה בלחיצה או ב-Enter: כבר מטופל ב-app3 לכל ‎.card[data-id]
}
