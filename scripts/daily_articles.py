#!/usr/bin/env python3
"""
מנוע הכתבות היומי של נדלן+

מה הוא עושה, בכל הרצה:
  1. לכל קטגוריה (data/sources.json) מבקש ממודל Claude עם כלי חיפוש אינטרנט לאתר ידיעות מה-48 השעות האחרונות.
  2. המודל כותב כתבה מקורית (לא מעתיק) ומחזיר JSON עם הטענות והמקורות.
  3. הסקריפט בודק את המודל, ולא סומך עליו:
       - כל מקור שמופיע בכתבה חייב להופיע בתוצאות החיפוש בפועל (חוסם קישורים מומצאים).
       - סטטוס "אומת" ניתן רק לטענה עם מקור רשמי אחד לפחות או שני מקורות עצמאיים.
       - כתבה עם טענה מספרית שלא אומתה נדחית. מספרים בגוף הכתבה שלא מופיעים בטענות מורידים אותה.
       - כתבה דומה מדי לכתבות אחרונות נדחית.
  4. כתבות שעברו נכנסות ל-data/articles.json. האתר קורא משם.
  5. כל הרצה נרשמת ב-data/engine_log.json, כולל שימוש בפועל בטוקנים ובחיפושים (לבקרת עלות).

הרצה: python scripts/daily_articles.py [--dry-run] [--categories market,law] [--max 3] [--fixture קובץ.json]
דרוש: משתנה סביבה ANTHROPIC_API_KEY (חוץ ממצב --fixture).  ללא ספריות חיצוניות.

מצב מנוי (בלי מפתח API) — המשימה היומית בענן של Claude (scripts/ROUTINE_ARTICLES.md):
  python scripts/daily_articles.py --plan 4          מדפיס את הקטגוריות של היום (סבב)
  python scripts/daily_articles.py --drafts data/drafts   בודק טיוטות שהמשימה כתבה ומפרסם רק את מה שעובר
  בטיוטות אין "תוצאות חיפוש" לבדוק מולן, ולכן כל קישור נבדק ברשת: קישור שלא קיים (404 / דומיין לא קיים) נמחק.
"""
import argparse, datetime as dt, json, os, re, sys, urllib.error, urllib.request
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

ROOT = Path(__file__).resolve().parents[1]
DATA, LOG, CFG = ROOT / 'data' / 'articles.json', ROOT / 'data' / 'engine_log.json', ROOT / 'data' / 'sources.json'
API = 'https://api.anthropic.com/v1/messages'
MODEL = os.environ.get('ANTHROPIC_MODEL') or 'claude-sonnet-5-5'
MAX_SEARCHES = int(os.environ.get('MAX_SEARCHES_PER_ARTICLE') or 5)
MAX_TOKENS = int(os.environ.get('MAX_TOKENS_PER_ARTICLE') or 16000)
KEEP_DAYS, KEEP_MAX = 120, 150
try: TZ = ZoneInfo('Asia/Jerusalem')
except ZoneInfoNotFoundError: TZ = dt.timezone(dt.timedelta(hours=2))   # במחשב בלי tzdata (Windows): קירוב
MIN_WORDS, MAX_WORDS = int(os.environ.get('MIN_WORDS') or 600), int(os.environ.get('MAX_WORDS') or 1600)   # כתבות ארוכות (בקשת אריאל, 7.12.2026)

