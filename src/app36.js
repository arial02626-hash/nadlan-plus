/* ===== חסימה ודיווח בצ׳אט (אריאל, 10.12.2026) =====
   בחלון השיחה: "חסימה" (הצד השני לא יכול לשלוח לך הודעות ולא לפתוח שיחה חדשה; אפשר לבטל) ו"דיווח" למנהל.
   דיווח שולח למנהל את הסיבה + עותק של עד 30 ההודעות האחרונות — רק בדיווח, ובהסכמת המדווח. אחרת המנהל לא רואה שיחות.
   ניהול → "דיווחים". מסד הנתונים: supabase/migrations/016_chat_block_report.sql */
const REPORT_REASONS = { spam: 'ספאם / פרסומת', scam: 'חשד להונאה או בקשת כסף', harass: 'הטרדה או שפה פוגענית', fake: 'מודעה מזויפת', other: 'אחר' };

Object.assign(Live, {
  async blockState(cid) { const { data, error } = await this.sb.rpc('chat_block_state', { cid: +cid }); if (error) throw error; return data; },
  async setBlock(cid, on) { const { error } = await this.sb.rpc('chat_set_block', { cid: +cid, on_off: !!on }); if (error) throw error; },
  async reportChat(cid, reason, note) { const { error } = await this.sb.rpc('report_conversation', { cid: +cid, p_reason: reason, p_note: note || '' }); if (error) throw error; },
  async chatReports() { const { data, error } = await this.sb.from('chat_reports').select('*').order('created_at', { ascending: false }).limit(200); if (error) throw error; return data; },
  async setReportStatus(id, status) { const { error } = await this.sb.from('chat_reports').update({ status }).eq('id', id); if (error) throw error; }
});
Object.assign(Demo, {   // הדגמה: הכול בדפדפן
  _other(d, cid) { const me = this.user(), c = (d.convs || []).find(x => x.id === +cid); if (!c || ![c.buyer_id, c.seller_id].includes(me.id)) throw new Error('no access'); return [me.id, c.buyer_id === me.id ? c.seller_id : c.buyer_id]; },
  async blockState(cid) { const d = this.db(), [me, o] = this._other(d, cid), b = d.blocks || []; return b.some(x => x[0] === me && x[1] === o) ? 'me' : b.some(x => x[0] === o && x[1] === me) ? 'them' : null; },
  async setBlock(cid, on) { const d = this.db(), [me, o] = this._other(d, cid); d.blocks = (d.blocks || []).filter(x => !(x[0] === me && x[1] === o)); if (on) d.blocks.push([me, o]); this.save(d); },
  async reportChat(cid, reason, note) { const d = this.db(), [me, o] = this._other(d, cid); d.reports = d.reports || [];
    const snapshot = (d.msgs || []).filter(m => m.conversation_id === +cid).slice(-30).map(m => ({ from: m.sender_id === me ? 'reporter' : 'reported', body: m.body, at: m.created_at }));
    d.reports.unshift({ id: d.seq++, conversation_id: +cid, reporter_id: me, reported_id: o, reason, note: (note || '').slice(0, 500), snapshot, status: 'open', created_at: new Date().toISOString() }); this.save(d); },
  async chatReports() { return this.db().reports || []; },
  async setReportStatus(id, status) { const d = this.db(), r = (d.reports || []).find(x => x.id === +id); if (r) { r.status = status; this.save(d); } }
});
// שליחה בזמן חסימה (הדגמה) — כמו בשרת
const _demoSend = Demo.sendMessage;
Demo.sendMessage = async function (cid, body) { if (await this.blockState(cid)) throw new Error('blocked'); return _demoSend.call(this, cid, body); };

