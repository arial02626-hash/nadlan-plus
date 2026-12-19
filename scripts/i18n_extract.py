"""NexIL - חבילה 11: איסוף כל הטקסט העברי שמוצג באתר, ובדיקה שיש לו תרגום.

להריץ מהתיקייה הראשית:
  python scripts/i18n_extract.py           # כותב את i18n/source.json (רשימת כל המחרוזות) ומדפיס מה חסר
  python scripts/i18n_extract.py --check   # רק בודק: מה חסר באנגלית ובערבית, ומה לא תקין (יוצא עם קוד 1 אם יש חוסרים)

איך זה עובד:
  - קורא את src/app*.js ואת src/body.html (לא את admin.html - הוא בעברית בלבד, למנהל).
  - מוצא כל מחרוזת שיש בה עברית: טקסט בין תגיות, ומאפיינים שמוצגים (placeholder, aria-label, title, alt).
  - בתבנית עם ${...} באמצע משפט נוצר דפוס: "נשארו {0} ימים מתוך 30".
  - הערות בקוד, ביטויים רגולריים ושורות console לא נאספות.
  - i18n/en.json ו-i18n/ar.json: לכל מחרוזת עברית - התרגום שלה. בדיקה: שכל מחרוזת מתורגמת,
    שה-{0} וה-<b> נשמרו, ושלא נשארה עברית בתרגום.
"""
import html, io, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
I18N = ROOT / 'i18n'
HEB = re.compile(r'[\u0590-\u05FF]')
HEB_LETTER = re.compile(r'[\u05D0-\u05EA]')
PH = '\uE000'                      # מקום של ${...} בתוך תבנית
ATTRS = ('placeholder', 'aria-label', 'title', 'alt', 'aria-placeholder', 'aria-roledescription', 'aria-valuetext', 'data-title', 'data-tip')
BIDI = re.compile(r'[\u200e\u200f\u202a-\u202e\u2066-\u2069]')
# מחרוזות מחוץ לקוד הדפים (כותרת הדף ותיאורו, נבנים ב-src/build.py)
EXTRA = ['NexIL | דירות למכירה ולהשכרה בכל הארץ',
         'NexIL — חיפוש חכם, ניתוח מחיר וכל המידע על נכסים למכירה, להשכרה ומסחרי, במקום אחד.',
         'דירות למכירה ולהשכרה ב{0} | NexIL',
         'נכסים למכירה ולהשכרה ב{0}: חיפוש לפי מחיר, חדרים ושכונה, ניתוח מחיר ומחשבוני משכנתא ועלויות — במקום אחד.',
         'נכסים ב{0} | NexIL']


def norm(s):
    """אותה נרמול כמו ב-src/app0.js: רווחים רצופים לרווח אחד, בלי סימני כיווניות."""
    return re.sub(r'\s+', ' ', BIDI.sub('', s.replace('\u00a0', ' '))).strip()


# ---------- קריאת JS: מחרוזות ותבניות (כולל תבניות בתוך ${...}) ----------
KW_REGEX = {'return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await'}
ESC = {'n': '\n', 't': '\t', 'r': '\r', 'b': '\b', 'f': '\f', 'v': '\v', '0': '\0'}


