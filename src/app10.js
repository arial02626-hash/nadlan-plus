/* =====================================================================
   סיור וירטואלי — שלב 2, גרסת מבחן שוק (docs/סיור_וירטואלי_תלת_מימד.md)
   בלי עיבוד בשרת שלנו (עולה כסף; מחכה להחלטה אחרי מבחן השוק):
   - הדרכת צילום וסריקה בעברית
   - העלאת סיור תלת־ממדי (Gaussian Splat) שנוצר באפליקציה חינמית: Polycam / Luma / Scaniverse
   - צופה תלת־ממדי בספריית Spark (MIT). Spark ו-three.js 0.180 נטענים רק כשפותחים סיור כזה
     (מוגדרים ב-importmap ב-build.py)
   - טופס "רוצה סיור כזה לנכס שלך" למדידת ביקוש
   ===================================================================== */
const SPLAT_EXT = /\.(spz|ply|splat|ksplat|sog)$/i;
const SPLAT_WARN_MB = 30, SPLAT_MAX_MB = 150;   // יעד מובייל 15–30MB לפי האפיון

FORMS.tour3d = { title: 'סיור תלת־ממדי לנכס שלך', intro: 'אנחנו בודקים אם להפעיל שירות שהופך סרטון מהטלפון לסיור תלת־ממדי. השאירו פרטים ונחזור אליכם כשייפתח.', fields: [F.name, F.phone, F.email, { n: 'what', l: 'מה הנכס?', t: 'select', o: ['דירה למכירה', 'דירה להשכרה', 'נכס מסחרי', 'פרויקט חדש'] }], submit: 'אני רוצה' };

/* ----- הדרכת צילום ----- */
function guideHTML(back) {
  return `<h3 id="dlgTitle">איך יוצרים סיור תלת־ממדי</h3>
  <p class="tv-sub">בשלב הזה יוצרים את הסיור באפליקציה חינמית בטלפון ומעלים אותו ל-NexIL.</p>
  <ol class="sg-steps">
    <li><b>מורידים אפליקציית סריקה</b><span>Polycam, Luma או Scaniverse. בכולן אפשר ליצור סיור תלת־ממדי (Gaussian Splat) מסרטון או מצילום רציף.</span></li>
    <li><b>מצלמים לפי הכללים למטה</b><span>3–10 דקות לכל קומה. עדיף לצלם כל חדר בנפרד אם הדירה גדולה.</span></li>
    <li><b>מייצאים קובץ</b><span>באפליקציה בוחרים ייצוא בפורמט <span dir="ltr">.spz</span> (הכי קטן) או <span dir="ltr">.ply</span>. אפשר גם להעתיק קישור שיתוף ולהדביק אותו בלשונית "קישור לסיור".</span></li>
    <li><b>מעלים בדף הנכס</b><span>"הוספת סיור" ← "סיור תלת־ממדי". הסיור יעלה לאתר רק אחרי אישור.</span></li></ol>
  <h4 class="sg-h">כללי צילום</h4>
  <ul class="sg-tips">
    <li><i class="ti ti-aperture"></i>עדשה רחבה (0.5×) אם יש בטלפון</li>
    <li><i class="ti ti-walk"></i>הליכה איטית מאוד, בלי תנועות חדות</li>
    <li><i class="ti ti-rotate-360"></i>לאורך הקירות ובאלכסונים, כל פינה מכמה כיוונים</li>
    <li><i class="ti ti-sun"></i>אור יום, כל האורות דולקים, וילונות פתוחים</li>
    <li><i class="ti ti-user-off"></i>בלי אנשים ובעלי חיים בצילום</li>
    <li><i class="ti ti-mirror"></i>מכסים מראות וחלונות מבריקים ככל האפשר</li>
    <li><i class="ti ti-lock"></i>מסתירים מסמכים, תמונות משפחה ופרטים מזהים</li></ul>
  <div class="tv-actions"><button class="btn btn-primary" data-open="tour3d"><i class="ti ti-video"></i>רוצה שנעשה את זה בשבילי</button>${back ? '<button class="btn btn-line" data-back>חזרה</button>' : ''}</div>
  <p class="tv-note">כפתור "רוצה שנעשה את זה בשבילי" עוזר לנו לבדוק ביקוש לשירות שיהפוך סרטון לסיור. השירות עוד לא פעיל.</p>`;
}
function openGuide(back) { openDlg('html', { wide: true, kind: 'guide', html: guideHTML(back) }); }

