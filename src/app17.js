/* =====================================================================
   שכבת הנתונים: משתמשים, מודעות, פרסומות ופניות
   שני מנועים עם אותן פונקציות:
   - LIVE: Supabase (כש-CONFIG.supabase.url ו-key מוגדרים). מסד הנתונים: supabase/migrations/001_init.sql
   - DEMO: הכול נשמר בדפדפן הזה בלבד (localStorage + IndexedDB לתמונות). לבדיקה לפני שיש פרויקט.
   האבטחה האמיתית היא במסד הנתונים (RLS): כאן רק ממשק.
   ===================================================================== */
const SB_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm';   // גרסה קבועה: גרסה חדשה נכנסת רק אחרי בדיקה (גם ב-admin.html)
const ROLE_LABEL = { owner: 'בעל נכס', broker: 'מתווך', developer: 'יזם / קבלן', dealer: 'סוחר / סוכנות רכב', admin: 'מנהל האתר' };
const STATUS_LABEL = { pending: 'ממתינה לאישור', approved: 'מאושרת ובאוויר', rejected: 'נדחתה', removed: 'ירדה מהאתר' };
const CITY_CENTER = { 'תל אביב-יפו': [32.0853, 34.7818], 'רמת גן': [32.0823, 34.8106], 'גבעתיים': [32.0722, 34.8125], 'הרצליה': [32.1663, 34.8433], 'חולון': [32.0158, 34.7874], 'בת ים': [32.0171, 34.7454],
  'ירושלים': [31.7683, 35.2137], 'חיפה': [32.794, 34.9896], 'פתח תקווה': [32.0871, 34.8875], 'ראשון לציון': [31.973, 34.7925], 'נתניה': [32.3215, 34.8532] };
const LISTING_TAGS = ['מעלית', 'חניה', 'ממ״ד', 'מרפסת', 'משופץ', 'מיזוג', 'מחסן', 'נגיש', 'מרוהט', 'כניסה מיידית', 'סורגים', 'דוד שמש', 'מטבח כשר', 'ממ״ק', 'מקלט בבניין', 'מזגן טורנדו', 'יחידת דיור'];
/* אייקון לכל מאפיין (Tabler) — אותו סגנון בכרטיס, בדף המודעה ובטופס הפרסום */
const TAG_ICON = [['מעלית', 'ti-elevator'], ['חניה', 'ti-parking'], ['ממ״ד', 'ti-shield-check'], ['ממ"ד', 'ti-shield-check'], ['מרפסת', 'ti-sun'], ['משופץ', 'ti-paint'], ['מיזוג', 'ti-air-conditioning'], ['מחסן', 'ti-building-warehouse'], ['נגיש', 'ti-wheelchair'], ['מרוהט', 'ti-armchair'], ['כניסה מיידית', 'ti-key'], ['סורגים', 'ti-lock'], ['דוד שמש', 'ti-solar-panel'], ['ממ״ק', 'ti-shield'], ['מקלט', 'ti-shield-half'], ['מזגן', 'ti-air-conditioning'], ['יחידת דיור', 'ti-door'], ['גינה', 'ti-plant-2'], ['בריכה', 'ti-pool'], ['נוף', 'ti-mountain'], ['שקט', 'ti-volume-off'], ['חדש', 'ti-sparkles'], ['גג', 'ti-building'], ['מטבח', 'ti-tools-kitchen-2'], ['בעלי חיים', 'ti-paw']];
function tagIcon(t) { const m = TAG_ICON.find(([k]) => String(t).includes(k)); return m ? m[1] : 'ti-check'; }
function tagHTML(t) { return `<span class="tag"><i class="ti ${tagIcon(t)}" aria-hidden="true"></i>${escH(t)}</span>`; }
const isoDay = d => new Date(d).toISOString();
const daysAgo = d => d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 864e5)) : 0;