async function chatTools(cid) {   // נקרא מ-openChat / renderChat
  const host = $('#chatTools'), f = $('#chatForm'); if (!host || !Backend.blockState) return;
  let st = null; try { st = await Backend.blockState(cid); } catch (e) { return; }
  host.innerHTML = `<button type="button" class="tl" data-chat-block="${st === 'me' ? 0 : 1}"><i class="ti ${st === 'me' ? 'ti-lock-open' : 'ti-ban'}"></i>${st === 'me' ? 'ביטול חסימה' : 'חסימה'}</button><button type="button" class="tl" data-chat-report><i class="ti ti-flag"></i>דיווח</button>`;
  let note = $('#chatBlockNote');
  if (st) { if (!note) { note = document.createElement('p'); note.id = 'chatBlockNote'; note.className = 'chat-block-note'; f.before(note); }
    note.innerHTML = `<i class="ti ti-ban"></i>${st === 'me' ? 'חסמת את המשתמש הזה. הוא לא יכול לשלוח לך הודעות.' : 'אי אפשר לשלוח הודעות בשיחה הזו.'}`; }
  else if (note) note.remove();
  f.hidden = !!st;
}
function reportFormHTML() {
  return `<form class="chat-report" id="chatReport"><b>דיווח למנהל האתר</b>
    <label><span>מה קרה?</span><select name="reason" required>${Object.entries(REPORT_REASONS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
    <label><span>פרטים (לא חובה)</span><textarea name="note" rows="2" maxlength="500"></textarea></label>
    <p class="sm">עם הדיווח יישלחו למנהל עד 30 ההודעות האחרונות בשיחה, כדי שיוכל לבדוק. אם יש סכנה מיידית — פנו למשטרה (100).</p>
    <div class="tv-actions"><button class="btn btn-primary" type="submit"><i class="ti ti-flag"></i>שליחת הדיווח</button><button class="btn btn-line" type="button" data-report-cancel>ביטול</button></div></form>`;
}
document.addEventListener('click', async e => {
  const t = e.target;
  const bl = t.closest('[data-chat-block]');
  if (bl && MSG.cid) { const on = bl.dataset.chatBlock === '1';
    if (on && !confirm('לחסום את המשתמש? הוא לא יוכל לשלוח לך הודעות או לפתוח איתך שיחה חדשה. אפשר לבטל בכל רגע.')) return;
    try { await Backend.setBlock(MSG.cid, on); toast(on ? 'המשתמש נחסם' : 'החסימה בוטלה'); chatTools(MSG.cid); } catch (ex) { toast('הפעולה נכשלה. נסו שוב.'); } return; }
  if (t.closest('[data-chat-report]') && MSG.cid) { if ($('#chatReport')) return; $('#chatForm').insertAdjacentHTML('beforebegin', reportFormHTML()); $('#chatReport select').focus(); return; }
  if (t.closest('[data-report-cancel]')) { $('#chatReport')?.remove(); return; }
  const rd = t.closest('[data-rep-status]'); if (rd) { try { await Backend.setReportStatus(rd.dataset.repId, rd.dataset.repStatus); renderAdmin(); } catch (ex) { toast('העדכון נכשל'); } return; }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'chatReport') return; e.preventDefault();
  const f = e.target, b = $('button[type=submit]', f); b.disabled = true;
  try { await Backend.reportChat(MSG.cid, f.reason.value, f.note.value.trim()); f.outerHTML = '<p class="chat-block-note ok"><i class="ti ti-check"></i>הדיווח נשלח. תודה! נבדוק אותו בהקדם. אפשר גם לחסום את המשתמש.</p>'; }
  catch (ex) { b.disabled = false; toast(/too many/.test(ex.message) ? 'שלחת הרבה דיווחים היום. נסו שוב מחר.' : 'הדיווח לא נשלח. נסו שוב.'); }
});

// ניהול → דיווחים
ADM_TABS.push(['reports', 'דיווחים', 'ti-flag']);
ADM_RENDER.reports = async () => {
  const list = await Backend.chatReports(), open = list.filter(r => r.status === 'open');
  const item = r => `<article class="adm-item rep-item${r.status === 'open' ? '' : ' done'}"><div class="adm-main">
      <b><i class="ti ti-flag"></i> ${escH(REPORT_REASONS[r.reason] || r.reason)} <small>· ${fmtDate(r.created_at)}${r.status === 'open' ? '' : ' · טופל'}</small></b>
      ${r.note ? `<p translate="no" dir="auto">${escH(r.note)}</p>` : ''}
      <details><summary>ההודעות שצורפו (${r.snapshot.length})</summary><div class="rep-snap">${r.snapshot.map(m => `<p class="${m.from}"><b>${m.from === 'reporter' ? 'המדווח' : 'המדוּוח'}:</b> <span translate="no" dir="auto">${escH(m.body)}</span></p>`).join('') || '<p class="tv-hint">אין הודעות</p>'}</div></details>
      <small class="tv-hint">מזהה המשתמש המדוּוח: ${escH(String(r.reported_id || '—'))}</small></div>
      <div class="adm-acts"><button class="btn ${r.status === 'open' ? 'btn-primary' : 'btn-line'}" data-rep-status="${r.status === 'open' ? 'handled' : 'open'}" data-rep-id="${r.id}">${r.status === 'open' ? '<i class="ti ti-check"></i>טופל' : 'פתיחה מחדש'}</button></div></article>`;
  return `<h2 class="acc-h2"><i class="ti ti-flag"></i> דיווחים על שיחות <small>${open.length} פתוחים</small></h2>
    <p class="tv-hint">משתמשים מדווחים מתוך הצ׳אט. עם כל דיווח מצורפות עד 30 ההודעות האחרונות. אם צריך — מורידים את המודעות של המשתמש בלשונית "כל המודעות".</p>
    ${list.length ? list.map(item).join('') : '<p class="tv-hint">אין דיווחים.</p>'}`;
};
