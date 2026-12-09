/* =====================================================================
   מנויים: מסלולי "בסיס" ו"מקצועי", 14 יום ניסיון בחינם, תזכורת, ביטול בלחיצה
   - הניסיון בלי כרטיס אשראי ובלי חיוב אוטומטי: בסוף הניסיון המשתמש בוחר אם לשלם (פשוט והוגן; לבדוק מול עו״ד).
   - "מקצועי" = פרימיום (מסגרת זהב והקפצה). נשמר ב-premium_until, כך ששאר האתר עובד כרגיל.
   - חברת הסליקה עוד לא נבחרה (docs/השוואת_סליקה.md): Billing.checkout מחובר אליה ביום הבחירה.
     עד אז: בהדגמה — "תשלום לדוגמה"; בשרת אמיתי — הודעה שהתשלום יתחבר בקרוב.
   מסד הנתונים: supabase/migrations/007_subscriptions.sql
   ===================================================================== */
const PLANS = {   // המחירים מעמוד Pro באתר. לשינוי מחיר — כאן ובעמוד (#pro)
  basic: { name: 'בסיס', price: 99, perks: ['פרופיל מאומת', 'עד 15 נכסים פעילים', 'קבלת פניות במייל'] },
  pro: { name: 'מקצועי', price: 299, perks: ['נכסים ללא הגבלה', 'הקפצת מודעות (פרימיום · מסגרת זהב)', 'ניהול לידים ודוחות', 'דף משרד ממותג'] }
};
const TRIAL_DAYS = 14;
const pricingOn = () => !!CONFIG.pricing;   // כבוי: אין מחירים, אין "המנוי שלי", כונס נכסים פתוח לכולם
const FC_PLAN = { name: 'כונס נכסים', price: 49, trialDays: 0 };   // trialDays: 7 = ניסיון 7 ימים בלי התחייבות (אריאל: "בהמשך"). 0 = חיוב מהיום הראשון   // מנוי קונים לכונס נכסים (app27.js). בלי ניסיון
const planInfo = k => k === 'fc' ? FC_PLAN : PLANS[k];
const SUB_LABEL = { trialing: 'בתקופת ניסיון', active: 'פעיל', past_due: 'תשלום נכשל', canceled: 'בוטל', expired: 'הסתיים' };
const daysLeft = iso => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 864e5));
const heDate = iso => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
function subState(s) {   // מצב בפועל (תאריכים שעברו = הסתיים)
  if (!s) return 'none';
  if (s.status === 'trialing' && new Date(s.trial_ends_at) <= new Date()) return 'trial_over';
  if (['active', 'past_due'].includes(s.status) && s.current_period_end && new Date(s.current_period_end) <= new Date()) return 'expired';
  return s.status;
}

const Billing = {
  async checkout(plan) {
    if (!backendLive()) {   // הדגמה: מדמים את דף התשלום של חברת הסליקה
      const P = planInfo(plan);
      openDlg('html', { html: `<h3 id="dlgTitle">תשלום לדוגמה — מסלול ${P.name}</h3>
        <p class="tv-sub">באתר האמיתי תועבר/י כאן לדף תשלום מאובטח של חברת הסליקה (הכרטיס לא עובר דרך NexIL). בגרסת ההדגמה לא נגבה כסף.</p>
        <div class="sub-sum"><span>מסלול ${P.name}</span><b class="num">₪${P.price}</b><small>לחודש · כולל מע״מ · ביטול בכל עת</small></div>
        <button class="btn btn-primary btn-lg" data-demo-pay="${plan}"><i class="ti ti-lock"></i>אישור תשלום לדוגמה</button>` });
      return;
    }
    if (CONFIG.billing.checkoutUrl) { location.href = CONFIG.billing.checkoutUrl + (CONFIG.billing.checkoutUrl.includes('?') ? '&' : '?') + 'plan=' + plan; return; }
    toast('התשלום באתר יתחבר בקרוב. בינתיים תקופת ההשקה בחינם.');
  }
};