SYSTEM = """אתה עורך מדור נדל"ן באתר ישראלי. אתה כותב כתבות מקוריות בעברית, ענייניות וניטרליות.
כללים מחייבים:
- השתמש בכלי החיפוש כדי למצוא ידיעות מה-48 השעות האחרונות בנושא הקטגוריה. אל תסתמך על זיכרון לנתונים עדכניים.
- כתוב במילים שלך. אל תעתיק משפטים. ציטוט ישיר עד 15 מילים בלבד, בגרשיים, עם ייחוס.
- כל מספר, תאריך, שם וטענה עובדתית חייבים להיות מגובים במקור שאחזרת בחיפוש. מספר ללא מקור לא נכתב.
- לטענה מספרית דרוש מקור רשמי (אתר ממשלתי, בנק ישראל, הלמ"ס, רשות המסים) או שני מקורות עצמאיים לפחות. אם יש סתירה בין מקורות, כתוב שיש סתירה או השמט את הנתון.
- אל תנחש, אל תחזה ואל תיתן ייעוץ השקעות, משפטי או מיסוי. הבחן בין עובדה לבין דעה של גורם מסוים.
- אם אין מספיק ידיעות מהימנות מהימים האחרונים, החזר {"skip": true, "reason": "..."}. עדיף לא לפרסם מאשר לפרסם חלש.
החזר אך ורק JSON תקין, בלי טקסט נוסף ובלי גדרות קוד, במבנה:
{"skip": false, "title": "...", "dek": "משפט תקציר", "body": [{"h": "כותרת משנה", "p": "פסקה"}, ...],
 "claims": [{"text": "הטענה המדויקת כפי שנכתבה", "status": "confirmed|partial|unverified", "note": "הערה קצרה אם יש", "source_urls": ["https://..."]}],
 "sources": [{"title": "...", "publisher": "...", "url": "https://..."}], "readMin": 3}
גוף הכתבה: 4 עד 7 סעיפים, 800 עד 1,200 מילים: מה קרה, הנתונים, ההקשר (מה היה קודם, השוואה), מה זה אומר לקונים / שוכרים / בעלי רכב, ומה כדאי לבדוק. בלי מילוי ובלי חזרות. רשום ב-claims כל נתון מספרי וכל טענה עובדתית מרכזית."""

def now_il(): return dt.datetime.now(TZ)

def canon(u):
    p = urlparse((u or '').strip()); host = p.netloc.lower().removeprefix('www.')
    return f'{host}{p.path.rstrip("/")}'

def domain(u):
    h = urlparse(u or '').netloc.lower().removeprefix('www.'); parts = h.split('.')
    return '.'.join(parts[-3:]) if len(parts) >= 3 and parts[-2] in ('co', 'org', 'gov', 'ac') else '.'.join(parts[-2:])

def is_official(u, official): h = urlparse(u or '').netloc.lower().removeprefix('www.'); return any(h == d or h.endswith('.' + d) for d in official)

# ---------- קריאה ל-API ----------
def post(body):
    req = urllib.request.Request(API, data=json.dumps(body).encode(), method='POST', headers={'content-type': 'application/json', 'x-api-key': os.environ['ANTHROPIC_API_KEY'], 'anthropic-version': '2023-06-01'})
    try:
        with urllib.request.urlopen(req, timeout=240) as r: return json.load(r)
    except urllib.error.HTTPError as e: raise RuntimeError(f'API {e.code}: {e.read().decode()[:400]}')

def call_model(cat, recent_titles, today):
    user = (f"תאריך היום: {today}.\nקטגוריה: {cat['name']} ({cat['brief']}).\nמילות חיפוש מוצעות: {', '.join(cat['queries'])}.\n"
            f"כתבות שכבר פורסמו לאחרונה, אל תחזור עליהן: {json.dumps(recent_titles[:20], ensure_ascii=False)}.\nכתוב את כתבת היום.")
    tools = [{'type': 'web_search_20260209', 'name': 'web_search', 'max_uses': MAX_SEARCHES, 'user_location': {'type': 'approximate', 'country': 'IL', 'timezone': 'Asia/Jerusalem'}}]
    msgs, text, urls, usage = [{'role': 'user', 'content': user}], [], set(), {'in': 0, 'out': 0, 'searches': 0}
    for _ in range(4):                                       # המשך אם התגובה נעצרה באמצע (pause_turn)
        r = post({'model': MODEL, 'max_tokens': MAX_TOKENS, 'system': SYSTEM, 'tools': tools, 'messages': msgs})
        usage['in'] += r.get('usage', {}).get('input_tokens', 0); usage['out'] += r.get('usage', {}).get('output_tokens', 0)
        usage['searches'] += (r.get('usage', {}).get('server_tool_use') or {}).get('web_search_requests', 0)
        for b in r.get('content', []):
            if b.get('type') == 'web_search_tool_result' and isinstance(b.get('content'), list):
                urls.update(x['url'] for x in b['content'] if x.get('url'))
            if b.get('type') == 'text': text.append(b.get('text', ''))
        if r.get('stop_reason') != 'pause_turn': break
        msgs.append({'role': 'assistant', 'content': r['content']})
    return ''.join(text), urls, usage