/* ----- מנוע הדגמה ----- */
const DemoDB = {
  KEY: 'nadlanplus_db',
  load() { try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { return {}; } },
  save(db) { localStorage.setItem(this.KEY, JSON.stringify(db)); },
  photos: { db: null,
    open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open('nadlanplus_photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
    async put(k, blob) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('p', 'readwrite'); t.objectStore('p').put(blob, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
    async get(k) { const db = await this.open(); return new Promise(res => { const q = db.transaction('p').objectStore('p').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
    async del(k) { const db = await this.open(); return new Promise(res => { const t = db.transaction('p', 'readwrite'); t.objectStore('p').delete(k); t.oncomplete = res; t.onerror = res; }); }
  }
};
/* ----- "זכור אותי" בכניסה -----
   מסומן (ברירת המחדל): נשארים מחוברים. לא מסומן: עד שסוגרים את הדפדפן. np_open היא עוגייה זמנית בלי שום פרט אישי: היא נעלמת
   כשהדפדפן נסגר, ואז בפתיחה הבאה הכניסה השמורה נמחקת עוד לפני שהאתר קורא אותה. אותה בדיקה גם ב-admin.html וב-p.html. */
const KEEP = {
  set(on) {
    try { if (on) localStorage.removeItem('nadlanplus_keep'); else localStorage.setItem('nadlanplus_keep', '0'); } catch (e) { /* בלי זיכרון בדפדפן גם הכניסה לא נשמרת */ }
    document.cookie = 'np_open=1; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '') + (on ? '; max-age=0' : '');
  },
  check() {
    try {
      if (localStorage.getItem('nadlanplus_keep') !== '0' || /(^|; )np_open=1/.test(document.cookie)) return;
      Object.keys(localStorage).filter(k => /^sb-.+-auth-token/.test(k)).forEach(k => localStorage.removeItem(k));
      const d = DemoDB.load(); if (d.session) { d.session = null; DemoDB.save(d); }
      ['nadlanplus_myads', 'nadlanplus_keep'].forEach(k => localStorage.removeItem(k));
    } catch (e) { /* ignore */ }
  }
};
KEEP.check();
/* ----- חזרה לאתר אחרי כניסה עם Google, או מקישור במייל שנשלח בתבנית ברירת המחדל של Supabase -----
   האסימונים (או הודעת שגיאה) מגיעים בכתובת. מוציאים אותם ממנה לפני שהאתר מצייר משהו, וחוזרים לעמוד שממנו יצאו ל-Google.
   נכנסים לבד רק כשהכתובת מחזירה מפתח (gb) של ניסיון שהתחיל בדפדפן הזה בחצי השעה האחרונה. קישור ממייל מחכה ללחיצה (backFromLogin ב-app18), וכל השאר נדחה. */
function gTries() {   // ניסיונות כניסה עם Google שעוד פתוחים: מפתח אקראי ← לאן חוזרים ומה ממשיכים. אחד לכל לשונית
  let a = null; try { a = JSON.parse(localStorage.getItem('np_back')); } catch (e) { /* ignore */ }
  return Object.fromEntries(Object.entries(a && typeof a === 'object' ? a : {}).filter(([, x]) => x && Date.now() - x.t < 30 * 60e3));
}
const OA = (() => {
  const h = location.hash, s = new URLSearchParams(location.search), se = s.has('error') && (s.has('error_code') || s.has('error_description'));
  if (!se && !/[#&](access_token|error)=/.test(h)) return null;
  const q = new URLSearchParams(h.slice(h.lastIndexOf('#') + 1)), k = s.get('gb') || '', all = gTries(); let b = all[k] || null;
  delete all[k];
  try { if (Object.keys(all).length) localStorage.setItem('np_back', JSON.stringify(all)); else localStorage.removeItem('np_back'); sessionStorage.removeItem('np_next'); } catch (e) { /* ignore */ }   // מה שרצו לעשות שמור ב-b.next
  if (b && String(b.u).split(/[?#]/)[0] !== location.pathname) b = null;
  history.replaceState(null, '', b ? b.u : location.pathname + '#account');
  return { at: q.get('access_token'), rt: q.get('refresh_token'), type: q.get('type') || '', back: b, google: !!k, ok: false };
})();
const PHOTO_URLS = new Map();
async function demoPhotoUrl(k) {
  if (!k.startsWith('idb:')) return k;
  if (PHOTO_URLS.has(k)) return PHOTO_URLS.get(k);
  const b = await DemoDB.photos.get(k); const u = b ? URL.createObjectURL(b) : ''; PHOTO_URLS.set(k, u); return u;
}
const Demo = {
  mode: 'demo', listeners: [],
  async init() {},
  db() { const d = DemoDB.load(); d.users = d.users || []; d.listings = d.listings || []; d.ads = d.ads || []; d.seq = d.seq || 1; return d; },
  user() { if (SRV !== 'demo') return null; const d = this.db(); return d.users.find(u => u.id === d.session) || null; },   // באתר עם שרת אין משתמש עד שהחיבור מוכן
  profile() { return this.user(); },
  onChange(cb) { this.listeners.push(cb); },
  emit() { this.listeners.forEach(cb => cb(this.user())); },
  async signIn(email, meta = {}) {
    const d = this.db(), e = email.trim().toLowerCase();
    let u = d.users.find(x => x.email === e);
    if (!u) { u = { id: 'demo-' + Date.now().toString(36), email: e, role: ['owner', 'broker', 'developer', 'dealer'].includes(meta.role) ? meta.role : 'owner', full_name: meta.full_name || '', created_at: isoDay(Date.now()) }; d.users.push(u); }
    if (meta.admin) u.role = 'admin';                       // הדגמה בלבד: במסד האמיתי רק דרך SQL
    d.session = u.id; this.save(d); this.emit(); return { done: true };
  },
  async signOut() { const d = this.db(); d.session = null; this.save(d); this.emit(); },
  async _hash(pw) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('np-demo:' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); },
  async signUp(email, pw, meta = {}) {   // הדגמה: סיסמה נשמרת רק כגיבוב בדפדפן הזה
    const d = this.db(), e = email.trim().toLowerCase(); if (d.users.find(x => x.email === e && x.pw)) throw new Error('User already registered');
    let u = d.users.find(x => x.email === e);
    if (!u) { u = { id: 'demo-' + Date.now().toString(36), email: e, created_at: isoDay(Date.now()) }; d.users.push(u); }
    Object.assign(u, { role: meta.admin ? 'admin' : ['owner', 'broker', 'developer', 'dealer'].includes(meta.role) ? meta.role : 'owner', full_name: meta.full_name || u.full_name || '', pw: await this._hash(pw) });
    d.session = u.id; this.save(d); this.emit(); return { confirm: false };
  },
  async signInPassword(email, pw, meta = {}) {
    const d = this.db(), u = d.users.find(x => x.email === email.trim().toLowerCase());
    if (!u || (u.pw && u.pw !== await this._hash(pw))) throw new Error('Invalid login credentials');
    if (!u.pw) u.pw = await this._hash(pw);                 // משתמש הדגמה ישן בלי סיסמה: הסיסמה הראשונה נקבעת עכשיו
    if (meta.admin) u.role = 'admin'; d.session = u.id; this.save(d); this.emit();
  },
  async resetPassword() { /* בהדגמה אין מיילים */ },
  async updatePassword(pw) { const d = this.db(), u = d.users.find(x => x.id === d.session); if (u) { u.pw = await this._hash(pw); this.save(d); } },
  async signInGoogle() { throw new Error('demo'); },
  save(d) { DemoDB.save(d); },
  async saveProfile(p) { const d = this.db(), u = d.users.find(x => x.id === d.session); if (!u) throw new Error('not signed in'); ['full_name', 'phone', 'company', 'license_no', 'role', 'email_alerts'].forEach(k => { if (k in p) u[k] = p[k]; }); if (p.role === 'admin' && u.role !== 'admin') u.role = 'owner'; this.save(d); this.emit(); return u; },
  async myListings() { const d = this.db(); return d.listings.filter(l => l.owner_id === d.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async uploadPhotos(files) { const keys = []; for (const f of files) { const k = 'idb:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await DemoDB.photos.put(k, f); keys.push(k); } return keys; },
  async uploadVideo(file) { const k = 'idb:v' + Date.now().toString(36); await DemoDB.photos.put(k, file); return k; },
  async saveListing(row) {
    const d = this.db(), now = isoDay(Date.now()), me = this.user(); if (!me) throw new Error('not signed in');
    if (row.id) { const l = d.listings.find(x => x.id === row.id); if (!l || (l.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access'); Object.assign(l, row, { status: me.role === 'admin' ? (row.status || l.status) : 'pending', reject_reason: null, updated_at: now }); this.save(d); return l; }
    const l = { ...row, id: d.seq++, owner_id: me.id, status: 'pending', created_at: now, updated_at: now }; d.listings.push(l); this.save(d); return l;
  },
  async removeListing(id) { const d = this.db(), l = d.listings.find(x => x.id === id); if (l) { Object.assign(l, { status: 'removed', photos: [], video: null, plan: null }); l.updated_at = isoDay(Date.now()); this.save(d); } },
  async publicListings() {
    const d = this.db(), today = new Date().toISOString().slice(0, 10);
    return Promise.all(d.listings.filter(l => l.status === 'approved').map(async l => {
      const o = d.users.find(u => u.id === l.owner_id) || {};
      return { ...l, photos: await Promise.all((l.photos || []).map(demoPhotoUrl)), video: l.video ? await demoPhotoUrl(l.video) : null, plan: l.plan ? await demoPhotoUrl(l.plan) : null, premium: !!(o.premium_until && o.premium_until >= today), owner_role: o.role, company: ['broker', 'developer'].includes(o.role) ? o.company : null, broker_license: o.role === 'broker' ? o.license_no : null };
    }));
  },
  // ניהול
  async allListings(status) { const d = this.db(); return d.listings.filter(l => !status || l.status === status).map(l => ({ ...l, owner: d.users.find(u => u.id === l.owner_id) || null })).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async setListingStatus(id, status, reason) { const d = this.db(), l = d.listings.find(x => x.id === id); if (!l) return; l.status = status; l.reject_reason = status === 'rejected' ? (reason || '') : null; if (status === 'approved') l.approved_at = isoDay(Date.now()); this.save(d); },
  // מודעות רכב — אותם כללים כמו נכסים
  async myCars() { const d = this.db(); return (d.cars || []).filter(c => c.owner_id === d.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async saveCar(row) {
    const d = this.db(), now = isoDay(Date.now()), me = this.user(); if (!me) throw new Error('not signed in'); d.cars = d.cars || [];
    if (row.id) { const c = d.cars.find(x => x.id === row.id); if (!c || (c.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access'); Object.assign(c, row, { status: me.role === 'admin' ? (row.status || c.status) : 'pending', reject_reason: null, updated_at: now }); this.save(d); return c; }
    const c = { ...row, id: d.seq++, owner_id: me.id, status: 'pending', created_at: now, updated_at: now }; d.cars.push(c); this.save(d); return c;
  },
  async removeCar(id) { const d = this.db(), c = (d.cars || []).find(x => x.id === id); if (c) { Object.assign(c, { status: 'removed', photos: [], video: null }); c.updated_at = isoDay(Date.now()); this.save(d); } },
  async publicCars() {
    const d = this.db(), today = new Date().toISOString().slice(0, 10);
    return Promise.all((d.cars || []).filter(c => c.status === 'approved').map(async c => {
      const o = d.users.find(u => u.id === c.owner_id) || {};
      return { ...c, photos: await Promise.all((c.photos || []).map(demoPhotoUrl)), video: c.video ? await demoPhotoUrl(c.video) : null, premium: !!(o.premium_until && o.premium_until >= today), owner_role: o.role, company: ['dealer', 'broker', 'developer'].includes(o.role) ? o.company : null };
    }));
  },
  async allCars(status) { const d = this.db(); return (d.cars || []).filter(c => !status || c.status === status).map(c => ({ ...c, owner: d.users.find(u => u.id === c.owner_id) || null })).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async setCarStatus(id, status, reason) { const d = this.db(), c = (d.cars || []).find(x => x.id === id); if (!c) return; c.status = status; c.reject_reason = status === 'rejected' ? (reason || '') : null; if (status === 'approved') c.approved_at = isoDay(Date.now()); this.save(d); },
  // פרויקטים חדשים ודירות (יזמים)
  async myProjects() { const d = this.db(); return (d.projects || []).filter(p => p.owner_id === d.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async saveProject(row) {
    const d = this.db(), now = isoDay(Date.now()), me = this.user(); if (!me) throw new Error('not signed in'); d.projects = d.projects || [];
    if (!['developer', 'admin'].includes(me.role)) throw new Error('developers only');
    if (row.id) { const p = d.projects.find(x => x.id === row.id); if (!p || (p.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access'); Object.assign(p, row, { status: me.role === 'admin' ? (row.status || p.status) : 'pending', reject_reason: null, updated_at: now }); this.save(d); return p; }
    const p = { ...row, id: d.seq++, owner_id: me.id, status: 'pending', created_at: now, updated_at: now }; d.projects.push(p); this.save(d); return p;
  },
  async removeProject(id) { const d = this.db(), p = (d.projects || []).find(x => x.id === id); if (p) { Object.assign(p, { status: 'removed', photos: [], video: null }); p.updated_at = isoDay(Date.now()); this.save(d); } },
  async projectUnits(pid) { const d = this.db(); return (d.units || []).filter(u => u.project_id === pid); },
  async saveUnits(pid, rows) {   // מחליף את רשימת הדירות של הפרויקט (מה שלא נשלח — נמחק)
    const d = this.db(), me = this.user(), p = (d.projects || []).find(x => x.id === pid); if (!p || (p.owner_id !== me.id && me.role !== 'admin')) throw new Error('no access');
    const now = isoDay(Date.now()), was = new Map((d.units || []).filter(u => u.project_id === pid).map(u => [u.id, u.plan])); d.units = (d.units || []).filter(u => u.project_id !== pid);
    if (p.status === 'approved' && me.role !== 'admin' && rows.some(r => r.plan && r.plan !== was.get(r.id))) p.status = 'pending';   // תוכנית חדשה עוברת אישור, כמו בשרת (034)
    rows.forEach(r => d.units.push({ ...r, id: r.id || d.seq++, project_id: pid, updated_at: now })); this.save(d);
  },
  async setUnitStatus(id, status) { const d = this.db(), u = (d.units || []).find(x => x.id === id); if (u) { u.status = status; u.updated_at = isoDay(Date.now()); this.save(d); } },
  async publicProjects() {
    const d = this.db(), today = new Date().toISOString().slice(0, 10);
    return Promise.all((d.projects || []).filter(p => p.status === 'approved').map(async p => {
      const o = d.users.find(u => u.id === p.owner_id) || {};
      return { ...p, photos: await Promise.all((p.photos || []).map(demoPhotoUrl)), company: o.company || o.full_name || '', company_image: o.store_image || null, video: p.video ? await demoPhotoUrl(p.video) : null, premium: !!(o.premium_until && o.premium_until >= today),
        units: await Promise.all((d.units || []).filter(u => u.project_id === p.id).map(async u => ({ ...u, plan: u.plan ? await demoPhotoUrl(u.plan) : null }))) };
    }));
  },
  async allProjects(status) { const d = this.db(); return (d.projects || []).filter(p => !status || p.status === status).map(p => ({ ...p, owner: d.users.find(u => u.id === p.owner_id) || null, unitCount: (d.units || []).filter(u => u.project_id === p.id).length, plans: (d.units || []).filter(u => u.project_id === p.id && u.plan) })).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async setProjectStatus(id, status, reason) { const d = this.db(), p = (d.projects || []).find(x => x.id === id); if (!p) return; p.status = status; p.reject_reason = status === 'rejected' ? (reason || '') : null; if (status === 'approved') p.approved_at = isoDay(Date.now()); this.save(d); },
  // הודעות בין קונה למפרסם
  async sellerPhone(kind, id) {   // רק למודעה מאושרת, ורק אם המפרסם בחר להציג
    const d = this.db(), t = { home: d.listings, car: d.cars || [], project: d.projects || [] }[kind] || [], r = t.find(x => String(x.id) === String(id));
    if (!r || r.status !== 'approved' || r.show_phone === false) return null; const o = d.users.find(u => u.id === r.owner_id); return (o && o.phone) || null;
  },
  async startConversation(kind, item) {
    const d = this.db(), me = this.user(); if (!me) throw new Error('not signed in'); item = +item;
    const src = { home: d.listings, car: d.cars, project: d.projects }[kind] || [], it = src.find(x => x.id === item && x.status === 'approved'); if (!it) throw new Error('listing not found');
    if (it.owner_id === me.id) throw new Error('own listing');
    d.convs = d.convs || []; let c = d.convs.find(x => x.kind === kind && x.item_id === item && x.buyer_id === me.id);
    if (!c) { const title = kind === 'home' ? `${it.street}, ${it.city}` : kind === 'car' ? `${it.make} ${it.model} ${it.year}` : it.name; c = { id: d.seq++, kind, item_id: item, title, buyer_id: me.id, seller_id: it.owner_id, created_at: new Date().toISOString() }; c.last_at = c.created_at; d.convs.push(c); this.save(d); }
    return c.id;
  },
  async conversations() {
    const d = this.db(), me = this.user(); if (!me) return [];
    return (d.convs || []).filter(c => [c.buyer_id, c.seller_id].includes(me.id)).map(c => {
      const o = d.users.find(u => u.id === (c.buyer_id === me.id ? c.seller_id : c.buyer_id)) || {}, ms = (d.msgs || []).filter(m => m.conversation_id === c.id);
      return { ...c, other_name: o.company || o.full_name || 'משתמש', last: ms[ms.length - 1] || null, unread: ms.filter(m => m.sender_id !== me.id && !m.read_at).length, mine: c.seller_id === me.id ? 'seller' : 'buyer' };
    }).sort((a, b) => b.last_at.localeCompare(a.last_at));
  },
  async messages(cid) { const d = this.db(); return (d.msgs || []).filter(m => m.conversation_id === cid); },
  async sendMessage(cid, body) {
    const d = this.db(), me = this.user(), c = (d.convs || []).find(x => x.id === cid); if (!c || ![c.buyer_id, c.seller_id].includes(me.id)) throw new Error('no access');
    d.msgs = d.msgs || []; const now = new Date().toISOString(); d.msgs.push({ id: d.seq++, conversation_id: cid, sender_id: me.id, body: body.slice(0, 1000), created_at: now, read_at: null }); c.last_at = now; this.save(d);
  },
  async markRead(cid) { const d = this.db(), me = this.user(), now = new Date().toISOString(); (d.msgs || []).forEach(m => { if (m.conversation_id === cid && m.sender_id !== me.id && !m.read_at) m.read_at = now; }); this.save(d); },
  async ads(all) { const d = this.db(); return all ? d.ads : d.ads.filter(adActiveRow); },
  async saveAd(ad) { const d = this.db(); if (ad.id) { const a = d.ads.find(x => x.id === ad.id); Object.assign(a, ad); } else d.ads.push({ ...ad, id: d.seq++, created_at: isoDay(Date.now()) }); this.save(d); },
  async deleteAd(id) { const d = this.db(); d.ads = d.ads.filter(a => a.id !== id); this.save(d); },
  async leads() { try { return (JSON.parse(localStorage.getItem('nadlanplus_leads')) || []).map((r, i) => ({ id: i, type: r['סוג פנייה'] || r.form_type || '', data: r, handled: !!r._handled, created_at: r['נשלח'] || '' })).reverse(); } catch (e) { return []; } },
  async markLead(id, handled) { const a = JSON.parse(localStorage.getItem('nadlanplus_leads') || '[]'); if (a[id]) { a[id]._handled = handled; localStorage.setItem('nadlanplus_leads', JSON.stringify(a)); } },
  async addLead() { /* בהדגמה הפניות כבר נשמרות ב-submitLead */ },
  async users() { const d = this.db(); return d.users.map(u => ({ ...u, subscription: (d.subs || {})[u.id] || null, fc: (d.fcs || {})[u.id] || null })); },
  // מנויים (007_subscriptions.sql) — אותה לוגיקה כמו בפונקציות של המסד
  mySubscription() { const d = this.db(); return Promise.resolve((d.subs || {})[d.session] || null); },
  _syncPremium(d, uid) {
    const s = (d.subs || {})[uid], u = d.users.find(x => x.id === uid); if (!u) return;
    u.premium_until = s && s.plan === 'pro' && s.status === 'trialing' ? s.trial_ends_at.slice(0, 10) : s && s.plan === 'pro' && ['active', 'past_due'].includes(s.status) ? s.current_period_end.slice(0, 10) : null;
  },
  async startTrial(plan) {
    const d = this.db(); if (!d.session) throw new Error('not signed in'); d.subs = d.subs || {}; const cur = d.subs[d.session];
    if (cur && (cur.trial_used || ['active', 'past_due'].includes(cur.status))) throw new Error('trial used');
    d.subs[d.session] = { user_id: d.session, plan, status: 'trialing', trial_used: true, trial_ends_at: new Date(Date.now() + 14 * 864e5).toISOString(), current_period_end: null, cancel_at_period_end: false, created_at: new Date().toISOString() };
    this._syncPremium(d, d.session); this.save(d); this.emit();
  },
  async cancelSubscription() { const d = this.db(), s = (d.subs || {})[d.session]; if (!s) return; if (s.status === 'trialing') s.status = 'canceled'; else s.cancel_at_period_end = true; this._syncPremium(d, d.session); this.save(d); this.emit(); },
  async resumeSubscription() { const d = this.db(), s = (d.subs || {})[d.session]; if (s && ['active', 'past_due'].includes(s.status)) { s.cancel_at_period_end = false; this.save(d); this.emit(); } },
  // מנוי כונס נכסים לקונים (008_foreclosure_access.sql)
  async myFc() { const d = this.db(); return (d.fcs || {})[d.session] || null; },
  async demoPayFc() { const d = this.db(); d.fcs = d.fcs || {}; const cur = d.fcs[d.session], from = cur && new Date(cur.current_period_end) > new Date() ? new Date(cur.current_period_end) : new Date();
    d.fcs[d.session] = { user_id: d.session, status: 'active', current_period_end: new Date(from.getTime() + 30 * 864e5).toISOString(), cancel_at_period_end: false, provider: 'demo' }; this.save(d); this.emit(); },
  async startFcTrial(days) { const d = this.db(); d.fcs = d.fcs || {}; const c = d.fcs[d.session]; if (c && (c.trial_used || ['active', 'past_due'].includes(c.status))) throw new Error('trial used');
    d.fcs[d.session] = { user_id: d.session, status: 'trialing', trial_used: true, current_period_end: new Date(Date.now() + days * 864e5).toISOString(), cancel_at_period_end: false }; this.save(d); this.emit(); },
  async cancelFc() { const d = this.db(), s = (d.fcs || {})[d.session]; if (s) { if (s.status === 'trialing') s.status = 'canceled'; else s.cancel_at_period_end = true; this.save(d); this.emit(); } },
  async resumeFc() { const d = this.db(), s = (d.fcs || {})[d.session]; if (s) { s.cancel_at_period_end = false; this.save(d); this.emit(); } },
  async demoPay(plan) {   // הדגמה בלבד: מדמה תשלום מוצלח (בשרת האמיתי זה קורה רק מה-Webhook של חברת הסליקה)
    const d = this.db(); d.subs = d.subs || {}; const s = d.subs[d.session] || { user_id: d.session, trial_used: true, created_at: new Date().toISOString() };
    const from = s.status === 'trialing' && new Date(s.trial_ends_at) > new Date() ? new Date(s.trial_ends_at) : new Date();
    Object.assign(s, { plan, status: 'active', current_period_end: new Date(from.getTime() + 30 * 864e5).toISOString(), cancel_at_period_end: false, provider: 'demo' });
    d.subs[d.session] = s; this._syncPremium(d, d.session); this.save(d); this.emit();
  },
  async setUser(id, patch) { const d = this.db(), u = d.users.find(x => x.id === id); if (u) { Object.assign(u, patch); this.save(d); } }
};
const adActiveRow = a => a.approved && (!a.start_date || a.start_date <= new Date().toISOString().slice(0, 10)) && (!a.end_date || a.end_date >= new Date().toISOString().slice(0, 10));

/* ----- מנוע Supabase ----- */
const Live = {
  mode: 'live', sb: null, session: null, prof: null, listeners: [],
  async init() {
    const { createClient } = await import(SB_CDN);
    // implicit: קישור במייל (אישור / איפוס) עובד גם אם נפתח בדפדפן או במכשיר אחר
    this.sb = createClient(CONFIG.supabase.url, CONFIG.supabase.key, { auth: { persistSession: true, detectSessionInUrl: false, flowType: 'implicit' } });   // אסימונים שבכתובת: OA
    if (OA && OA.back && OA.at) OA.ok = await this.useTokens(OA.at, OA.rt).then(() => true, ex => { console.warn('כניסה עם Google', ex); return false; });
    const { data } = await this.sb.auth.getSession(); this.session = data.session; await this.loadProfile();
    this.sb.auth.onAuthStateChange(async (ev, s) => { this.session = s; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user()));
      if (ev === 'SIGNED_IN' && sessionStorage.getItem('np_next')) setTimeout(() => { if (sessionStorage.getItem('np_next')) afterLogin(); }, 300); });   // החלון כבר המשיך? לא פעמיים
  },
  async loadProfile() {   // חידוש חיבור או תקלת רשת לא מוחקים פרופיל שכבר נטען
    const id = this.session && this.session.user.id; if (!id) { this.prof = null; return; }
    if (this.prof && this.prof.id !== id) this.prof = null;
    const { data, error } = await this.sb.from('profiles').select('*').eq('id', id).maybeSingle();
    if (!this.session || this.session.user.id !== id || (error && this.prof)) return;   // בינתיים התחלף משתמש, או שהבקשה נכשלה
    this.prof = data ? { ...data, email: this.session.user.email } : null;
  },
  user() { return this.session ? (this.prof || { id: this.session.user.id, email: this.session.user.email, role: 'owner' }) : null; },
  profile() { return this.user(); },
  onChange(cb) { this.listeners.push(cb); },
  async signIn(email, meta = {}) {
    const { error } = await this.sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: this._back(), data: { role: meta.role || 'owner', full_name: meta.full_name || '' } } });
    if (error) throw error; return { done: false, sent: true };
  },
  async signOut() { await this.sb.auth.signOut({ scope: 'local' }); },   // רק המכשיר הזה, וגם בלי רשת. ברירת המחדל של הספרייה מנתקת את כל המכשירים
  _back() { return location.origin + location.pathname.replace(/[^/]*$/, ''); },   // בלי #: השרת מוסיף אחריו את האסימונים
  async useTokens(access_token, refresh_token) { const { error } = await this.sb.auth.setSession({ access_token, refresh_token }); if (error) throw error; },
  async signUp(email, password, meta = {}) {
    const { data, error } = await this.sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: this._back(), data: { role: meta.role || 'owner', full_name: meta.full_name || '' } } });
    if (error) throw error; if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('User already registered');
    return { confirm: !data.session };
  },
  async signInPassword(email, password) { const { error } = await this.sb.auth.signInWithPassword({ email: email.trim(), password }); if (error) throw error; },
  async resetPassword(email) { const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: this._back() }); if (error) throw error; },
  async updatePassword(password) { const { error } = await this.sb.auth.updateUser({ password }); if (error) throw error; this.sb.auth.signOut({ scope: 'others' }).catch(() => { }); },   // מי שנכנס קודם במכשיר אחר מתנתק ממנו
  async verifyLink(token_hash, type) { const { error } = await this.sb.auth.verifyOtp({ token_hash, type }); if (error) throw error; },
  async signInGoogle(o = {}) {   // o.next / o.role — מה לעשות אחרי החזרה. העמוד שממנו יוצאים נשמר ב-np_back תחת מפתח אקראי, שחוזר בכתובת (ראו OA)
    const drop = ['doc', 'open', 'gb', ...(o.next ? ['l', 'listing', 'car', 'prj', 'agency', 'agent', 'dealer'] : [])];   // בלי לפתוח שוב את החלון שממנו יצאו
    const s = location.search.slice(1).split('&').filter(p => p && !drop.includes(p.split('=')[0])).join('&'), page = location.pathname + (s ? '?' + s : ''), k = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('np_back', JSON.stringify({ ...gTries(), [k]: { t: Date.now(), u: page + location.hash, next: o.next || '', role: o.role || '', tab: o.tab || 'login' } }));
    const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + page + (s ? '&' : '?') + 'gb=' + k, queryParams: { prompt: 'select_account' } } }); if (error) throw error;
  },
  async saveProfile(p) { const { data, error } = await this.sb.from('profiles').update(p).eq('id', this.session.user.id).select().single(); if (error) throw error; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user())); return data; },
  async myListings() { const { data, error } = await this.sb.from('listings').select('*').eq('owner_id', this.session.user.id).order('updated_at', { ascending: false }); if (error) throw error; return data; },
  async uploadPhotos(files, plan) {   // plan: תוכנית דירה — בלי עותק לתצוגה המקדימה
    const out = [];
    for (const f of files) {   // חבילה 4: שלושה גדלים (1600 / 800 / 400). הראשי נשמר במודעה, הקטנים לפי השם (_h-800 / _h-400)
      const ext = f.type === 'image/webp' ? 'webp' : 'jpg', base = `${this.session.user.id}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}_h`;
      const put = async (p, b) => { const { error } = await this.sb.storage.from('listing-photos').upload(p, b, { contentType: b.type || f.type, upsert: false }); if (error) throw error; };
      await put(`${base}.${ext}`, f);
      try {
        const bm = await toBitmap(f), enc = async (w, jpg) => { const b = await encode(bm, w, jpg); return [`${base}-${w}.${b.type === 'image/webp' ? 'webp' : 'jpg'}`, b]; };
        const small = await Promise.all([enc(800), enc(400), ...(!plan && ext === 'webp' ? [enc(800, true)] : [])]);   // _h-800.jpg: לתמונה של קישור ששותף (hosting/preview.mjs), כי לא כל אפליקציה מציגה WebP. נמחק עם השאר (phAll, queue_files)
        if (bm.close) bm.close(); await Promise.all(small.map(([p, b]) => put(p, b)));
      } catch (e) { console.warn('גדלים קטנים', e); }
      out.push(this.sb.storage.from('listing-photos').getPublicUrl(`${base}.${ext}`).data.publicUrl);
    }
    return out;
  },
  async uploadVideo(f) {   // סרטון קצר ל-Reels: bucket נפרד (002_cars_reels.sql)
    const ext = f.type === 'video/webm' ? 'webm' : f.type === 'video/quicktime' ? 'mov' : 'mp4', path = `${this.session.user.id}/${Date.now().toString(36)}.${ext}`;
    const { error } = await this.sb.storage.from('listing-videos').upload(path, f, { contentType: f.type, upsert: false }); if (error) throw error;
    return this.sb.storage.from('listing-videos').getPublicUrl(path).data.publicUrl;
  },
  /* ניקוי אחסון (אריאל, 10.12.2026): תמונות/סרטון/תוכנית שהוסרו ממודעה, או של מודעה שנמחקה, נמחקים מהשרת */
  _files(r) { return r ? [...(r.photos || []), r.video, r.plan].filter(Boolean) : []; },
  async _rmFiles(urls) {
    const by = {};
    urls.flatMap(phAll).forEach(u => { const m = /\/storage\/v1\/object\/public\/(listing-photos|listing-videos)\/([^?#]+)/.exec(String(u)); if (m) (by[m[1]] = by[m[1]] || []).push(decodeURIComponent(m[2])); });
    for (const [b, paths] of Object.entries(by)) { try { const { error } = await this.sb.storage.from(b).remove(paths); if (error) console.warn('ניקוי אחסון', error); } catch (e) { console.warn('ניקוי אחסון', e); } }
  },
  async _oldRow(table, id) { if (!id) return null; const { data } = await this.sb.from(table).select('*').eq('id', id).maybeSingle(); return data || null; },
  async _afterSave(old, fields) { if (!old) return; const keep = new Set(this._files({ ...old, ...fields })); await this._rmFiles(this._files(old).filter(u => !keep.has(u))); },
  async saveListing(row) {
    const { id, status, owner, ...fields } = row, old = await this._oldRow('listings', id);
    const q = id ? this.sb.from('listings').update(this.user().role === 'admin' ? (status ? { ...fields, status } : fields) : { ...fields, status: 'pending' }).eq('id', id) : this.sb.from('listings').insert(fields);
    const { data, error } = await q.select().single(); if (error) throw error; await this._afterSave(old, fields); return data;
  },
  async removeListing(id) { const old = await this._oldRow('listings', id); await this._takeDown('listings', id, old); await this._rmFiles(this._files(old)); },
  /* הורדה: הקבצים נמחקים מהאחסון, ולכן גם הכתובות שלהם יורדות מהמודעה (אחרת "פרסום מחדש" חזר עם תמונות שבורות) */
  async _takeDown(table, id, old) {
    const f = { status: 'removed' }; if (old) { f.photos = []; ['video', 'plan'].forEach(k => { if (old[k]) f[k] = null; }); }
    const { error } = await this.sb.from(table).update(f).eq('id', id); if (error) throw error;
  },
  async publicListings() { const { data, error } = await this.sb.from('public_listings').select('*').order('approved_at', { ascending: false }).limit(500); if (error) throw error; return data; },
  async allListings(status) { let q = this.sb.from('listings').select('*, owner:profiles(id, full_name, phone, role, company, license_no)').order('updated_at', { ascending: false }).limit(300); if (status) q = q.eq('status', status); const { data, error } = await q; if (error) throw error; return data; },
  async setListingStatus(id, status, reason) { const { error } = await this.sb.from('listings').update({ status, reject_reason: status === 'rejected' ? reason || null : null }).eq('id', id); if (error) throw error; },
  // מודעות רכב (003_car_listings.sql)
  async myCars() { const { data, error } = await this.sb.from('car_listings').select('*').eq('owner_id', this.session.user.id).order('updated_at', { ascending: false }); if (error) throw error; return data; },
  async saveCar(row) {
    const { id, status, owner, ...fields } = row, old = await this._oldRow('car_listings', id);
    const q = id ? this.sb.from('car_listings').update(this.user().role === 'admin' ? (status ? { ...fields, status } : fields) : { ...fields, status: 'pending' }).eq('id', id) : this.sb.from('car_listings').insert(fields);
    const { data, error } = await q.select().single(); if (error) throw error; await this._afterSave(old, fields); return data;
  },
  async removeCar(id) { const old = await this._oldRow('car_listings', id); await this._takeDown('car_listings', id, old); await this._rmFiles(this._files(old)); },
  async publicCars() { const { data, error } = await this.sb.from('public_car_listings').select('*').order('approved_at', { ascending: false }).limit(500); if (error) throw error; return data; },
  async allCars(status) { let q = this.sb.from('car_listings').select('*, owner:profiles(id, full_name, phone, role, company, license_no)').order('updated_at', { ascending: false }).limit(300); if (status) q = q.eq('status', status); const { data, error } = await q; if (error) throw error; return data; },
  async setCarStatus(id, status, reason) { const { error } = await this.sb.from('car_listings').update({ status, reject_reason: status === 'rejected' ? reason || null : null }).eq('id', id); if (error) throw error; },
  // פרויקטים ודירות (004_projects_units.sql)
  async myProjects() { const { data, error } = await this.sb.from('projects').select('*').eq('owner_id', this.session.user.id).order('updated_at', { ascending: false }); if (error) throw error; return data; },
  async saveProject(row) {
    const { id, status, owner, unitCount, ...fields } = row, old = await this._oldRow('projects', id);
    const q = id ? this.sb.from('projects').update(this.user().role === 'admin' ? (status ? { ...fields, status } : fields) : { ...fields, status: 'pending' }).eq('id', id) : this.sb.from('projects').insert(fields);
    const { data, error } = await q.select().single(); if (error) throw error; await this._afterSave(old, fields); return data;
  },
  async removeProject(id) {
    const old = await this._oldRow('projects', id), units = await this.projectUnits(id).catch(() => []);
    const plans = units.map(u => u.plan).filter(Boolean);
    await this._takeDown('projects', id, old);
    if (plans.length) { const { error } = await this.sb.from('units').update({ plan: null }).eq('project_id', id); if (error) console.warn('תוכניות הדירות', error); }
    await this._rmFiles([...this._files(old), ...plans]);
  },
  async projectUnits(pid) { const { data, error } = await this.sb.from('units').select('*').eq('project_id', pid); if (error) throw error; return data; },
  async saveUnits(pid, rows) {
    const oldPlans = (await this.projectUnits(pid).catch(() => [])).map(u => u.plan).filter(Boolean);
    const keep = rows.filter(r => r.id).map(r => r.id);
    let q = this.sb.from('units').delete().eq('project_id', pid); if (keep.length) q = q.not('id', 'in', `(${keep.join(',')})`);
    const { error: e1 } = await q; if (e1) throw e1;
    const upd = rows.filter(r => r.id), ins = rows.filter(r => !r.id).map(({ id, ...r }) => ({ ...r, project_id: pid }));
    for (const { id, updated_at, project_id, ...r } of upd) { const { error } = await this.sb.from('units').update(r).eq('id', id); if (error) throw error; }   // id נוצר אוטומטית — לא שולחים אותו ב-upsert
    if (ins.length) { const { error } = await this.sb.from('units').insert(ins); if (error) throw error; }
    const now = new Set(rows.map(r => r.plan).filter(Boolean)); await this._rmFiles(oldPlans.filter(u => !now.has(u)));   // תוכניות של דירות שנמחקו/הוחלפו
  },
  async setUnitStatus(id, status) { const { error } = await this.sb.from('units').update({ status }).eq('id', id); if (error) throw error; },
  async publicProjects() {
    const [{ data: ps, error: e1 }, { data: us, error: e2 }] = await Promise.all([this.sb.from('public_projects').select('*').limit(200), this.sb.from('public_units').select('*').limit(5000)]);
    if (e1) throw e1; if (e2) throw e2; return ps.map(p => ({ ...p, units: us.filter(u => u.project_id === p.id) }));
  },
  async allProjects(status) { let q = this.sb.from('projects').select('*, owner:profiles(id, full_name, phone, role, company), units(count), plans:units(plan)').not('plans.plan', 'is', null).order('updated_at', { ascending: false }).limit(200); if (status) q = q.eq('status', status); const { data, error } = await q; if (error) throw error; return data.map(p => ({ ...p, unitCount: (p.units && p.units[0] && p.units[0].count) || 0 })); },
  async setProjectStatus(id, status, reason) { const { error } = await this.sb.from('projects').update({ status, reject_reason: status === 'rejected' ? reason || null : null }).eq('id', id); if (error) throw error; },
  // הודעות (005_messages.sql)
  async sellerPhone(kind, id) { const { data, error } = await this.sb.rpc('listing_phone', { p_kind: kind, p_id: +id }); if (error) throw error; return data || null; },
  async startConversation(kind, item) { const { data, error } = await this.sb.rpc('start_conversation', { p_kind: kind, p_item: +item }); if (error) throw error; return data; },
  async conversations() {
    const me = this.session && this.session.user.id; if (!me) return [];
    const { data: cs, error } = await this.sb.from('conversations').select('*').order('last_at', { ascending: false }).limit(200); if (error) throw error;
    if (!cs.length) return [];
    const ids = cs.map(c => c.id);
    const [{ data: names }, { data: ms }] = await Promise.all([this.sb.rpc('conversation_names', { cids: ids }), this.sb.from('messages').select('id, conversation_id, sender_id, body, created_at, read_at').in('conversation_id', ids).order('created_at', { ascending: true }).limit(3000)]);
    return cs.map(c => { const m = (ms || []).filter(x => x.conversation_id === c.id);
      return { ...c, other_name: ((names || []).find(n => n.id === c.id) || {}).other_name || 'משתמש', last: m[m.length - 1] || null, unread: m.filter(x => x.sender_id !== me && !x.read_at).length, mine: c.seller_id === me ? 'seller' : 'buyer' }; });
  },
  async messages(cid) { const { data, error } = await this.sb.from('messages').select('*').eq('conversation_id', cid).order('created_at', { ascending: true }).limit(500); if (error) throw error; return data; },
  async sendMessage(cid, body) { const { error } = await this.sb.from('messages').insert({ conversation_id: cid, body: body.slice(0, 1000) }); if (error) throw error; },
  async markRead(cid) { const { error } = await this.sb.from('messages').update({ read_at: new Date().toISOString() }).eq('conversation_id', cid).neq('sender_id', this.session.user.id).is('read_at', null); if (error) throw error; },
  async ads(all) { const { data, error } = await this.sb.from('ads').select('*').order('created_at', { ascending: false }); if (error) throw error; return all ? data : data.filter(adActiveRow); },
  async saveAd(ad) { const { id, created_at, ...f } = ad; const { error } = id ? await this.sb.from('ads').update(f).eq('id', id) : await this.sb.from('ads').insert(f); if (error) throw error; },
  async deleteAd(id) { const { error } = await this.sb.from('ads').delete().eq('id', id); if (error) throw error; },
  async leads() { const { data, error } = await this.sb.from('leads').select('*').order('created_at', { ascending: false }).limit(300); if (error) throw error; return data; },
  async markLead(id, handled) { const { error } = await this.sb.from('leads').update({ handled }).eq('id', id); if (error) throw error; },
  async addLead(type, data) { const { error } = await this.sb.from('leads').insert({ type, data }); if (error) throw error; },   // שגיאה = לא נשמר: הטופס מציג שגיאה ושומר את מה שהוקלד
  async users() { const { data, error } = await this.sb.from('profiles').select('*, subscription:subscriptions(*), fc:fc_subscriptions(*)').order('created_at', { ascending: false }); if (error) throw error; return data.map(u => ({ ...u, subscription: Array.isArray(u.subscription) ? u.subscription[0] || null : u.subscription, fc: Array.isArray(u.fc) ? u.fc[0] || null : u.fc })); },
  async myFc() { if (!this.session) return null; const { data, error } = await this.sb.from('fc_subscriptions').select('*').eq('user_id', this.session.user.id).maybeSingle(); if (error) throw error; return data; },
  async startFcTrial() { const { error } = await this.sb.rpc('start_fc_trial'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
  async cancelFc() { const { error } = await this.sb.rpc('cancel_fc'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
  async resumeFc() { const { error } = await this.sb.rpc('resume_fc'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
  async mySubscription() { if (!this.session) return null; const { data, error } = await this.sb.from('subscriptions').select('*').eq('user_id', this.session.user.id).maybeSingle(); if (error) throw error; return data; },
  async startTrial(plan) { const { error } = await this.sb.rpc('start_trial', { p_plan: plan }); if (error) throw error; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user())); },
  async cancelSubscription() { const { error } = await this.sb.rpc('cancel_subscription'); if (error) throw error; await this.loadProfile(); this.listeners.forEach(cb => cb(this.user())); },
  async resumeSubscription() { const { error } = await this.sb.rpc('resume_subscription'); if (error) throw error; this.listeners.forEach(cb => cb(this.user())); },
  async setUser(id, patch) { const { error } = await this.sb.from('profiles').update(patch).eq('id', id); if (error) throw error; }
};

/* קובץ שכבר עלה לא עולה שוב כשהשמירה נכשלה ולוחצים שוב (נכס, רכב ופרויקט). UP_DONE.delete(f) אחרי שהקובץ נמחק מהאחסון */
const UP_DONE = new WeakMap();
for (const E of [Live, Demo]) {
  const vid = E.uploadVideo, ph = E.uploadPhotos;
  E.uploadVideo = async function (f) { if (!UP_DONE.has(f)) UP_DONE.set(f, await vid.call(this, f)); return UP_DONE.get(f); };
  E.uploadPhotos = async function (files, plan) { const out = []; for (const f of files) { if (!UP_DONE.has(f)) UP_DONE.set(f, (await ph.call(this, [f], plan))[0]); out.push(UP_DONE.get(f)); } return out; };
}
/* החיבור לשרת: wait = עוד מתחברים, up = מחובר, down = לא הצלחנו להתחבר. demo = אין שרת, או ‎?demo בבדיקה מקומית */
const SB_ON = !!(CONFIG.supabase && CONFIG.supabase.url && CONFIG.supabase.key) && !(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]demo\b/.test(location.search));
let SRV = SB_ON ? 'wait' : 'demo', srvWant = null, srvDone; const SRV_READY = new Promise(r => { srvDone = r; });
/* כניסה, פרסום או הודעה לפני שהחיבור מוכן: חלון קטן שממתין לו, ואז ממשיכים. בלי זה נפתח חלון של מצב ההדגמה, ומי שנרשם בו נרשם רק בדפדפן שלו */
function whenServer(fn) {
  if (SRV === 'up' || SRV === 'demo') { fn(); return; }
  openDlg('html', { html: SRV === 'down' ? '<h3 id="dlgTitle">אין חיבור לשרת כרגע</h3><p class="tv-sub">כדי להיכנס, להירשם או לפרסם צריך חיבור.</p><p class="tv-sub">בדקו את החיבור לאינטרנט ונסו שוב.</p><button type="button" class="btn btn-primary btn-lg" data-srv-retry><i class="ti ti-refresh"></i>לנסות שוב</button>'
    : '<h3 id="dlgTitle">מתחברים…</h3><p class="tv-sub srv-wait" role="status"><i class="ti ti-loader-2" aria-hidden="true"></i>עוד רגע ממשיכים.</p>' });
  srvWant = SRV === 'wait' ? fn : null;
}
function srvGo() {   // החיבור מוכן (או נכשל): ממשיכים את מה שביקשו, אם החלון עוד פתוח
  const fn = srvWant; srvWant = null; if (!fn || !dlg.open || !$('.srv-wait', dlgBody)) return;
  dlg.addEventListener('close', () => setTimeout(() => whenServer(fn), 0), { once: true }); closeDlg();
}
document.addEventListener('click', e => { if (e.target.closest('[data-srv-retry]')) location.reload(); });
let Backend = Demo;
const backendLive = () => Backend.mode === 'live';

/* ----- מודעות מאושרות של משתמשים → נכסים באתר ----- */
// שדות שמשתמש הקליד (רחוב, עיר, יצרן, שם פרויקט…): בלי < > — שלא יהפכו לקוד בדף גם אם במקום כלשהו חסר escH (התיאור תמיד עם escH)
function noTags(r) {
  const o = {}, c = v => typeof v === 'string' ? v.replace(/[<>]/g, '') : v;
  for (const k in r) o[k] = k === 'description' ? r[k] : Array.isArray(r[k]) && k === 'tags' ? r[k].map(c) : c(r[k]);
  return o;
}
function toSiteListing(r) {
  r = noTags(r);
  const c = CITY_CENTER[r.city] || [32.0853, 34.7818], h = (Number(String(r.id).replace(/\D/g, '')) || 1) * 2654435761 % 1000 / 1000;
  const mode = r.mode, rent = mode === 'rent' || (mode === 'commercial' && r.sub === 'rent');
  return { id: 'u' + r.id, user: true, mode, sub: mode === 'commercial' ? (r.sub || 'rent') : mode === 'business' ? 'sale' : undefined, kind: r.kind || undefined, unit: rent ? 'month' : undefined,
    street: r.street, hood: r.hood || r.city, community: r.community || '', city: r.city, price: r.price, rooms: r.rooms != null ? +r.rooms : 0, sqm: r.sqm || 0, floor: r.floor != null ? r.floor : 0,
    days: daysAgo(r.updated_at || r.approved_at), bumpAt: bumpTime(r), tags: r.tags || [], match: null, photos: (r.photos || []).filter(Boolean), video: r.video || null, plan: r.plan || null, description: r.description || '', demand: 50, deal: 0,
    premium: r.premium ? 1 : 0, company: r.company || '', broker_license: r.broker_license || '', owner_role: r.owner_role || '',
    ...(r.lat != null && r.lng != null ? { lat: +r.lat, lng: +r.lng, approx: !r.loc_exact, locArea: !r.loc_exact } : { lat: c[0] + (h - .5) * .012, lng: c[1] + (((h * 7) % 1) - .5) * .012, approx: true }) };   // המיקום שהמפרסם סימן; בלי — משוער לפי מרכז העיר
}
async function loadUserListings() {
  try {
    const rows = await Backend.publicListings();
    for (let i = LISTINGS.length - 1; i >= 0; i--) if (LISTINGS[i].user) LISTINGS.splice(i, 1);
    rows.forEach(r => LISTINGS.push(toSiteListing(r)));
    renderAll(); if (typeof renderHomeFeed === 'function') renderHomeFeed();
    dispatchEvent(new Event('np:listings'));
  } catch (e) { console.warn('טעינת מודעות משתמשים נכשלה', e); }
}
/* ----- מודעות רכב מאושרות של משתמשים → מדור רכב ו-Reels ----- */
const CAR_COLORS = ['#C9CED6', '#2F3A4A', '#7A1F2B', '#3D6E8C', '#55606E', '#F2F2F0'];
function toSiteCar(r) {
  r = noTags(r);
  const n = Number(r.id) || 1;
  return { id: 'uc' + r.id, user: true, make: r.make, model: r.model, year: r.year, hand: r.hand != null ? r.hand : 1, km: r.km || 0, price: r.price, city: r.city,
    body: r.body || 'family', fuel: r.fuel || '', gear: r.gear || '', plate: r.plate || '', description: r.description || '', color: CAR_COLORS[n % CAR_COLORS.length],
    days: daysAgo(r.updated_at || r.approved_at), bumpAt: bumpTime(r), premium: r.premium ? 1 : 0, photos: (r.photos || []).filter(Boolean), video: r.video || null,
    company: r.company || '', owner_role: r.owner_role || '' };
}
async function loadUserCars() {
  if (typeof CAR_LISTINGS === 'undefined') return;
  try {
    const rows = await Backend.publicCars();
    for (let i = CAR_LISTINGS.length - 1; i >= 0; i--) if (CAR_LISTINGS[i].user) CAR_LISTINGS.splice(i, 1);
    rows.forEach(r => CAR_LISTINGS.push(toSiteCar(r)));
    if (typeof renderCars === 'function') renderCars();
    dispatchEvent(new Event('np:cars'));
  } catch (e) { console.warn('טעינת מודעות רכב נכשלה', e); }
}
async function initBackend() {
  let down = false;
  if (SB_ON) {
    try { await Live.init(); Backend = Live; Demo.listeners.forEach(cb => Live.listeners.push(cb)); }   // מאזינים שנרשמו לפני ההחלפה (הודעות, כונס)
    catch (e) { console.warn('Supabase לא נטען', e); down = true; HF.down = !DEMO_MODE; setTimeout(() => toast('אין חיבור לשרת כרגע. בדקו את החיבור לאינטרנט ורעננו את הדף.'), 800); }
  }
  const lists = (async () => {
    await loadUserListings(); loadUserCars(); if (typeof loadProjects === 'function') loadProjects();
    if (typeof loadAds === 'function') loadAds();
  })();
  await Promise.race([lists, new Promise(r => setTimeout(r, 4000))]);   // המודעות קודם (אחרי כניסה אפשר לחזור להודעה על מודעה), אבל שרת איטי לא מעכב את הכניסה
  if (SB_ON) SRV = down ? 'down' : 'up';
  if (typeof initAccount === 'function') initAccount();
  srvDone(); srvGo();
  await lists;
}
