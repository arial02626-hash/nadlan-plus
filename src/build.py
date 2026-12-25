"""בונה את האתר מתוך src/ (להריץ: python src/build.py).

מה נוצר בתיקייה הראשית:
  index.html            — דף הבית
  <עיר>.html            — דף לכל עיר (למשל tel-aviv.html), עם כותרת ותיאור משלו
  assets/app.css, app.js — העיצוב והקוד, משותפים לכל הדפים (הדפדפן שומר אותם פעם אחת)
  assets/icons/*.png    — אייקוני האפליקציה ותמונת שיתוף (נוצרים פעם אחת)
  manifest.webmanifest, sw.js — התקנה כאפליקציה ועבודה בלי אינטרנט
  robots.txt, sitemap.xml, 404.html — קידום בגוגל
  p/index.html          — דף נחיתה קצר לכל מודעה (מ-src/p.html)

הגדרות בראש הקובץ: SITE_URL (כתובת האתר אחרי העלאה).
"""
import datetime, hashlib, html as H, json, pathlib, re, struct, zlib

# ===== הגדרות =====
SITE_URL = 'https://arial02626-hash.github.io/nadlan-plus/'   # כתובת האתר המלאה עם / בסוף, למשל 'https://username.github.io/nadlan-plus/'. בלי זה אין sitemap וכתובות קנוניות
OLD_HOST = 'arial02626-hash.github.io'   # הכתובת הישנה. כש-SITE_URL יוחלף לדומיין: כתובות בלי .html, ומי שמגיע לכתובת הישנה עובר לאותו דף בחדשה (hosting/README.md)
MOVED = bool(SITE_URL) and OLD_HOST not in SITE_URL
MOVE_JS = f"<script>if(location.hostname==='{OLD_HOST}')location.replace('{SITE_URL}'+location.pathname.replace(/^\\/[^\\/]*\\/?/,'')+location.search+location.hash)</script>" if MOVED else ''
def addr(path):   # הכתובת של דף: דף הבית בלי שם קובץ, ובאחסון החדש tel-aviv.html מוגש בכתובת /tel-aviv
    return '' if path == 'index.html' else re.sub(r'\.html$', '', path) if MOVED else path
CITY_SLUGS = {'תל אביב-יפו': 'tel-aviv', 'רמת גן': 'ramat-gan', 'גבעתיים': 'givatayim', 'הרצליה': 'herzliya', 'חולון': 'holon', 'בת ים': 'bat-yam',
              'ירושלים': 'jerusalem', 'חיפה': 'haifa', 'פתח תקווה': 'petah-tikva', 'ראשון לציון': 'rishon-lezion', 'נתניה': 'netanya'}
JS_FILES = ['app0.js', 'app1.js', 'app2.js', 'app3.js', 'app4.js', 'app5.js', 'app6.js', 'app7.js', 'app8.js', 'app9.js', 'app10.js', 'app11.js', 'app12.js', 'app13.js', 'app14.js', 'app15.js', 'app16.js', 'app17.js', 'app18.js', 'app19.js', 'app20.js', 'app21.js', 'app22.js', 'app23.js', 'app24.js', 'app25.js', 'app26.js', 'app27.js', 'app28.js', 'app29.js', 'app30.js', 'app31.js', 'app32.js', 'app33.js', 'app34.js', 'app35.js', 'app36.js', 'app37.js', 'app38.js', 'app39.js', 'app40.js', 'app41.js', 'app42.js', 'app43.js', 'app44.js', 'app45.js', 'app46.js', 'app47.js', 'app48.js', 'app49.js', 'app50.js', 'app51.js', 'app52.js', 'app53.js', 'app54.js']

