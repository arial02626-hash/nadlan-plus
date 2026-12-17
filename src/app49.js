/* ============ חבילה 6: "המודעות שלי" — ימים שנשארו, צפיות ופניות, מחיקה לצמיתות ============
   כל מודעת נכס/רכב נמחקת אוטומטית 30 יום אחרי שנוצרה (025_my_ads_admin_expiry.sql: pg_cron כל לילה,
   כולל התמונות, הנתונים וההצעות). כאן המפרסם רואה כמה ימים נשארו, וכמה צפו ופנו. */
const ITEM_DAYS = 30;
const EXPIRY_START = Date.parse('2026-12-31T00:00:00+02:00');   // המחיקה האוטומטית מתחילה רק ב-31.12.2026 (שעון ישראל)
const itemDaysLeft = x => { const t = Date.parse(x.created_at || x.updated_at || ''); if (isNaN(t)) return ITEM_DAYS; return Math.max(0, Math.ceil((Math.max(t + ITEM_DAYS * 864e5, EXPIRY_START) - Date.now()) / 864e5)); };
const ilDay = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d);   // YYYY-MM-DD לפי שעון ישראל

Object.assign(Live, {
  async itemsSummary() { const { data, error } = await this.sb.rpc('my_items_summary'); if (error) throw error; return data || []; },
  async deleteListing(id) { const old = await this._oldRow('listings', id); const { error } = await this.sb.from('listings').delete().eq('id', id); if (error) throw error; await this._rmFiles(this._files(old)); },
  async deleteCar(id) { const old = await this._oldRow('car_listings', id); const { error } = await this.sb.from('car_listings').delete().eq('id', id); if (error) throw error; await this._rmFiles(this._files(old)); }
});
Object.assign(Demo, {
  async itemsSummary() {
    const d = this.db(), out = [];
    Object.entries(d.stats || {}).forEach(([k, rows]) => { const m = /^(home|car)(\d+)$/.exec(k); if (!m) return;
      out.push({ kind: m[1], item_id: +m[2], views: rows.filter(r => r[1] === 'view').length, leads: rows.filter(r => r[1] === 'phone' || r[1] === 'msg').length }); });
    return out;
  },
  async _rmDemo(it) { for (const k of it ? [...(it.photos || []), it.video, it.plan] : []) if (typeof k === 'string' && k.startsWith('idb:')) await DemoDB.photos.del(k).catch(() => {}); },
  async deleteListing(id) { const d = this.db(), it = d.listings.find(x => x.id === id); d.listings = d.listings.filter(x => x.id !== id); if (d.stats) delete d.stats['home' + id]; d.offers = (d.offers || []).filter(o => !(o.kind === 'home' && o.item_id === id)); this.save(d); await this._rmDemo(it); },
  async deleteCar(id) { const d = this.db(), it = (d.cars || []).find(x => x.id === id); d.cars = (d.cars || []).filter(x => x.id !== id); if (d.stats) delete d.stats['car' + id]; d.offers = (d.offers || []).filter(o => !(o.kind === 'car' && o.item_id === id)); this.save(d); await this._rmDemo(it); }
});