class JS:
    def __init__(self, s):
        self.s, self.i, self.n, self.out = s, 0, len(s), []

    def line(self, p):
        return self.s.count('\n', 0, p) + 1

    def esc(self):          # self.i על הלוכסן
        c = self.s[self.i + 1] if self.i + 1 < self.n else ''
        if c == 'u':
            if self.s[self.i + 2:self.i + 3] == '{':
                j = self.s.index('}', self.i); v = chr(int(self.s[self.i + 3:j], 16)); self.i = j + 1; return v
            v = chr(int(self.s[self.i + 2:self.i + 6], 16)); self.i += 6; return v
        if c == 'x':
            v = chr(int(self.s[self.i + 2:self.i + 4], 16)); self.i += 4; return v
        if c == '\n':
            self.i += 2; return ''
        self.i += 2
        return ESC.get(c, c)

    def string(self, q):
        self.i += 1; buf = []
        while self.i < self.n:
            c = self.s[self.i]
            if c == '\\': buf.append(self.esc()); continue
            if c == q: self.i += 1; break
            if c == '\n': break
            buf.append(c); self.i += 1
        return ''.join(buf)

    def template(self):
        self.i += 1; parts, buf = [], []
        while self.i < self.n:
            c = self.s[self.i]
            if c == '\\': buf.append(self.esc()); continue
            if c == '`': self.i += 1; break
            if c == '$' and self.s[self.i + 1:self.i + 2] == '{':
                parts.append(''.join(buf)); buf = []; self.i += 2
                self.code('}'); parts.append(PH); continue
            buf.append(c); self.i += 1
        parts.append(''.join(buf))
        return ''.join(parts)

    def regex(self):
        self.i += 1; cls = False
        while self.i < self.n:
            c = self.s[self.i]
            if c == '\\': self.i += 2; continue
            if c == '[': cls = True
            elif c == ']': cls = False
            elif c == '/' and not cls: self.i += 1; break
            elif c == '\n': break
            self.i += 1
        while self.i < self.n and self.s[self.i].isalpha(): self.i += 1

    def code(self, end=None):
        depth, prev = 0, ''
        while self.i < self.n:
            c = self.s[self.i]
            if c in ' \t\r\n': self.i += 1; continue
            if self.s.startswith('//', self.i):
                j = self.s.find('\n', self.i); self.i = self.n if j < 0 else j; continue
            if self.s.startswith('/*', self.i):
                j = self.s.find('*/', self.i + 2); self.i = self.n if j < 0 else j + 2; continue
            if c in '\'"':
                p = self.i; v = self.string(c); self.out.append((v, self.line(p))); prev = 'a'; continue
            if c == '`':
                p = self.i; v = self.template(); self.out.append((v, self.line(p))); prev = 'a'; continue
            if c == '/':
                if prev == '' or prev in '(,=:[!&|?{};+-*%<>~^' or prev in KW_REGEX: self.regex(); prev = 'a'
                else: self.i += 1; prev = '/'
                continue
            if c.isalnum() or c in '_$':
                j = self.i
                while j < self.n and (self.s[j].isalnum() or self.s[j] in '_$'): j += 1
                w = self.s[self.i:j]; self.i = j; prev = w if w in KW_REGEX else 'a'; continue
            if c == '{': depth += 1
            elif c == '}':
                if depth == 0 and end == '}': self.i += 1; return
                depth -= 1
            prev = c if c not in ')]' else 'a'
            self.i += 1


def with_ph(s):
    """'נשארו \uE000 ימים' -> 'נשארו {0} ימים'"""
    k = 0; out = []
    for ch in s:
        if ch == PH: out.append('{%d}' % k); k += 1
        else: out.append(ch)
    return ''.join(out)


def heb_letters_outside_ph(key):
    return len(HEB_LETTER.findall(re.sub(r'\{\d+\}', '', key)))


def add(keys, raw, ctx, full=None):
    k = norm(with_ph(raw))
    if not HEB.search(k): return
    if len(HEB_LETTER.findall(re.sub(r'\{\d+\}', '', k))) < 2: return   # אות בודדת (למשל מתוך ביטוי רגולרי) — לא טקסט לתצוגה
    if re.fullmatch(r'(\{\d+\}\s*)+', k): return
    if '{' in k and heb_letters_outside_ph(k) < 4:
        # דפוס כללי מדי (למשל "ב{0}") - לא מתרגמים אותו כדפוס, רק את החלקים שלו
        pass
    else:
        e = keys.setdefault(k, {'ctx': ctx})
        if full and 'full' not in e and full != k: e['full'] = full[:240]
    if PH in raw:                   # גם כל חלק בין ${...} לבד, למקרה שהוא מגיע ל-DOM כטקסט נפרד
        for frag in raw.split(PH):
            f = norm(frag)
            if HEB.search(f) and not re.fullmatch(r'[\s\W\d]*', f) and len(HEB_LETTER.findall(f)) >= 2:
                e2 = keys.setdefault(f, {'ctx': ctx})
                if 'full' not in e2 and f != k: e2['full'] = k[:240]


TAG = re.compile(r'(<[^<>]*>)')
ATTR_RE = re.compile(r'([\w:-]+)\s*=\s*("([^"]*)"|\'([^\']*)\')')