d = pathlib.Path(__file__).parent
root = d.parent
css = (d / 'style.css').read_text(encoding='utf8')
# 20.12.2026: אסור על html/body מאפיין שהופך אותם למסגרת של אלמנטים קבועים (position:fixed) — אחרת הסרגל התחתון,
# כפתור הנגישות וההודעות יושבים בסוף העמוד במקום בתחתית המסך (כך היה עם filter של "ניגודיות גבוהה").
_RISKY = re.compile(r'(?<![\w-])(filter|backdrop-filter|-webkit-backdrop-filter|transform|perspective|will-change|contain|container-type|content-visibility)\s*:')
for _sel, _decl in re.findall(r'([^{}]+)\{([^{}]*)\}', re.sub(r'/\*.*?\*/', '', css, flags=re.S)):
    for _one in _sel.split(','):
        _subj = re.split(r'[\s>+~]+', re.sub(r'\([^()]*\)', '', _one).strip())[-1]
        if re.match(r'(html|body|:root)(?![\w-])', _subj) and _RISKY.search(_decl):
            raise SystemExit(f'שגיאה ב-style.css: "{_one.strip()}" מגדיר {_RISKY.search(_decl).group(1)} על html/body — זה שובר את הסרגל התחתון בטלפון. להעביר לאלמנט אחר.')
body = (d / 'body.html').read_text(encoding='utf8')
src = {f: (d / f).read_text(encoding='utf8') for f in JS_FILES}
js = "(() => {\n'use strict';\nconst SOCIAL_LINKS = " + json.dumps({k: v for k, v in json.loads((d / 'social.json').read_text(encoding='utf8')).items() if not k.startswith('_')}, ensure_ascii=False) + ";\n" + '\n'.join(src.values()) + "\ninit();\n})();\n"

def slim_js(code):
    """הקטנה בטוחה בלי כלים חיצוניים: מוחק שורות שכולן הערה (// או בלוק /* */ שמתחיל בתחילת שורה), שורות ריקות ורווחים בתחילת שורה.
    לא נוגע בתוך שורות קוד — מחרוזות ותבניות HTML נשארות כמו שהן (חוץ מהזחה בתחילת שורה בתבנית, שלא משנה את התצוגה)."""
    out, in_block = [], False
    for line in code.split('\n'):
        t = line.strip()
        if in_block:
            if '*/' in t: in_block = False
            continue
        if t.startswith('/*'):
            if '*/' not in t: in_block = True
            continue
        if not t or t.startswith('//'): continue
        out.append(t)
    return '\n'.join(out) + '\n'

def slim_css(code):
    code = re.sub(r'/\*.*?\*/', '', code, flags=re.S)
    return '\n'.join(l.strip() for l in code.split('\n') if l.strip()) + '\n'

import os as _os
if not _os.environ.get('NO_SLIM'): js, css = slim_js(js), slim_css(css)
DEMO = bool(re.search(r'demoMode:\s*true', src['app1.js']))
if not DEMO: body = re.sub(r'<div class="demo-bar" id="demoBar".*?</div>\n', '', body, flags=re.S)   # בלי סרגל הדגמה כבר ב-HTML — שהדף לא יקפוץ כשהסקריפט מסיר אותו
cities = []
for c in re.findall(r"city: '([^']+)'", src['app1.js']):
    if c.startswith('ti-') or c in cities: continue
    if c in CITY_SLUGS: cities.append(c)
    else: print('אזהרה: אין כתובת באנגלית לעיר', c, '— להוסיף ל-CITY_SLUGS')

# ===== קבצים משותפים (עם גרסה בשם, כדי שהדפדפן יטען מחדש רק כשמשהו השתנה) =====
assets = root / 'assets'; (assets / 'icons').mkdir(parents=True, exist_ok=True)
(assets / 'app.css').write_text(css, encoding='utf8'); (assets / 'app.js').write_text(js, encoding='utf8')
VER = hashlib.sha1((css + js + body).encode('utf8')).hexdigest()[:10]
# חבילה 11: מילוני התרגום (i18n/en.json, i18n/ar.json) — גרסה משלהם, כדי שהדפדפן יטען מחדש רק כשהתרגום השתנה
_i18n = ''.join((root / 'i18n' / f).read_text(encoding='utf8') for f in ('en.json', 'ar.json') if (root / 'i18n' / f).exists())
I18N_VER = hashlib.sha1(_i18n.encode('utf8')).hexdigest()[:10]
# דף בית לכל שפה (en.html, ar.html): כותרת, תיאור, lang/dir ו-hreflang אמיתיים — לגוגל ולתצוגה המקדימה בוואטסאפ/פייסבוק
LANG_PAGES = {'he': 'index.html', 'en': 'en.html', 'ar': 'ar.html'}
OG_LOC = {'he': 'he_IL', 'en': 'en_US', 'ar': 'ar_AR'}
I18N_T = {l: json.loads((root / 'i18n' / f'{l}.json').read_text(encoding='utf8')).get('t', {}) for l in ('en', 'ar') if (root / 'i18n' / f'{l}.json').exists()}