def parse_json(txt):
    txt = re.sub(r'^```(?:json)?|```$', '', txt.strip(), flags=re.M).strip()
    a, b = txt.find('{'), txt.rfind('}')
    if a < 0 or b < 0: raise ValueError('אין JSON בתשובה')
    return json.loads(txt[a:b + 1])

# ---------- בדיקות ----------
def words(s): return re.findall(r'[\w֐-׿]{2,}', s or '')
def numbers(s): return {n.rstrip('.,') for n in re.findall(r'\d[\d,.]*', s or '')}
def notable_numbers(s):
    """מספרים שדורשים כיסוי בטענות: דו-ספרתיים ומעלה, וגם כל אחוז. שנים (20xx) לא נספרות."""
    out = set()
    for m in re.finditer(r'(\d[\d,.]*)\s*(%|אחוז)?', s or ''):
        n = m.group(1).rstrip('.,')
        if (len(n) > 1 or m.group(2)) and not re.fullmatch(r'20[12]\d', n): out.add(n)
    return out
def similar(a, b):
    A, B = set(words(a)), set(words(b)); return len(A & B) / max(1, len(A | B))

def build_article(cat, raw, retrieved, official, recent_titles, today, meta):
    """מחזיר (article, None) או (None, סיבת דחייה)"""
    if raw.get('skip'): return None, 'skip: ' + str(raw.get('reason', ''))[:160]
    title, body = (raw.get('title') or '').strip(), raw.get('body') or []
    if not title or len(title) > 140: return None, 'כותרת חסרה או ארוכה מדי'
    if not (2 <= len(body) <= 9) or not all(isinstance(s, dict) and s.get('p') for s in body): return None, 'מבנה גוף הכתבה לא תקין'
    wc = sum(len(words(s.get('p', ''))) for s in body)
    if not MIN_WORDS <= wc <= MAX_WORDS: return None, f'אורך לא תקין ({wc} מילים; צריך {MIN_WORDS}–{MAX_WORDS})'
    if any(similar(title, t) > .6 for t in recent_titles): return None, 'דומה מדי לכתבה קודמת'
    rc = {canon(u) for u in retrieved}
    sources, idx = [], {}
    for s in raw.get('sources') or []:                       # רק מקורות שנמצאו בפועל בחיפוש
        u = (s.get('url') or '').strip()
        if u.startswith('http') and canon(u) in rc and canon(u) not in idx:
            idx[canon(u)] = len(sources); sources.append({'title': (s.get('title') or domain(u))[:140], 'publisher': (s.get('publisher') or domain(u))[:60], 'url': u})
    if len(sources) < 2: return None, 'פחות משני מקורות אמיתיים'
    claims, bad = [], 0
    for c in raw.get('claims') or []:
        ids = sorted({idx[canon(u)] for u in c.get('source_urls') or [] if canon(u) in idx})
        urls = [sources[i]['url'] for i in ids]
        off, ind = any(is_official(u, official) for u in urls), len({domain(u) for u in urls})
        st = c.get('status')
        if not ids: st = 'unverified'
        elif st == 'confirmed' and not (off or ind >= 2): st = 'partial'     # מקור בודד לא רשמי: לא "אומת"
        elif st not in ('confirmed', 'partial'): st = 'partial'
        if st == 'unverified':
            if re.search(r'\d', c.get('text', '')): bad += 1
            continue
        claims.append({'text': c['text'][:300], 'status': st, 'note': (c.get('note') or '')[:200], 'sources': ids})
    if bad: return None, f'{bad} טענות מספריות לא אומתו'
    if not claims: return None, 'אין טענות מאומתות'
    if sum(c['status'] == 'confirmed' for c in claims) / len(claims) < .6: return None, 'פחות מ-60% מהטענות אומתו'
    covered = set().union(*(numbers(c['text']) for c in claims))
    loose = sorted(n for n in notable_numbers(' '.join(s['p'] for s in body)) if n not in covered)
    if len(loose) > 1: return None, f'מספרים בגוף שלא מופיעים בטענות: {loose[:4]}'
    art = {'id': f"{today}-{cat['id']}", 'category': cat['id'], 'date': today, 'title': title, 'dek': (raw.get('dek') or '')[:240],
           'body': [{'h': (s.get('h') or '')[:90], 'p': s['p']} for s in body], 'claims': claims, 'sources': sources,
           'readMin': max(1, round(wc / 200)), 'engine': {'model': meta.pop('model', MODEL), **meta}}
    return art, None