/* ----- עורך: לשונית "סיור תלת־ממדי" (נקרא מ-edRender ב-app9) ----- */
function splatEditorHTML() {
  const f = ED.splat;
  return `<div class="ed-grid"><div>
    <label class="ed-drop"><input type="file" id="edSplat" accept=".spz,.ply,.splat,.ksplat,.sog"><i class="ti ti-cube-3d-sphere"></i><b>העלאת קובץ סיור תלת־ממדי</b><span>קובץ <span dir="ltr">.spz / .ply / .splat / .ksplat / .sog</span> מאפליקציית סריקה. עד ${SPLAT_MAX_MB}MB, ועדיף עד ${SPLAT_WARN_MB}MB כדי שייטען מהר בטלפון.</span></label>
    ${f ? `<p class="ed-file"><i class="ti ti-file-3d"></i><span dir="ltr">${escH(f.fileName)}</span> · ${(f.size / 1048576).toFixed(1)}MB${f.size > SPLAT_WARN_MB * 1048576 ? ' · <span class="tv-err">כבד לטלפון — מומלץ לייצא כ-.spz</span>' : ''}</p>` : ''}
    <p class="tv-hint">אין לכם קובץ? <button class="lnk" data-guide>איך יוצרים סיור תלת־ממדי</button></p></div>
    <div>${f ? '<div id="edSplatView"></div><p class="tv-hint">אם הסיור מופיע הפוך, לחצו על כפתור ההיפוך. הבחירה נשמרת.</p>' : '<div class="ed-empty"><i class="ti ti-cube-3d-sphere"></i><p>כאן תופיע תצוגה של הסיור.</p></div>'}</div></div>`;
}
function splatEditorMount() {
  if (ED.splat) mountSplat($('#edSplatView'), ED.splat, { onFlip: v => { ED.splat.flip = v; } });
}
function splatPick(file) {
  if (!file) return;
  if (!SPLAT_EXT.test(file.name)) { toast('סוג קובץ לא נתמך. צריך .spz, .ply, .splat, .ksplat או .sog'); return; }
  if (file.size > SPLAT_MAX_MB * 1048576) { toast(`הקובץ גדול מ-${SPLAT_MAX_MB}MB. ייצאו מחדש כ-.spz או באיכות נמוכה יותר.`); return; }
  ED.splat = { file, fileName: file.name, size: file.size, flip: true };
  edRender();
}

