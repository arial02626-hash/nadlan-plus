/* ===== הצעות מחיר שקופות (אפיון 2.md, פיצ׳ר 6; אריאל 11.12.2026) =====
   במודעות משתמשים (נכס למכירה, רכב): "הגשת הצעת מחיר" — סכום, מוכנות תשלום, מועד, הערה. הצעה לא מחייבת.
   "החשבון שלי" → "הצעות מחיר": המוכר מקבל / מציע נגד / דוחה; הקונה מקבל הצעה נגדית או מבטל. רק שני הצדדים רואים.
   מסד הנתונים: supabase/migrations/018_offers.sql (make_offer, respond_offer, offer_names). */
const OFFER_READY = { cash: 'מזומן / הון עצמי מלא', mortgage_ok: 'יש אישור עקרוני למשכנתא', mortgage_pending: 'משכנתא בתהליך', sell_first: 'תלוי במכירת נכס אחר', finance: 'מימון / הלוואה לרכב' };
const OFFER_ST = { pending: ['ממתינה לתשובה', 'mid'], countered: ['התקבלה הצעה נגדית', 'mid'], accepted: ['התקבלה', 'low'], declined: ['נדחתה', 'high'], withdrawn: ['בוטלה', 'high'] };
Object.assign(Live, {
  async makeOffer(kind, item, o) { const { data, error } = await this.sb.rpc('make_offer', { p_kind: kind, p_item: +item, p_amount: o.amount, p_readiness: o.readiness, p_date: o.date || null, p_note: o.note || '' }); if (error) throw error; return data; },
  async offers() {
    const me = this.session && this.session.user.id; if (!me) return [];
    const { data, error } = await this.sb.from('offers').select('*').order('updated_at', { ascending: false }).limit(200); if (error) throw error;
    if (!data.length) return [];
    const { data: nm } = await this.sb.rpc('offer_names', { ids: data.map(o => o.id) }); const names = Object.fromEntries((nm || []).map(x => [x.id, x.other_name]));
    return data.map(o => ({ ...o, mine: o.seller_id === me ? 'seller' : 'buyer', other_name: names[o.id] || 'משתמש/ת' }));
  },
  async respondOffer(id, action, counter) { const { error } = await this.sb.rpc('respond_offer', { p_id: +id, p_action: action, p_counter: counter || null }); if (error) throw error; }
});
Object.assign(Demo, {
  async makeOffer(kind, item, o) {
    const d = this.db(), me = this.user(); if (!me) throw new Error('not signed in'); item = +item;
    const it = ({ home: d.listings, car: d.cars }[kind] || []).find(x => x.id === item && x.status === 'approved'); if (!it) throw new Error('listing not found');
    if (it.owner_id === me.id) throw new Error('own listing');
    d.offers = d.offers || []; d.offers.forEach(x => { if (x.buyer_id === me.id && x.kind === kind && x.item_id === item && ['pending', 'countered'].includes(x.status)) x.status = 'withdrawn'; });
    const now = new Date().toISOString(), title = kind === 'home' ? `${it.street}, ${it.city}` : `${it.make} ${it.model} ${it.year}`;
    d.offers.unshift({ id: d.seq++, kind, item_id: item, title, list_price: it.price, buyer_id: me.id, seller_id: it.owner_id, amount: o.amount, readiness: o.readiness, move_date: o.date || null, note: (o.note || '').slice(0, 300) || null, status: 'pending', counter_amount: null, created_at: now, updated_at: now });
    this.save(d);
  },
  async offers() {
    const d = this.db(), me = this.user(); if (!me) return [];
    const nm = id => ((d.users || []).find(u => u.id === id) || {}).full_name || 'משתמש/ת';
    return (d.offers || []).filter(o => [o.buyer_id, o.seller_id].includes(me.id)).map(o => ({ ...o, mine: o.seller_id === me.id ? 'seller' : 'buyer', other_name: nm(o.seller_id === me.id ? o.buyer_id : o.seller_id) }));
  },
  async respondOffer(id, action, counter) {
    const d = this.db(), me = this.user(), o = (d.offers || []).find(x => x.id === +id); if (!o) throw new Error('not found');
    if (['accept', 'decline', 'counter'].includes(action)) { if (o.seller_id !== me.id || o.status !== 'pending') throw new Error('not allowed'); o.status = { accept: 'accepted', decline: 'declined', counter: 'countered' }[action]; if (action === 'counter') o.counter_amount = counter; }
    else { if (o.buyer_id !== me.id || !['pending', 'countered'].includes(o.status) || (action === 'accept_counter' && o.status !== 'countered')) throw new Error('not allowed'); if (action === 'accept_counter') { o.amount = o.counter_amount; o.status = 'accepted'; } else o.status = 'withdrawn'; }
    o.updated_at = new Date().toISOString(); this.save(d);
  }
});