async function renderItemMeta(root) {
  if (!root || !Backend.user()) return;
  const [homes, cars, sum] = await Promise.all([Backend.myListings().catch(() => []), Backend.myCars ? Backend.myCars().catch(() => []) : [], Backend.itemsSummary().catch(() => null)]);
  const by = {}; (sum || []).forEach(s => { by[s.kind + s.item_id] = s; });
  [...homes.map(x => ['home', x]), ...cars.map(x => ['car', x])].forEach(([kind, x]) => {
    const row = $(`.acc-row[data-${kind === 'car' ? 'cid' : 'lid'}="${x.id}"]`, root); if (!row) return;
    const main = $('.acc-main', row), btns = $('.acc-btns', row);
    $$('.it-meta', row).forEach(e => e.remove());
    const left = itemDaysLeft(x), s = by[kind + x.id] || { views: 0, leads: 0 }, low = left <= 5;
    main.insertAdjacentHTML('beforeend', `<div class="it-meta">
      <span class="it-days${low ? ' low' : ''}" title="מ-31.12.2026 מודעה נמחקת אוטומטית ${ITEM_DAYS} יום אחרי שפורסמה"><i class="ti ti-hourglass"></i>${left === 1 ? 'נשאר יום אחד' : left ? `נשארו <b class="num">${left}</b> ימים מתוך ${ITEM_DAYS}` : 'נמחקת הלילה'}
        <i class="it-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(left / ITEM_DAYS * 100))}%"></i></i></span>
      ${sum ? `<span><i class="ti ti-eye"></i><b class="num">${nf.format(+s.views || 0)}</b> צפיות</span><span><i class="ti ti-message-circle"></i><b class="num">${nf.format(+s.leads || 0)}</b> פניות</span>` : ''}</div>`);
    if (btns && !$('[data-del-item]', btns)) btns.insertAdjacentHTML('beforeend', `<button class="tl it-del" data-del-item="${kind}:${x.id}"><i class="ti ti-trash"></i>מחיקה</button>`);
  });
}
const _renderBumpUI6 = renderBumpUI;
renderBumpUI = async function (root) { try { await _renderBumpUI6(root); } finally { await renderItemMeta(root); } };

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-del-item]'); if (!b) return;
  const [kind, id] = b.dataset.delItem.split(':');
  if (!confirm('למחוק את המודעה לצמיתות?\nהמודעה, התמונות והנתונים שלה יימחקו, ואי אפשר לשחזר אותם.')) return;
  b.disabled = true;
  try { await (kind === 'car' ? Backend.deleteCar(+id) : Backend.deleteListing(+id)); toast('המודעה נמחקה'); renderAccount(); if (kind === 'car' ? typeof loadUserCars === 'function' : typeof loadUserListings === 'function') await (kind === 'car' ? loadUserCars : loadUserListings)(); }
  catch (ex) { b.disabled = false; toast(/blocked/.test(String(ex && ex.message)) ? 'החשבון חסום. לפרטים צרו קשר.' : 'המחיקה לא הצליחה. נסו שוב בעוד רגע.'); }
});

/* גרף צפיות פשוט ל-30 יום (SVG, בלי ספריות) — מחליף את 14 העמודות בחלון "נתונים" */
function viewsSvg(days) {
  const pts = [...Array(30)].map((_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5); return [d, +days[ilDay(d)] || 0]; });
  const W = 300, H = 110, P = 6, max = Math.max(1, ...pts.map(p => p[1])), x = i => W - P - i * (W - 2 * P) / 29, y = v => H - 18 - v / max * (H - 30);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  const lbl = i => pts[i][0].toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric' });
  return `<svg class="st-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="צפיות ב-30 הימים האחרונים, הכי הרבה ביום: ${max}">
    <line x1="${P}" x2="${W - P}" y1="${H - 18}" y2="${H - 18}" class="st-ax"/>
    <path d="${line}L${x(29)},${H - 18}L${x(0)},${H - 18}Z" class="st-area"/><path d="${line}" class="st-line"/>
    ${pts.map((p, i) => p[1] ? `<circle cx="${x(i).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="2.4" class="st-dot"><title>${lbl(i)}: ${p[1]}</title></circle>` : '').join('')}
    <text x="${x(29)}" y="${H - 4}" text-anchor="start">היום</text><text x="${x(14)}" y="${H - 4}" text-anchor="middle">${lbl(14)}</text><text x="${x(0)}" y="${H - 4}" text-anchor="end">${lbl(0)}</text>
    <text x="${P}" y="10" text-anchor="start">${max}</text></svg>`;
}

/* הודעה באתר על עדכון התקנון ומדיניות הפרטיות (סעיף 1.5: 14 יום מראש), עד 31.12.2026 */
(function siteNotice() {
  const KEY = 'nadlanplus_notice_t32';
  if (Date.now() >= Date.parse('2026-12-31T00:00:00+02:00')) return;
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}
  const el = document.createElement('div');
  el.className = 'site-note'; el.setAttribute('role', 'note');
  el.innerHTML = '<span><b>עדכון לתקנון ולמדיניות הפרטיות:</b> מ-31.12.2026 מודעות נכס ורכב מוצגות 30 יום ואז נמחקות לגמרי. <a href="?doc=terms">לתקנון המעודכן</a></span><button type="button" class="site-note-x" aria-label="סגירת ההודעה"><i class="ti ti-x"></i></button>';
  el.querySelector('button').onclick = () => { el.remove(); try { localStorage.setItem(KEY, '1'); } catch (e) {} };
  document.body.prepend(el);
})();