# ===== אייקונים (ציור פשוט של הלוגו, בלי ספריות חיצוניות) =====
def png(path, w, h, color_at):
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w): raw.extend(color_at(x, y))
    def chunk(t, data): return struct.pack('>I', len(data)) + t + data + struct.pack('>I', zlib.crc32(t + data) & 0xffffffff)
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b''))

BRAND, GOLD, LIGHT = (155, 84, 112), (226, 180, 124), (248, 238, 241)
BARS = [(3, 23, 9, 15, GOLD, 1), (15, 14, 9, 24, (255, 255, 255), .78), (27, 5, 9, 33, (255, 255, 255), 1)]   # מתוך ה-favicon (44×40)
def in_rrect(px, py, x, y, w, h, r):
    if px < x or px > x + w or py < y or py > y + h: return False
    cx, cy = min(max(px, x + r), x + w - r), min(max(py, y + r), y + h - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r

def logo_icon(size, maskable=False, bg=BRAND, bars=BARS, round_bg=True):
    logo = size * (.5 if maskable else .62); ox, oy = (size - logo) / 2, (size - logo * 40 / 44) / 2; k = logo / 44
    def color(x, y):
        acc = [0, 0, 0, 0]
        for sx in (.25, .75):
            for sy in (.25, .75):
                px, py = x + sx, y + sy
                if not maskable and round_bg and not in_rrect(px, py, 0, 0, size, size, size * .22): continue
                c = list(bg) + [255]
                lx, ly = (px - ox) / k, (py - oy) / k
                for bx, by, bw, bh, bc, a in bars:
                    if in_rrect(lx, ly, bx, by, bw, bh, 3): c = [round(bc[i] * a + c[i] * (1 - a)) for i in range(3)] + [255]
                for i in range(4): acc[i] += c[i]
        return bytes(round(v / 4) for v in acc)
    return color

ICONS = {'icon-192.png': (192, False), 'icon-512.png': (512, False), 'maskable-512.png': (512, True), 'apple-touch-icon.png': (180, True)}
for name, (s, m) in ICONS.items():
    p = assets / 'icons' / name
    if not p.exists(): png(p, s, s, logo_icon(s, m))
og = assets / 'icons' / 'og.png'
if not og.exists():
    ogbars = [(bx, by, bw, bh, (GOLD if i == 0 else BRAND), a) for i, (bx, by, bw, bh, _, a) in enumerate(BARS)]
    f = logo_icon(630, True, LIGHT, ogbars)
    png(og, 1200, 630, lambda x, y: f(x - 285, y) if 285 <= x < 915 else bytes(LIGHT + (255,)))

# ===== תבנית דף =====
fav = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 40'%3E%3Crect x='3' y='23' width='9' height='15' rx='3' fill='%23E2B47C'/%3E%3Crect x='15' y='14' width='9' height='24' rx='3' fill='%239B5470' opacity='.72'/%3E%3Crect x='27' y='5' width='9' height='33' rx='3' fill='%239B5470'/%3E%3C/svg%3E"
ORG = {"@type": "Organization", "name": "NexIL", "description": "פלטפורמת נדל״ן: חיפוש חכם, ניתוח מחיר וכל המידע על נכסים במקום אחד."}
SOCIAL = {k: v for k, v in json.loads((d / 'social.json').read_text(encoding='utf8')).items() if not k.startswith('_') and v}   # חבילה 3ג
if SOCIAL: ORG['sameAs'] = list(SOCIAL.values())

def page_data(o):   # הגדרות הדף כנתונים (app0 קורא אותן), לא כקוד: מדיניות האבטחה באחסון חוסמת קוד מוטמע שלא מוכר לה
    return '<script type="application/json" id="npPage">' + json.dumps(o, ensure_ascii=False).replace('</', '<\\/') + '</script>'

def page(path, title, desc, preset=None, noindex=False, ld_extra=None, lang='he'):
    url = SITE_URL + addr(path) if SITE_URL else ''
    ld = {"@context": "https://schema.org", "@graph": [ORG, {"@type": "WebSite", "name": "NexIL", "inLanguage": lang, **({"url": SITE_URL} if SITE_URL else {})}] + (ld_extra or [])}
    e = lambda s: H.escape(s, quote=True)
    head = [
        f'<title>{e(title)}</title>', f'<meta name="description" content="{e(desc)}">',
        '<meta name="robots" content="noindex,follow">' if noindex else '',
        f'<link rel="canonical" href="{url}">' if url else '',
        (''.join(f'<link rel="alternate" hreflang="{l}" href="{SITE_URL}{addr(p)}">' for l, p in LANG_PAGES.items())
         + f'<link rel="alternate" hreflang="x-default" href="{SITE_URL}">') if (url and path in LANG_PAGES.values()) else '',
        '<meta name="theme-color" content="#9B5470">',
        f'<meta property="og:title" content="{e(title)}">', f'<meta property="og:description" content="{e(desc)}">',
        '<meta property="og:type" content="website">', f'<meta property="og:locale" content="{OG_LOC[lang]}">', '<meta property="og:site_name" content="NexIL">',
        f'<meta property="og:url" content="{url}">' if url else '',
        f'<meta property="og:image" content="{SITE_URL}assets/icons/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">' if SITE_URL else '',
    ]
    preset_js = page_data(preset) if preset else ''
    return f'''<!doctype html>
<html lang="{lang}" dir="{'ltr' if lang == 'en' else 'rtl'}">
<head>
<meta charset="utf-8">{MOVE_JS}
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{chr(10).join(x for x in head if x)}
<link rel="icon" href="{fav}"><link rel="icon" type="image/png" sizes="192x192" href="assets/icons/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="NexIL"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<!-- סיור תלת־ממדי (app10.js): Spark (MIT) ו-three.js 0.180. נטענים רק כשפותחים סיור כזה -->
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/","@sparkjsdev/spark":"https://cdn.jsdelivr.net/npm/@sparkjsdev/spark@2.4.0/dist/spark.module.js"}}}}</script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script>/* 20.12.2026: האם זו האפליקציה (ממסך הבית)? כמו IS_APP ב-app21 — רק באפליקציה יש סרגל תחתון בטלפון */(function(){{var a=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;try{{if(new URLSearchParams(location.search).has('app'))sessionStorage.setItem('np_app','1');a=a||sessionStorage.getItem('np_app')==='1'}}catch(e){{}}if(a)document.documentElement.classList.add('is-app');/* הודעת התקנון: עד 31.12.2026, עד שסוגרים אותה (app49) */try{{if(Date.now()<Date.parse('2026-12-31T00:00:00+02:00')&&!localStorage.getItem('nadlanplus_notice_t32'))document.documentElement.classList.add('note-on')}}catch(e){{}}}})();</script>
<script>/* חבילה 11: שפה — דף השפה (en.html / ar.html, לפי ה-lang שבקובץ), אחרת ?lang=he|en|ar, אחרת מה שנשמר. בשפה שאינה עברית: כיוון, ומילון התרגום נטען מיד, עם ניסיון שני אם השרת לא ענה (הדף מוסתר עד שהוא מתורגם, לכל היותר 3 שניות) */(function(){{var d=document.documentElement,P=d.lang==='he'?'':d.lang,q=location.search.match(/[?&]lang=(he|en|ar)(?:&|$)/),l=P||(q&&q[1]);try{{if(l)localStorage.setItem('nadlanplus_lang',l);else l=localStorage.getItem('nadlanplus_lang')}}catch(e){{}}if(l!=='en'&&l!=='ar')l='he';window.NP_LANG=l;if(l==='he')return;d.lang=l;d.dir=l==='en'?'ltr':'rtl';d.classList.add('i18n-wait');window.NP_I18N_P=(function g(n){{return fetch('i18n/'+l+'.json?v={I18N_VER}').then(function(r){{return r.ok?r.json():Promise.reject()}}).catch(function(){{return n?new Promise(function(o){{setTimeout(o,500)}}).then(function(){{return g(n-1)}}):null}})}})(1);setTimeout(function(){{d.classList.remove('i18n-wait')}},3000)}})();</script><style>html.i18n-wait body{{visibility:hidden}}</style>
<script>document.documentElement.classList.add('js');try{{var t=localStorage.getItem('nadlanplus_theme');if(/^(bougainvillea|sea|sunset|indigo)$/.test(t))document.documentElement.dataset.theme=t}}catch(e){{}}</script>
{preset_js}
<link rel="preconnect" href="https://images.unsplash.com" crossorigin><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Secular+One&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<link rel="stylesheet" href="assets/app.css?v={VER}">
</head>
<body>
{body}
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script src="assets/app.js?v={VER}"></script>
</body>
</html>
'''

HOME_T, HOME_D = 'NexIL | דירות למכירה ולהשכרה בכל הארץ', 'NexIL — חיפוש חכם, ניתוח מחיר וכל המידע על נכסים למכירה, להשכרה ומסחרי, במקום אחד.'
pages = {'index.html': page('index.html', HOME_T, HOME_D)}
for _l, _t in I18N_T.items():
    if HOME_T not in _t or HOME_D not in _t: print(f'אזהרה: אין תרגום {_l} לכותרת/לתיאור של דף הבית ({_l}.html בעברית)')
    pages[LANG_PAGES[_l]] = page(LANG_PAGES[_l], _t.get(HOME_T, HOME_T), _t.get(HOME_D, HOME_D), lang=_l)
city_links = [{'name': c, 'href': addr(CITY_SLUGS[c] + '.html')} for c in cities]
for c in cities:
    slug = CITY_SLUGS[c] + '.html'
    crumbs = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "NexIL", **({"item": SITE_URL} if SITE_URL else {})}, {"@type": "ListItem", "position": 2, "name": c, **({"item": SITE_URL + addr(slug)} if SITE_URL else {})}]}
    # בזמן גרסת הדגמה: noindex — שגוגל לא יאנדקס מודעות לדוגמה כאילו הן אמיתיות
    pages[slug] = page(slug, f'דירות למכירה ולהשכרה ב{c} | NexIL', f'נכסים למכירה ולהשכרה ב{c}: חיפוש לפי מחיר, חדרים ושכונה, ניתוח מחיר ומחשבוני משכנתא ועלויות — במקום אחד.',
                       preset={'city': c, 'title': f'נכסים ב{c} | NexIL', 'cities': city_links}, noindex=DEMO, ld_extra=[crumbs])
