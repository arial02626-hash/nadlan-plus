/* =====================================================================
   הודעות בתוך האתר: קונה ↔ מפרסם, על מודעה מאושרת (נכס / רכב / פרויקט)
   - צריך להיות מחובר. רק שני הצדדים רואים את השיחה (גם לא מנהל האתר).
   - טלפון ומייל לא נחשפים — רק השם או שם העסק מהפרופיל.
   - "החשבון שלי" → "ההודעות שלי", ומספר הודעות שלא נקראו ליד כפתור החשבון.
   מסד הנתונים: supabase/migrations/005_messages.sql
   ===================================================================== */
const MSG = { cid: null, timer: null, unread: 0 };
const KIND_ICON = { home: 'ti-home', car: 'ti-car', project: 'ti-building-skyscraper' };
const msgTime = d => { const t = new Date(d), today = new Date().toDateString() === t.toDateString(); return today ? t.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : t.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }); };

function msgBtnHTML(kind, id, title) {   // צ׳אט + טלפון המפרסם (הטלפון נשלף רק בלחיצה)
  const who = { car: 'המוכר', project: 'היזם' }[kind] || 'המפרסם';
  return `<div class="contact-acts"><button type="button" class="btn btn-primary msg-start" data-msg-start="${kind}:${escH(id)}" data-msg-title="${escH(title)}"><i class="ti ti-message-2"></i>צ׳אט עם ${who}</button><button type="button" class="btn btn-line" data-phone="${kind}:${escH(id)}" data-phone-title="${escH(title)}"><i class="ti ti-phone"></i>הצגת מספר טלפון</button></div>`;
}
const waNum = p => { const d = String(p).replace(/\D/g, ''); return d.startsWith('0') ? '972' + d.slice(1) : d; };
async function revealPhone(b) {
  const [k, id] = b.dataset.phone.split(':'); b.disabled = true;
  let p = null; try { p = await Backend.sellerPhone(k, id); } catch (e) { b.disabled = false; toast('לא הצלחנו להביא את המספר. נסו שוב.'); return; }
  if (!p) { b.outerHTML = '<p class="sm phone-none"><i class="ti ti-phone-off"></i> המפרסם בחר לא להציג טלפון — אפשר לכתוב לו בצ׳אט.</p>'; return; }
  const txt = encodeURIComponent('שלום, ראיתי את המודעה שלך ב-NexIL: ' + (b.dataset.phoneTitle || ''));
  b.outerHTML = `<a class="btn btn-line phone-num" href="tel:${escH(p.replace(/[^\d+]/g, ''))}" dir="ltr"><i class="ti ti-phone"></i>${escH(p)}</a><a class="btn btn-line" href="https://wa.me/${waNum(p)}?text=${txt}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>וואטסאפ</a>`;
}
async function startChat(kind, id, title) {
  const u = Backend.user();
  if (!u) { closeDlg(); openAuth({ title: 'כדי לשלוח הודעה — נכנסים (חצי דקה)', next: 'msg:' + kind + ':' + id }); return; }
  try { const cid = await Backend.startConversation(kind, id); openChat(cid); }
  catch (e) { toast(/own/.test(e.message) ? 'זו המודעה שלך 🙂' : /blocked/.test(e.message) ? 'אי אפשר לשלוח הודעה למפרסם הזה.' : /not found/.test(e.message) ? 'המודעה כבר לא באוויר' : 'לא הצלחנו לפתוח שיחה. נסו שוב.'); }
}
async function openChat(cid) {
  const convs = await Backend.conversations(), c = convs.find(x => String(x.id) === String(cid)); if (!c) return;
  MSG.cid = c.id;
  openDlg('html', { html: `<div class="chat">
      <div class="chat-head"><span class="chat-ic"><i class="ti ${KIND_ICON[c.kind]}"></i></span><div><h3 id="dlgTitle">${escH(c.other_name)}</h3><small>${c.mine === 'seller' ? 'פונה על המודעה שלך: ' : ''}${escH(c.title)}</small></div><div class="chat-tools" id="chatTools"></div></div>
      <div class="chat-body" id="chatBody" aria-live="polite"></div>
      <form class="chat-form" id="chatForm"><textarea id="chatIn" rows="1" maxlength="1000" placeholder="כתבו הודעה…" aria-label="הודעה" required></textarea><button class="btn btn-primary" type="submit" aria-label="שליחה"><i class="ti ti-send"></i></button></form>
      <p class="chat-note"><i class="ti ti-shield-lock"></i>רק אתם והצד השני רואים את השיחה. אל תשלחו מקדמה לפני שראיתם את ${c.kind === 'car' ? 'הרכב' : 'הנכס'} ובדקתם מסמכים.</p></div>`,
    after() {
      const f = $('#chatForm'), inp = $('#chatIn');
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
      inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 120) + 'px'; });
      f.addEventListener('submit', async e => {
        e.preventDefault(); const v = inp.value.trim(); if (!v) return;
        const b = $('button', f); b.disabled = true;
        try { await Backend.sendMessage(MSG.cid, v); inp.value = ''; inp.style.height = ''; await renderChat(); } catch (ex) { toast(/blocked|row-level/.test(ex.message || '') ? 'אי אפשר לשלוח הודעות בשיחה הזו.' : 'ההודעה לא נשלחה. נסו שוב.'); if (typeof chatTools === 'function') chatTools(MSG.cid); }
        b.disabled = false; inp.focus();
      });
      renderChat(); if (typeof chatTools === 'function') chatTools(c.id); setTimeout(() => inp.focus(), 50);
    } });
}
async function renderChat() {
  const box = $('#chatBody'); if (!box || !MSG.cid) return;
  const me = Backend.user(), ms = await Backend.messages(MSG.cid);
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  box.innerHTML = ms.length ? ms.map(m => `<div class="bub ${m.sender_id === me.id ? 'me' : 'them'}"><p>${escH(m.body)}</p><small>${msgTime(m.created_at)}${m.sender_id === me.id ? (m.read_at ? ' · נקרא' : '') : ''}</small></div>`).join('')
    : '<p class="chat-empty">עוד אין הודעות. אפשר לשאול על המחיר, על מועד ביקור או על מצב ' + 'המודעה.</p>';
  if (atEnd || box.dataset.n !== String(ms.length)) box.scrollTop = box.scrollHeight;
  box.dataset.n = ms.length;
  if (ms.some(m => m.sender_id !== me.id && !m.read_at)) { await Backend.markRead(MSG.cid).catch(() => {}); refreshUnread(); }
}