function offerBtnHTML(kind, id, title, price) {
  return `<button type="button" class="btn btn-line offer-start" data-offer="${kind}:${escH(id)}" data-offer-title="${escH(title)}" data-offer-price="${+price || 0}"><i class="ti ti-gavel"></i>הגשת הצעת מחיר</button>`;
}
function offerDialog(btn) {
  if (!Backend.user()) { toast('צריך להתחבר כדי להגיש הצעה.'); const o = $('[data-open="login"]'); if (o) o.click(); return; }
  const [kind, id] = btn.dataset.offer.split(':'), price = +btn.dataset.offerPrice || 0;
  let dlg = $('#offerDlg'); if (dlg) dlg.remove();
  dlg = document.createElement('dialog'); dlg.id = 'offerDlg'; dlg.className = 'offer-dlg'; dlg.setAttribute('aria-labelledby', 'offerH');
  dlg.innerHTML = `<form method="dialog" class="offer-form">
    <h3 id="offerH"><i class="ti ti-gavel"></i> הצעת מחיר</h3><p class="sm">${escH(btn.dataset.offerTitle)}${price ? ` · מחיר מבוקש <span class="num">${fmtPrice(price)}</span>` : ''}</p>
    <label><span>הסכום שאתם מציעים (₪)</span><input name="amount" type="number" min="1" step="any" required inputmode="numeric" value="${price ? Math.round(price * 0.97 / 1000) * 1000 : ''}"></label>
    <p class="sm offer-pct" aria-live="polite"></p>
    <label><span>מוכנות לתשלום</span><select name="readiness" required>${Object.entries(OFFER_READY).filter(([k]) => kind === 'car' ? k !== 'mortgage_ok' && k !== 'mortgage_pending' : k !== 'finance').map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
    <label><span>${kind === 'car' ? 'מתי אפשר לקחת את הרכב' : 'מועד כניסה רצוי'} (לא חובה)</span><input name="date" type="date"></label>
    <label><span>הערה למוכר (לא חובה)</span><textarea name="note" maxlength="300" rows="2"></textarea></label>
    <p class="sm tc-note">ההצעה אינה מחייבת — היא פותחת משא ומתן. המוכר רואה את הסכום, המוכנות והמועד, ולא את הטלפון או המייל שלך.</p>
    <div class="offer-acts"><button type="submit" value="send" class="btn btn-primary">שליחת ההצעה</button><button type="submit" value="cancel" class="btn btn-ghost" formnovalidate>ביטול</button></div></form>`;
  document.body.append(dlg);
  const f = $('form', dlg), pct = () => { const a = +f.amount.value; $('.offer-pct', dlg).textContent = price && a ? `${Math.round((a / price - 1) * 100)}% מהמחיר המבוקש` : ''; };
  f.amount.addEventListener('input', pct); pct();
  f.addEventListener('submit', async e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    e.preventDefault(); const a = Math.round(+f.amount.value); if (!(a > 0)) { f.amount.focus(); return; }
    e.submitter.disabled = true;
    try { await Backend.makeOffer(kind, id, { amount: a, readiness: f.readiness.value, date: f.date.value, note: f.note.value.trim() }); dlg.close(); toast('ההצעה נשלחה. התשובה תופיע ב"החשבון שלי" → "הצעות מחיר".'); }
    catch (err) { e.submitter.disabled = false; const m = String(err.message || err); toast(/own listing/.test(m) ? 'אי אפשר להגיש הצעה על מודעה שלך.' : /too many/.test(m) ? 'הגעתם למספר ההצעות המרבי להיום.' : 'לא הצלחנו לשלוח. נסו שוב.'); }
  });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal(); f.amount.focus();
}
async function renderMyOffers(root) {
  if (!Backend.user() || !Backend.offers) return;
  const list = await Backend.offers().catch(() => []); let sec = $('#myOffers'); if (sec) sec.remove();
  sec = document.createElement('section'); sec.className = 'panel offer-acc'; sec.id = 'myOffers';
  const row = o => {
    const [st, lv] = OFFER_ST[o.status] || [o.status, 'mid'], pc = o.list_price ? ` (${Math.round((o.amount / o.list_price - 1) * 100)}%)` : '';
    const acts = o.mine === 'seller' && o.status === 'pending' ? `<button class="btn btn-primary sm" data-of-act="accept" data-of="${o.id}">קבלה</button><button class="btn btn-line sm" data-of-act="counter" data-of="${o.id}">הצעה נגדית</button><button class="btn btn-ghost sm" data-of-act="decline" data-of="${o.id}">דחייה</button>`
      : o.mine === 'buyer' && o.status === 'countered' ? `<button class="btn btn-primary sm" data-of-act="accept_counter" data-of="${o.id}">קבלת ההצעה הנגדית</button><button class="btn btn-ghost sm" data-of-act="withdraw" data-of="${o.id}">ביטול</button>`
      : o.mine === 'buyer' && o.status === 'pending' ? `<button class="btn btn-ghost sm" data-of-act="withdraw" data-of="${o.id}">ביטול ההצעה</button>` : '';
    return `<div class="of-row"><div class="of-main"><b>${escH(o.title)}</b><small>${o.mine === 'seller' ? 'על המודעה שלך · מאת ' : 'ההצעה שלך · למוכר/ת '}${escH(o.other_name)} · ${msgTime(o.updated_at)}</small>
      <span><span class="num">${fmtPrice(o.amount)}</span>${pc} · ${escH(OFFER_READY[o.readiness] || '')}${o.move_date ? ' · ' + escH(o.move_date.split('-').reverse().join('.')) : ''}</span>
      ${o.counter_amount && o.status === 'countered' ? `<span>הצעה נגדית: <b class="num">${fmtPrice(o.counter_amount)}</b></span>` : ''}${o.note ? `<span class="of-note" translate="no" dir="auto">"${escH(o.note)}"</span>` : ''}</div>
      <div class="of-side"><span class="pc-chip ${lv}">${st}</span><div class="of-acts">${acts}</div></div></div>`;
  };
  sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-gavel"></i> הצעות מחיר <small>${list.length}</small></h2>${list.length ? list.map(row).join('') : '<p class="tv-hint">עוד אין הצעות. הצעות שתגישו, או שיגישו על המודעות שלכם, יופיעו כאן.</p>'}
    ${list.some(o => o.status === 'accepted') ? '<p class="sm tc-note">הצעה שהתקבלה כאן היא הסכמה עקרונית בלבד. ההסכם עצמו נחתם אצל עורך דין (בנכס) או בהעברת בעלות (ברכב).</p>' : ''}`;
  const after = $('#myMessages', root) || $('.acc-grid', root); if (after) after.after(sec); else root.append(sec);
}
document.addEventListener('click', async e => {
  const s = e.target.closest('[data-offer]'); if (s) { offerDialog(s); return; }
  const b = e.target.closest('[data-of-act]'); if (!b) return;
  const act = b.dataset.ofAct; let counter = null;
  if (act === 'counter') { const v = prompt('הסכום של ההצעה הנגדית (₪):'); counter = Math.round(+String(v || '').replace(/[^\d.]/g, '')); if (!(counter > 0)) return; }
  if (act === 'decline' && !confirm('לדחות את ההצעה?')) return;
  b.disabled = true;
  try { await Backend.respondOffer(b.dataset.of, act, counter); toast('עודכן.'); renderMyOffers(b.closest('[data-view]') || document.body); }
  catch (err) { b.disabled = false; toast('לא הצלחנו לעדכן. רעננו ונסו שוב.'); }
});