for _p in LANG_PAGES.values():
    if _p in pages: pages[_p] = pages[_p].replace('<script src="https://cdnjs', page_data({'cities': city_links}) + '\n<script src="https://cdnjs', 1)
for name, h in pages.items(): (root / name).write_text(h, encoding='utf8')

# ===== אפליקציה: manifest ו-service worker =====
manifest = {
    "name": "NexIL — הבית הבא שלך מתחיל כאן", "short_name": "NexIL", "description": "חיפוש חכם, ניתוח מחיר וכל המידע — במקום אחד.",
    "lang": "he", "dir": "rtl", "start_url": "./?source=app", "scope": "./", "display": "standalone",
    "background_color": "#FCFAF8", "theme_color": "#9B5470", "categories": ["lifestyle", "business"],
    "icons": [{"src": "assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
              {"src": "assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
              {"src": "assets/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
    "shortcuts": [{"name": "נכסים", "url": "./#listings"}, {"name": "מחשבונים", "url": "./#insights"}, {"name": "מחשבון תשואה", "url": "./#yield"}]
}
(root / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf8')
precache = ['./', f'assets/app.css?v={VER}', f'assets/app.js?v={VER}', 'manifest.webmanifest', 'assets/icons/icon-192.png']
(root / 'version.json').write_text(json.dumps({'v': VER}), encoding='utf8')   # 20.12.2026: לבדיקת העדכון האוטומטי (app14)
(root / 'sw.js').write_text((d / 'sw.template.js').read_text(encoding='utf8').replace('__VERSION__', VER).replace('__PRECACHE__', json.dumps(precache)), encoding='utf8')

# ===== חבילה 6: לוח מנהל (admin.html, noindex, בלי קישור בתפריט) =====
_cfg = (root / 'src' / 'app1.js').read_text(encoding='utf8')
_m = re.search(r"supabase: \{ url: '([^']*)', key: '([^']*)'", _cfg)
if not _m or not _m.group(1) or not _m.group(2):
    print('אזהרה: לא נמצאו כתובת ומפתח Supabase ב-src/app1.js, ולכן admin.html לא נבנה.')
    (root / 'admin.html').unlink(missing_ok=True)
else:
    (root / 'admin.html').write_text((root / 'src' / 'admin.html').read_text(encoding='utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">' + MOVE_JS, 1).replace('__SB_URL__', _m.group(1)).replace('__SB_KEY__', _m.group(2)), encoding='utf8')

# ===== חבילה 14: דף נחיתה למודעה (p/?123 · p/?c123), מ-src/p.html. ערכות הצבעים מגיעות מ-style.css =====
(root / 'p').mkdir(exist_ok=True)
if not _m or not _m.group(1) or not _m.group(2):
    (root / 'p' / 'index.html').unlink(missing_ok=True)
else:
    _theme = ''.join(re.findall(r'^(?::root,)?\[data-theme=\w+\]\{[^{}]*\}\n?', css, flags=re.M))
    if not _theme: print('אזהרה: לא נמצאו ערכות הצבעים ב-style.css, ולכן דף הנחיתה (p/) בלי צבעים')
    _land = (d / 'p.html').read_text(encoding='utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">' + MOVE_JS, 1).replace('/*__THEME__*/', _theme).replace('__SITE_URL__', SITE_URL)
    (root / 'p' / 'index.html').write_text(_land.replace('__SB_URL__', _m.group(1)).replace('__SB_KEY__', _m.group(2)), encoding='utf8')

# ===== גוגל: robots, sitemap, 404 =====
(root / 'robots.txt').write_text('User-agent: *\nAllow: /\n' + (f'Sitemap: {SITE_URL}sitemap.xml\n' if SITE_URL else ''), encoding='utf8')
sm = root / 'sitemap.xml'
if SITE_URL:
    today = datetime.date.today().isoformat()
    urls = [SITE_URL] + [SITE_URL + addr(LANG_PAGES[l]) for l in I18N_T] + ([] if DEMO else [SITE_URL + addr(CITY_SLUGS[c] + '.html') for c in cities])
    sm.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n' for u in urls) + '</urlset>\n', encoding='utf8')
elif sm.exists(): sm.unlink()
(root / '404.html').write_text('''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">''' + MOVE_JS + '''<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>העמוד לא נמצא | NexIL</title>
<style>body{font-family:Heebo,system-ui,sans-serif;background:#FCFAF8;color:#2B2326;display:grid;place-content:center;min-height:100vh;margin:0;text-align:center;padding:24px}a{display:inline-block;margin-top:16px;padding:.7em 1.4em;border-radius:999px;background:#9B5470;color:#fff;text-decoration:none;font-weight:700}</style></head>
<body><h1>העמוד לא נמצא</h1><p>אולי הכתובת השתנתה. אפשר להמשיך מדף הבית.</p><a id="home" href="/">לדף הבית של NexIL</a>
<script>/* באתר פרויקט ב-GitHub Pages הבית הוא /שם-המאגר/ */var p=location.pathname.split('/').filter(Boolean);if(/github\\.io$/.test(location.hostname)&&p.length)document.getElementById('home').href='/'+p[0]+'/';</script></body></html>
''', encoding='utf8')

kb = lambda s: len(s.encode('utf8')) // 1024
print(f'index.html {kb(pages["index.html"])}KB · app.js {kb(js)}KB · app.css {kb(css)}KB · {len(cities)} דפי עיר' + (' (noindex — גרסת הדגמה)' if DEMO else '') + ('' if SITE_URL else ' · אין SITE_URL: בלי sitemap'))

# ===== חבילה 11: בדיקה שכל טקסט עברי באתר מתורגם (scripts/i18n_extract.py) =====
try:
    import importlib.util as _iu
    _sp = _iu.spec_from_file_location('i18n_extract', root / 'scripts' / 'i18n_extract.py'); _im = _iu.module_from_spec(_sp); _sp.loader.exec_module(_im)
    _keys = _im.collect()
    for _l in ('en', 'ar'):
        _r = _im.check(_keys, _l)
        print(f'תרגום {_l}: ' + ('הכול מתורגם' if not (_r['missing'] or _r['bad']) else f'חסרות {len(_r["missing"])}, לא תקינות {len(_r["bad"])} — להריץ python scripts/i18n_extract.py'))
except Exception as _e:
    print('בדיקת התרגום לא רצה:', _e)