def merge(existing, new, today):
    cutoff = (dt.date.fromisoformat(today) - dt.timedelta(days=KEEP_DAYS)).isoformat()
    ids = {a['id'] for a in new}
    keep = [a for a in existing if a.get('id') not in ids and not a.get('sample') and a.get('date', '9') >= cutoff]
    return sorted(keep + new, key=lambda a: (a['date'], a['id']), reverse=True)[:KEEP_MAX]

def load(p, default):
    try: return json.loads(p.read_text(encoding='utf-8'))
    except Exception: return default

# ---------- מצב מנוי: טיוטות שהמשימה היומית כתבה ----------
def reachable(u):
    """האם הקישור קיים? 404/410 או דומיין שלא קיים = מומצא. 401/403/405/429 = קיים אבל חוסם רובוטים."""
    for method in ('HEAD', 'GET'):
        try:
            req = urllib.request.Request(u, method=method, headers={'User-Agent': 'Mozilla/5.0 (nadlan-plus link check)'})
            with urllib.request.urlopen(req, timeout=15) as r: return r.status < 400
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return False
            if e.code in (401, 403, 429): return True
            if e.code == 405 and method == 'HEAD': continue
            return e.code < 500
        except Exception: return False
    return False

def plan(n, cats, today):
    start = dt.date.fromisoformat(today).toordinal() % len(cats); return [cats[(start + i) % len(cats)] for i in range(min(n, len(cats)))]