def html_like(keys, s, ctx):
    for tok in TAG.split(s):
        if not tok: continue
        if tok.startswith('<') and tok.endswith('>'):
            for m in ATTR_RE.finditer(tok):
                name, val = m.group(1).lower(), m.group(3) if m.group(3) is not None else m.group(4)
                if name in ATTRS and HEB.search(val): add(keys, html.unescape(val), ctx)
            continue
        if HEB.search(tok): add(keys, html.unescape(tok), ctx, full=norm(with_ph(TAG.sub(' ', s))))


def scan_js_file(keys, f):
    s = io.open(f, encoding='utf-8').read()
    sc = JS(s); sc.code()
    lines = s.split('\n')
    for v, ln in sc.out:
        if not HEB.search(v): continue
        if 'console.' in lines[ln - 1]: continue
        ctx = '%s:%d' % (f.name, ln)
        if '<' in v and TAG.search(v): html_like(keys, v, ctx)
        else: add(keys, v, ctx)


# ---------- קריאת body.html ----------
from html.parser import HTMLParser


class Body(HTMLParser):
    VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}

    def __init__(self, keys):
        super().__init__(convert_charrefs=True); self.keys, self.stack = keys, []

    def skip(self):
        return any(t in ('script', 'style') or no for t, no in self.stack)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        no = a.get('translate') == 'no'
        if not (self.skip() or no):
            for k, v in attrs:
                if k in ATTRS and v and HEB.search(v): add(self.keys, v, 'body.html:%d' % self.getpos()[0])
        if tag not in self.VOID: self.stack.append((tag, no))

    def handle_startendtag(self, tag, attrs):
        if not self.skip():
            for k, v in attrs:
                if k in ATTRS and v and HEB.search(v): add(self.keys, v, 'body.html:%d' % self.getpos()[0])

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag: del self.stack[i:]; break

    def handle_data(self, d):
        if not self.skip() and HEB.search(d): add(self.keys, d, 'body.html:%d' % self.getpos()[0])


def collect():
    keys = {}
    files = sorted(SRC.glob('app*.js'), key=lambda p: int(re.sub(r'\D', '', p.stem) or 0))
    for f in files: scan_js_file(keys, f)
    Body(keys).feed(io.open(SRC / 'body.html', encoding='utf-8').read())
    for x in EXTRA: keys.setdefault(norm(x), {'ctx': 'build.py'})
    return keys


def check(keys, lang):
    p = I18N / (lang + '.json')
    if not p.exists(): return {'missing': list(keys), 'bad': [], 'stale': []}
    t = json.loads(p.read_text(encoding='utf-8')).get('t', {})
    missing = [k for k in keys if not t.get(k)]
    bad = []
    for k, v in t.items():
        if not isinstance(v, str) or not v: continue
        if sorted(re.findall(r'\{\d+\}', k)) != sorted(re.findall(r'\{\d+\}', v)): bad.append((k, v, 'placeholders'))
        if sorted(re.findall(r'</?\w+', k)) != sorted(re.findall(r'</?\w+', v)): bad.append((k, v, 'tags'))
        if HEB_LETTER.search(re.sub(r'\{\d+\}', '', v)) and not k.startswith('city:'): bad.append((k, v, 'hebrew left'))
    stale = [k for k in t if k not in keys and not k.startswith('city:')]
    return {'missing': missing, 'bad': bad, 'stale': stale}


if __name__ == '__main__':
    keys = collect()
    only_check = '--check' in sys.argv
    if not only_check:
        I18N.mkdir(exist_ok=True)
        (I18N / 'source.json').write_text(json.dumps(keys, ensure_ascii=False, indent=0, sort_keys=True), encoding='utf-8')
    chars = sum(len(k) for k in keys)
    print('מחרוזות בעברית שמוצגות באתר: %d (%d תווים)' % (len(keys), chars))
    failed = False
    for lang in ('en', 'ar'):
        r = check(keys, lang)
        print('  %s: חסרות %d, לא תקינות %d, ישנות (לא בשימוש) %d' % (lang, len(r['missing']), len(r['bad']), len(r['stale'])))
        for k, v, why in r['bad'][:15]: print('     לא תקין (%s): %s  =>  %s' % (why, k[:70], v[:70]))
        if r['missing'] or r['bad']: failed = True
    if only_check and failed: sys.exit(1)