/* ----- "ההודעות שלי" ב"החשבון שלי" ----- */
async function renderMyMessages(root) {
  if (!Backend.user() || !Backend.conversations) return;
  const list = await Backend.conversations().catch(() => []);
  const sec = document.createElement('section'); sec.className = 'panel msg-acc'; sec.id = 'myMessages';
  sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-messages"></i> ההודעות שלי <small>${list.length}</small></h2>
    ${list.length ? `<div class="msg-list">${list.map(c => `<button type="button" class="msg-row${c.unread ? ' new' : ''}" data-chat="${c.id}">
        <span class="chat-ic"><i class="ti ${KIND_ICON[c.kind]}"></i></span>
        <span class="mr-main"><b>${escH(c.other_name)}</b><small>${c.mine === 'seller' ? 'על המודעה שלך · ' : ''}${escH(c.title)}</small><span class="mr-last">${c.last ? escH(c.last.body.slice(0, 80)) : 'עוד אין הודעות'}</span></span>
        <span class="mr-side"><small>${msgTime(c.last ? c.last.created_at : c.last_at)}</small>${c.unread ? `<b class="mr-badge">${c.unread}</b>` : ''}</span></button>`).join('')}</div>`
      : '<p class="tv-hint">עוד אין הודעות. כשמישהו יפנה למודעה שלך, או כשתשלח/י הודעה למפרסם, השיחה תופיע כאן.</p>'}`;
  const grid = $('.acc-grid', root); if (grid) grid.after(sec); else root.append(sec);
}
async function refreshUnread() {
  const u = Backend.user(); let n = 0;
  if (u && Backend.conversations) { try { n = (await Backend.conversations()).reduce((s, c) => s + c.unread, 0); } catch (e) { /* ignore */ } }
  MSG.unread = n;
  $$('[data-open="login"]').forEach(b => { let d = $('.msg-dot', b); if (!n) { if (d) d.remove(); return; } if (!d) { d = document.createElement('b'); d.className = 'msg-dot'; b.insertBefore(d, b.firstChild); } d.textContent = n > 9 ? '9+' : n; d.setAttribute('aria-label', `${n} הודעות חדשות`); });
}
function initMessages() {
  document.addEventListener('click', e => {
    const ph = e.target.closest('[data-phone]'); if (ph) { revealPhone(ph); return; }
    const s = e.target.closest('[data-msg-start]'); if (s) { const [k, id] = s.dataset.msgStart.split(':'); startChat(k, id, s.dataset.msgTitle); return; }
    const c = e.target.closest('[data-chat]'); if (c) { openChat(c.dataset.chat); }
  });
  if (Backend.onChange) Backend.onChange(() => refreshUnread());
  // בדיקת הודעות חדשות: כל 30 שניות, רק כשהלשונית פתוחה (בשרת אמיתי אפשר להחליף ב-Realtime)
  setInterval(() => { if (document.hidden) return; refreshUnread(); if ($('#chatBody')) renderChat(); }, 30000);
  setTimeout(refreshUnread, 1200);
}