function planCardHTML(k, trialOk, cur) {
  const p = PLANS[k];
  return `<article class="sub-plan${k === 'pro' ? ' best' : ''}"><h3>${p.name}${k === 'pro' ? ' <span class="prem-tag static"><i class="ti ti-crown"></i>פרימיום</span>' : ''}</h3>
    <div class="amt num">₪${p.price}<small>/חודש</small></div><ul>${p.perks.map(x => `<li><i class="ti ti-check"></i>${x}</li>`).join('')}</ul>
    ${trialOk ? `<button class="btn btn-primary" data-sub-trial="${k}"><i class="ti ti-gift"></i>${TRIAL_DAYS} יום בחינם</button>` : `<button class="btn ${cur === k ? 'btn-line' : 'btn-primary'}" data-sub-pay="${k}"><i class="ti ti-credit-card"></i>${cur === k ? 'חידוש' : 'מעבר למסלול'} · ₪${p.price}</button>`}</article>`;
}
async function renderMySubscription(root) {
  const u = Backend.user(); if (!pricingOn() || !u || u.role === 'admin' || !Backend.mySubscription) return;
  if (u.role === 'owner') { if (typeof renderMyFc === 'function') await renderMyFc(root); return; }   // קונים / בעלי נכס: רק מנוי כונס נכסים
  const s = await Backend.mySubscription().catch(() => null), st = subState(s), trialOk = !s || (!s.trial_used && !['active', 'past_due'].includes(s.status));
  let head = '';
  if (st === 'trialing') {
    const n = daysLeft(s.trial_ends_at);
    head = `<div class="sub-now${n <= 3 ? ' warn' : ''}"><b><i class="ti ti-hourglass"></i>ניסיון במסלול ${PLANS[s.plan].name}: ${n === 0 ? 'מסתיים היום' : `נשארו ${n} ימים`}</b>
      <span>מסתיים ב-${heDate(s.trial_ends_at)}. אין חיוב אוטומטי: כדי להמשיך, בוחרים לשלם. בלי תשלום — המנוי פשוט מסתיים.</span>
      <div class="tv-actions"><button class="btn btn-primary" data-sub-pay="${s.plan}"><i class="ti ti-credit-card"></i>להמשיך במנוי · ₪${PLANS[s.plan].price} לחודש</button><button class="btn btn-line" data-sub-cancel>ביטול הניסיון</button></div></div>`;
  } else if (st === 'active' || st === 'past_due') {
    head = `<div class="sub-now${st === 'past_due' ? ' warn' : ''}"><b><i class="ti ti-circle-check"></i>מנוי ${PLANS[s.plan].name} · ${SUB_LABEL[st]}</b>
      <span>${s.cancel_at_period_end ? `בוטל — המנוי פעיל עד ${heDate(s.current_period_end)} ולא יחודש.` : `החיוב הבא: ${heDate(s.current_period_end)} · ₪${PLANS[s.plan].price}.`}${st === 'past_due' ? ' התשלום האחרון נכשל — עדכנו אמצעי תשלום.' : ''}</span>
      <div class="tv-actions">${s.cancel_at_period_end ? '<button class="btn btn-primary" data-sub-resume>ביטול הביטול</button>' : '<button class="btn btn-line" data-sub-cancel>ביטול המנוי</button>'}</div></div>`;
  } else if (st === 'trial_over' || st === 'expired' || st === 'canceled') {
    head = `<div class="sub-now"><b><i class="ti ti-info-circle"></i>${st === 'canceled' ? 'הניסיון בוטל' : st === 'trial_over' ? 'תקופת הניסיון הסתיימה' : 'המנוי הסתיים'}</b><span>אפשר לחזור בכל רגע. לא נגבה כסף בלי שבחרת לשלם.</span></div>`;
  }
  const sec = document.createElement('section'); sec.className = 'panel sub-acc'; sec.id = 'mySub';
  sec.innerHTML = `<h2 class="acc-h2"><i class="ti ti-crown"></i> המנוי שלי</h2>${head}
    ${['active', 'past_due'].includes(st) ? '' : `<div class="sub-plans">${Object.keys(PLANS).map(k => planCardHTML(k, trialOk, s && s.plan)).join('')}</div>`}
    <p class="sm">${!backendLive() ? 'גרסת הדגמה: לא נגבה כסף. ' : ''}מחירים לחודש כולל מע״מ. ביטול בלחיצה, בכל עת, מכאן. פרטים ב<a href="#" data-legal="terms">תקנון</a>.</p>`;
  const grid = $('.acc-grid', root); if (grid) grid.before(sec); else root.append(sec);
  if (typeof renderMyFc === 'function') await renderMyFc(root);
}
function openTrialConsent(plan) {
  openDlg('html', { html: `<h3 id="dlgTitle">${TRIAL_DAYS} יום בחינם · מסלול ${PLANS[plan].name}</h3>
    <ul class="sub-terms"><li><i class="ti ti-check"></i>בלי כרטיס אשראי ובלי חיוב אוטומטי.</li><li><i class="ti ti-check"></i>${TRIAL_DAYS - 3} ימים מההתחלה נזכיר שהניסיון מסתיים.</li><li><i class="ti ti-check"></i>בסוף הניסיון בוחרים אם להמשיך (₪${PLANS[plan].price} לחודש) או לא. בלי תשלום — המנוי מסתיים לבד.</li><li><i class="ti ti-check"></i>ניסיון אחד לכל חשבון.</li></ul>
    <form id="trialForm" novalidate><label class="chk"><input type="checkbox" name="ok" required><span>קראתי והבנתי את תנאי הניסיון ואת <a href="#" data-legal="terms">התקנון</a> *</span></label>
    <div class="form-err" role="alert" hidden></div><button class="btn btn-primary btn-lg" type="submit"><i class="ti ti-gift"></i>מתחילים</button></form>`,
    after() {
      const f = $('#trialForm');
      f.addEventListener('submit', async e => {
        e.preventDefault(); const err = $('.form-err', f);
        if (!f.ok.checked) { err.textContent = 'צריך לאשר את התנאים'; err.hidden = false; return; }
        try { await Backend.startTrial(plan); closeDlg(); toast(`הניסיון התחיל — ${TRIAL_DAYS} יום`); renderAccount(); loadUserListings(); if (typeof loadUserCars === 'function') loadUserCars(); }
        catch (ex) { err.textContent = /trial used/.test(ex.message) ? 'כבר השתמשת בתקופת ניסיון בחשבון הזה.' : 'משהו השתבש. נסו שוב.'; err.hidden = false; }
      });
    } });
}
async function trialReminder() {   // תזכורת באתר כשנשארו 3 ימים או פחות (פעם ביום). מייל תזכורת — עם השרת
  const u = Backend.user(); if (!pricingOn() || !u || !Backend.mySubscription) return;
  const s = await Backend.mySubscription().catch(() => null); if (subState(s) !== 'trialing') return;
  const n = daysLeft(s.trial_ends_at), k = 'np_trial_note_' + new Date().toISOString().slice(0, 10);
  if (n <= 3 && !localStorage.getItem(k)) { localStorage.setItem(k, '1'); toast(n === 0 ? 'תקופת הניסיון מסתיימת היום — ב"החשבון שלי" אפשר להמשיך' : `נשארו ${n} ימים לתקופת הניסיון`); }
}
function initSubscriptions() {
  document.documentElement.classList.toggle('no-pricing', !pricingOn());   // מסתיר מחירים בעמוד Pro (style.css)
  if (!pricingOn()) $$('[data-sub-plan]').forEach(b => { b.textContent = 'הצטרפות בחינם'; });
  document.addEventListener('click', async e => {
    const t = e.target;
    const pl = t.closest('[data-sub-plan]'); if (pl) { e.preventDefault(); if (!Backend.user()) { openAuth({ role: 'broker', title: pricingOn() ? 'מנוי NexIL Pro — קודם נכנסים' : 'הצטרפות ל-NexIL Pro — בחינם' }); return; } if (!pricingOn()) { goTo('account'); return; } goTo('account'); setTimeout(() => $('#mySub')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 250); return; }
    const tr = t.closest('[data-sub-trial]'); if (tr) { openTrialConsent(tr.dataset.subTrial); return; }
    const py = t.closest('[data-sub-pay]'); if (py) { Billing.checkout(py.dataset.subPay); return; }
    const dp = t.closest('[data-demo-pay]'); if (dp) { if (dp.dataset.demoPay === 'fc') { await Backend.demoPayFc(); closeDlg(); toast('תשלום לדוגמה התקבל — הגישה לכונס נכסים פתוחה'); if (typeof refreshFc === 'function') refreshFc(); if (curView === 'account') renderAccount(); return; }
      await Backend.demoPay(dp.dataset.demoPay); closeDlg(); toast('תשלום לדוגמה התקבל — המנוי פעיל'); renderAccount(); loadUserListings(); if (typeof loadUserCars === 'function') loadUserCars(); return; }
    if (t.closest('[data-sub-cancel]')) {
      const s = await Backend.mySubscription(); const trial = s && s.status === 'trialing';
      if (!confirm(trial ? 'לבטל את תקופת הניסיון? הפרימיום יוסר עכשיו.' : `לבטל את המנוי? הוא יישאר פעיל עד ${heDate(s.current_period_end)} ולא יחודש.`)) return;
      await Backend.cancelSubscription(); toast(trial ? 'הניסיון בוטל' : 'המנוי בוטל ולא יחודש'); renderAccount(); loadUserListings(); return;
    }
    if (t.closest('[data-sub-resume]')) { await Backend.resumeSubscription(); toast('המנוי ימשיך להתחדש'); renderAccount(); }
  });
  setTimeout(trialReminder, 1500);
}