/* ----- הצופה התלת־ממדי ----- */
let SPLAT_VIEW = null, SPARK_NS = null;
function loadSpark() {
  if (SPARK_NS) return Promise.resolve(SPARK_NS);
  return Promise.all([import('three'), import('@sparkjsdev/spark'), import('three/addons/controls/OrbitControls.js')])
    .then(([T, S, O]) => (SPARK_NS = { T, S, OrbitControls: O.OrbitControls }));
}
class SplatViewer {
  constructor(host, data, o = {}) {
    const { T, S, OrbitControls } = SPARK_NS;
    this.host = host; this.o = o; this.T = T; this.alive = true; this.keys = new Set();
    this.stage = $('.tv-stage', host);
    this.renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd() ? 1.25 : 2));
    this.stage.prepend(this.renderer.domElement);
    this.scene = new T.Scene(); this.scene.background = new T.Color(cssVar('--night-2'));
    this.camera = new T.PerspectiveCamera(70, 1, .05, 500); this.camera.position.set(0, 0, 2.5);
    this.scene.add(new S.SparkRenderer({ renderer: this.renderer }));
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: !reduce, dampingFactor: .08, rotateSpeed: -.45, zoomSpeed: .8, panSpeed: .8, minDistance: .05, maxDistance: 60 });
    this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
    this.bindKeys();
    this.renderer.setAnimationLoop(() => this.frame());
    this.load(data);
  }
  async load(data) {
    const { S } = SPARK_NS, ld = $('.tv-load', this.host);
    try {
      const bytes = data.file ? new Uint8Array(await data.file.arrayBuffer()) : null;
      const opts = bytes ? { fileBytes: bytes, fileName: data.fileName } : { url: data.url };
      opts.onLoad = () => { if (this.alive) { ld.hidden = true; this.frameView(); } };
      this.mesh = new S.SplatMesh(opts);
      this.setFlip(data.flip !== false);
      this.scene.add(this.mesh);
      if (this.mesh.initialized && this.mesh.initialized.then) this.mesh.initialized.then(opts.onLoad).catch(e => this.fail(e));
    } catch (e) { this.fail(e); }
  }
  fail(e) { console.warn('הסיור התלת־ממדי לא נטען', e); const ld = $('.tv-load', this.host); if (ld) ld.textContent = 'לא הצלחנו לפתוח את הקובץ. ודאו שזה קובץ סיור תלת־ממדי תקין.'; }
  setFlip(on) { this.flip = on; if (this.mesh) this.mesh.quaternion.set(on ? 1 : 0, 0, 0, on ? 0 : 1); this.frameView(); }
  frameView() {        // מציב את המצלמה במרכז הסצנה, מעט מאחור — מתאים לסריקת חדר
    if (!this.mesh) return;
    let c = new this.T.Vector3(), r = 2;
    try { const b = this.mesh.getBoundingBox ? this.mesh.getBoundingBox() : null; if (b && !b.isEmpty()) { b.applyMatrix4(this.mesh.matrixWorld.compose(this.mesh.position, this.mesh.quaternion, this.mesh.scale)); b.getCenter(c); r = Math.max(.5, b.getSize(new this.T.Vector3()).length() / 6); } } catch (e) { /* ברירת מחדל */ }
    this.controls.target.copy(c); this.camera.position.set(c.x, c.y, c.z + r); this.controls.update();
  }
  bindKeys() {          // חצים/WASD להליכה, בנוסף לגרירה וזום
    const st = this.stage;
    st.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); this.keys.add(k); } });
    st.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    st.addEventListener('blur', () => this.keys.clear());
  }
  frame() {
    if (!this.alive) return;
    if (!this.host.isConnected) { this.dispose(); return; }
    if (this.keys.size) {
      const T = this.T, f = new T.Vector3(); this.camera.getWorldDirection(f); f.y = 0; f.normalize();
      const s = new T.Vector3().crossVectors(f, this.camera.up).normalize(), m = new T.Vector3(), sp = .03;
      if (this.keys.has('w') || this.keys.has('arrowup')) m.add(f); if (this.keys.has('s') || this.keys.has('arrowdown')) m.sub(f);
      if (this.keys.has('d') || this.keys.has('arrowright')) m.add(s); if (this.keys.has('a') || this.keys.has('arrowleft')) m.sub(s);
      m.multiplyScalar(sp); this.camera.position.add(m); this.controls.target.add(m);
    }
    this.controls.update(); this.renderer.render(this.scene, this.camera);
  }
  resize() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  dispose() {
    if (!this.alive) return; this.alive = false; this.ro.disconnect(); this.renderer.setAnimationLoop(null);
    this.controls.dispose(); if (this.mesh && this.mesh.dispose) this.mesh.dispose(); this.renderer.dispose();
    if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
    if (SPLAT_VIEW === this) SPLAT_VIEW = null;
  }
}
function splatShell(tour) {
  return `<div class="tv" dir="rtl"><div class="tv-stage" tabindex="0" aria-label="סיור תלת־ממדי. גוררים כדי להסתובב, גלגלת או צביטה לזום, חצים להליכה">
    <div class="tv-load" role="status"><span class="tv-spin"></span>טוען סיור תלת־ממדי…</div>
    <div class="tv-top">${tour.status === 'pending' ? '<span class="tv-badge warn">טיוטה — ממתין לאישור</span>' : ''}</div>
    <div class="tv-ctrl"><button class="tv-fs" type="button" aria-label="מסך מלא"><i class="ti ti-maximize"></i></button>
      <button class="tv-flip" type="button" aria-label="היפוך הסיור"><i class="ti ti-arrows-vertical"></i></button>
      <button class="tv-home" type="button" aria-label="חזרה לנקודת ההתחלה"><i class="ti ti-focus-centered"></i></button></div></div>
    <p class="tv-hint">גוררים כדי להסתובב · גלגלת או צביטה לזום · חצים או WASD להליכה</p></div>`;
}
async function mountSplat(host, data, o = {}) {
  if (!host) return;
  if (SPLAT_VIEW) SPLAT_VIEW.dispose();
  host.innerHTML = splatShell(data);
  try { await loadSpark(); } catch (e) { $('.tv-load', host).textContent = 'הצופה לא נטען. בדקו חיבור לאינטרנט ונסו שוב.'; return; }
  if (!host.isConnected) return;
  let v; try { v = new SplatViewer(host, data, o); } catch (e) { $('.tv-load', host).textContent = 'הדפדפן הזה לא תומך בתצוגה תלת־ממדית (WebGL2).'; return; }
  SPLAT_VIEW = v;
  host.onclick = e => {
    if (e.target.closest('.tv-flip')) { v.setFlip(!v.flip); if (o.onFlip) o.onFlip(v.flip); }
    else if (e.target.closest('.tv-home')) v.frameView();
    else if (e.target.closest('.tv-fs')) { const el = $('.tv', host); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
  };
}
function openSplatTour(l, tour) {
  const html = `<h3 id="dlgTitle">סיור תלת־ממדי — ${escH(l.street)}</h3><div id="splatHost"></div>
    ${tour.status === 'pending' ? '<p class="tv-note">הטיוטה נשמרה רק בדפדפן הזה. היא תוצג לגולשים רק אחרי אישור, כשיחובר השרת.</p>' : ''}
    <div class="tv-actions"><button class="btn btn-line" data-back><i class="ti ti-arrow-right"></i>חזרה לנכס</button><button class="btn btn-line" data-tour-edit="${escH(l.id)}"><i class="ti ti-pencil"></i>עריכת הסיור</button></div>`;
  openDlg('html', { wide: true, kind: 'tour', html, after: () => mountSplat($('#splatHost'), tour) });
}
function initTour3d() {
  document.addEventListener('click', e => { if (e.target.closest('[data-guide]')) { e.preventDefault(); openGuide(true); } });
  dlg.addEventListener('close', () => { if (SPLAT_VIEW) SPLAT_VIEW.dispose(); });
}
