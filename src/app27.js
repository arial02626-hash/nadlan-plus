/* =====================================================================
   כונס נכסים לקונים: 49 ₪ לחודש, בלי ניסיון (החלטת אריאל, 7.12.2026)
   - קונים משתמשים באתר בחינם. במדור כונס נכסים, בלי מנוי רואים טיזר: עיר, חדרים, שטח וטווח מחיר.
     נעול: כתובת, מחיר מדויק, מועדים, תיק הנכס ופרטי קשר.
   - מנהל האתר תמיד רואה הכול.
   - הנעילה כאן היא בממשק (הנכסים עדיין לדוגמה). כשיהיו נכסים אמיתיים במסד — לנעול גם בשרת דרך has_fc_access()
     (supabase/migrations/008_foreclosure_access.sql).
   ===================================================================== */
const FCA = { sub: null, loaded: false };
const fcActive = s => !!(s && ['trialing', 'active', 'past_due'].includes(s.status) && new Date(s.current_period_end) > new Date());
const FC_PAID = false;   // מנוי כונס נכסים בוטל לצמיתות (אריאל, 9.12.2026: 'לא רלוונטי גם בהמשך') — כונס פתוח לכולם, גם כשיחזרו מנויי פרימיום
function fcLocked() { if (!FC_PAID) return false; const u = Backend.user(); if (u && u.role === 'admin') return false; return !fcActive(FCA.sub); }
async function refreshFc() {
  FCA.sub = Backend.user() && Backend.myFc ? await Backend.myFc().catch(() => null) : null; FCA.loaded = true;
  dispatchEvent(new Event('np:fc')); renderFcBanner();
}
function priceRange(n) { const step = n >= 2e6 ? 500000 : 250000, lo = Math.floor(n / step) * step; return `${short(lo)}–${short(lo + step)}`; }
function fcTeaserCard(f) {
  const ph = LISTING_PHOTOS[[...f.id].reduce((a, c) => a + c.charCodeAt(0) * 5, 0) % LISTING_PHOTOS.length];
  return `<article class="fc fc-lock st-${f.status}">
    <div class="fc-ph"><img src="${imgURL(ph, 640, 66)}" alt="" loading="lazy" onerror="this.remove()"><span class="fc-st">${FC_ST[f.status]}</span><span class="fc-lockic"><i class="ti ti-lock"></i>למנויים</span></div>
    <div class="fc-b">
      <div class="fc-pr"><span class="num">${priceRange(f.sold || f.min)}</span><small>טווח מחיר</small></div>
      <h3 class="fc-blur" aria-label="הכתובת למנויים בלבד">כתובת למנויים</h3><div class="where">${f.city}</div>
      <div class="facts"><span><i class="ti ti-bed"></i>${f.rooms} חד׳</span><span><i class="ti ti-ruler-2"></i>${f.sqm} מ״ר</span></div>
      <div class="fc-when"><i class="ti ti-lock"></i>מועדים, הנחה מהשומה ותיק הנכס — במנוי</div>
      <button type="button" class="btn btn-primary" data-fc-sub><i class="ti ti-lock-open"></i>פתיחה · ₪${FC_PLAN.price} לחודש</button>
    </div></article>`;
}
function renderFcBanner() {
  const host = $('#fcGate'); if (!host) return;
  if (!FC_PAID) { host.innerHTML = ''; return; }
  const u = Backend.user();
  host.innerHTML = !fcLocked() ? (u && u.role === 'admin' ? '' : `<div class="fc-gate ok"><i class="ti ti-circle-check"></i><span>יש לך גישה מלאה לכונס נכסים${FCA.sub ? ` עד ${new Date(FCA.sub.current_period_end).toLocaleDateString('he-IL')}${FCA.sub.cancel_at_period_end ? ' (לא יחודש)' : ''}` : ''}.</span></div>`)
    : `<div class="fc-gate"><div><b><i class="ti ti-lock"></i>מנוי כונס נכסים · ₪${FC_PLAN.price} לחודש</b><span>כתובות מלאות, מחיר מינימלי מדויק, מועדי הצעות והתמחרות, תיק הנכס, והתראה על נכסים חדשים. ביטול בכל עת.</span></div><button type="button" class="btn btn-primary" data-fc-sub><i class="ti ti-lock-open"></i>להצטרפות</button></div>`;
}
function openFcSubscribe() {
  if (!FC_PAID) return;
  const u = Backend.user();
  if (!u) { openAuth({ title: 'מנוי כונס נכסים — קודם נכנסים (חינם)', next: 'fc' }); return; }
  openDlg('html', { html: `<h3 id="dlgTitle">מנוי כונס נכסים</h3>
    <ul class="sub-terms"><li><i class="ti ti-check"></i>כתובת מלאה ומחיר מינימלי מדויק לכל נכס</li><li><i class="ti ti-check"></i>מועדי הגשת הצעות והתמחרות</li><li><i class="ti ti-check"></i>תיק הנכס: תנאי מכר, נסח, שומה, פרטי הכונס</li><li><i class="ti ti-check"></i>התראה כשעולה נכס חדש</li></ul>
    <div class="sub-sum"><span>מנוי חודשי</span><b class="num">₪${FC_PLAN.price}</b><small>לחודש · כולל מע״מ · מתחדש כל חודש · ביטול בכל עת ב"החשבון שלי"</small></div>
    ${FC_PLAN.trialDays && !(FCA.sub && FCA.sub.trial_used) ? `<button class="btn btn-line btn-lg" data-fc-trial><i class="ti ti-gift"></i>${FC_PLAN.trialDays} ימים בחינם, בלי התחייבות ובלי כרטיס</button>` : ''}
    <form id="fcForm" novalidate><label class="chk"><input type="checkbox" name="ok" required><span>אני מאשר/ת חיוב חודשי של ₪${FC_PLAN.price} עד שאבטל, ואת <a href="#" data-legal="terms">התקנון</a> *</span></label>
    <div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit"><i class="ti ti-credit-card"></i>לתשלום</button></form>`,
    after() {
      const f = $('#fcForm');
      f.addEventListener('submit', e => { e.preventDefault(); const err = $('.form-err', f); if (!f.ok.checked) { err.textContent = 'צריך לאשר את החיוב והתקנון'; err.hidden = false; return; } Billing.checkout('fc'); });
    } });
}
async function renderMyFc(root) {
  if (!FC_PAID || !Backend.myFc) return;
  const s = await Backend.myFc().catch(() => null), on = fcActive(s);
  const sec = document.createElement('section'); sec.className = 'panel sub-acc'; sec.id = 'myFc';
  sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-gavel"></i> מנוי כונס נכסים</h2>
    ${on ? `<div class="sub-now"><b><i class="ti ti-circle-check"></i>פעיל</b><span>${s.status === 'trialing' ? `ניסיון עד ${heDate(s.current_period_end)}. בלי חיוב אוטומטי — כדי להמשיך בוחרים לשלם.` : s.cancel_at_period_end ? `בוטל — הגישה פתוחה עד ${heDate(s.current_period_end)} ולא תחודש.` : `החיוב הבא: ${heDate(s.current_period_end)} · ₪${FC_PLAN.price}.`}</span>
      <div class="tv-actions">${s.cancel_at_period_end ? '<button class="btn btn-primary" data-fc-resume>ביטול הביטול</button>' : '<button class="btn btn-line" data-fc-cancel>ביטול המנוי</button>'}<a class="btn btn-line" href="#foreclosure">לנכסים</a></div></div>`
      : `<p class="tv-hint">כל האתר בחינם לקונים. רק פרטי הנכסים של כונס נכסים במנוי: ₪${FC_PLAN.price} לחודש, ביטול בכל עת.</p><button class="btn btn-primary" data-fc-sub><i class="ti ti-lock-open"></i>להצטרפות</button>`}`;
  const after = $('#mySub', root) || $('.acc-grid', root);
  if (after) after.before(sec); else root.append(sec);
}
function initFcAccess() {
  document.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-fc-sub]') && !t.closest('#fcGrid')) { openFcSubscribe(); return; }
    if (t.closest('[data-fc-cancel]')) { const s = await Backend.myFc(); if (!confirm(`לבטל את מנוי כונס הנכסים? הגישה תישאר עד ${heDate(s.current_period_end)} ולא יחודש.`)) return; await Backend.cancelFc(); toast('המנוי בוטל ולא יחודש'); refreshFc(); renderAccount(); return; }
    if (t.closest('[data-fc-trial]')) { try { await Backend.startFcTrial(FC_PLAN.trialDays); closeDlg(); toast(`${FC_PLAN.trialDays} ימי ניסיון התחילו`); refreshFc(); } catch (ex) { toast(/trial used/.test(ex.message) ? 'כבר השתמשת בניסיון בחשבון הזה' : 'משהו השתבש'); } return; }
    if (t.closest('[data-fc-resume]')) { await Backend.resumeFc(); toast('המנוי ימשיך להתחדש'); refreshFc(); renderAccount(); }
  });
  if (Backend.onChange) Backend.onChange(() => refreshFc());
  addEventListener('np:listings', refreshFc);   // אחרי שהשרת נטען
  refreshFc();
}