def run_drafts(folder, cfg, store, dry, check_links=reachable):
    """כל קובץ בתיקייה: {"category": "market", "raw": {...אותו מבנה JSON כמו של המודל...}}. מחזיר (חדשות, יומן)"""
    official, cats = cfg.get('official_domains', []), {c['id']: c for c in cfg['categories']}
    today = now_il().date().isoformat(); existing = store.get('articles', []); recent = [x['title'] for x in existing if not x.get('sample') and x.get('date') != today]
    new, log = [], {'date': today, 'model': 'claude-subscription-routine', 'results': [], 'usage': {'in': 0, 'out': 0, 'searches': 0}}
    for f in sorted(Path(folder).glob('*.json')):
        try:
            d = json.loads(f.read_text(encoding='utf-8')); cat = cats[d['category']]; raw = d['raw']
            urls = {s.get('url') for s in raw.get('sources') or [] if (s.get('url') or '').startswith('http')}
            ok = {u for u in urls if check_links(u)}
            art, why = build_article(cat, raw, ok, official, recent + [x['title'] for x in new], today, {'model': 'claude-subscription-routine', 'generatedAt': now_il().isoformat(timespec='seconds'), 'linksChecked': len(urls), 'linksOk': len(ok)})
        except Exception as e: art, why, cat = None, f'שגיאה: {e}', {'id': f.stem}
        log['results'].append({'category': cat['id'], 'status': 'published' if art else 'not_published', 'reason': why})
        print(f"[{cat['id']}] {'פורסמה: ' + art['title'] if art else 'לא פורסמה: ' + str(why)}")
        if art: new.append(art)
        if not dry: f.unlink()                                 # טיוטה שטופלה נמחקת (התוצאה ביומן)
    return new, log

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--dry-run', action='store_true'); ap.add_argument('--categories', default=''); ap.add_argument('--max', type=int, default=int(os.environ.get('CATEGORIES_PER_RUN') or 0)); ap.add_argument('--fixture'); ap.add_argument('--plan', type=int); ap.add_argument('--drafts')
    a = ap.parse_args(); cfg = load(CFG, {}); official = cfg.get('official_domains', [])
    cats = [c for c in cfg['categories'] if not a.categories or c['id'] in a.categories.split(',')]
    today = now_il().date().isoformat()
    store = load(DATA, {'articles': []}); existing = store.get('articles', []); recent = [x['title'] for x in existing if not x.get('sample')]
    if a.plan: print(' '.join(c['id'] for c in plan(a.plan, cats, today))); return 0
    if a.drafts:
        new, log = run_drafts(a.drafts, cfg, store, a.dry_run)
        if a.dry_run: return 0
        if new: DATA.write_text(json.dumps({'sample': False, 'updated': now_il().isoformat(timespec='seconds'), 'articles': merge(existing, new, today)}, ensure_ascii=False, indent=1), encoding='utf-8')
        runs = load(LOG, []); runs.append(log); LOG.write_text(json.dumps(runs[-60:], ensure_ascii=False, indent=1), encoding='utf-8'); return 0
    if a.max and not a.categories:                            # סבב קטגוריות: כך מוציאים פחות כסף ביום
        cats = plan(a.max, cats, today)
    new, log = [], {'date': today, 'model': MODEL, 'results': [], 'usage': {'in': 0, 'out': 0, 'searches': 0}}
    for cat in cats:
        try:
            if a.fixture: fx = json.loads(Path(a.fixture).read_text(encoding='utf-8')); txt, urls, use = fx['text'], set(fx['urls']), {'in': 0, 'out': 0, 'searches': 0}
            else: txt, urls, use = call_model(cat, recent + [x['title'] for x in new], today)
            for k in use: log['usage'][k] += use[k]
            art, why = build_article(cat, parse_json(txt), urls, official, recent + [x['title'] for x in new], today, {'generatedAt': now_il().isoformat(timespec='seconds'), 'searches': use['searches']})
        except Exception as e: art, why = None, f'שגיאה: {e}'
        log['results'].append({'category': cat['id'], 'status': 'published' if art else 'not_published', 'reason': why})
        print(f"[{cat['id']}] {'פורסמה: ' + art['title'] if art else 'לא פורסמה: ' + str(why)}")
        if art: new.append(art)
    print('שימוש:', log['usage'])
    if a.dry_run: print(json.dumps(new, ensure_ascii=False, indent=2)[:3000]); return 0
    if new:
        DATA.write_text(json.dumps({'sample': False, 'updated': now_il().isoformat(timespec='seconds'), 'articles': merge(existing, new, today)}, ensure_ascii=False, indent=1), encoding='utf-8')
    runs = load(LOG, []); runs.append(log); LOG.write_text(json.dumps(runs[-60:], ensure_ascii=False, indent=1), encoding='utf-8')
    return 0
if __name__ == '__main__': sys.exit(main())
