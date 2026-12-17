# -*- coding: utf-8 -*-
"""רשימות מלאות: יישובים (הלמ"ס) ויצרני רכב (משרד התחבורה), שתיהן מ-data.gov.il.

הרצה מהמחשב:  python scripts/lists_data.py
כותב: data/cities.json, data/car_makers.json
"""
import json, os, re, urllib.request, urllib.parse

API = 'https://data.gov.il/api/3/action/datastore_search?'
CITIES_RES = '5c78e9fa-c2e2-4771-93ff-7f400a12f7ba'   # רשימת יישובים, הלמ"ס
CARS_RES = '053cea08-09bc-40ec-8f7a-156f0677aff3'     # כלי רכב פרטיים ומסחריים, משרד התחבורה
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get(params):
    with urllib.request.urlopen(API + urllib.parse.urlencode(params), timeout=120) as r:
        return json.load(r)['result']


def clean_city(n):
    n = re.sub(r'\s+', ' ', n.replace('(', ' (').strip())
    n = n.replace(' )', ')').replace('( ', '(')
    # בקובץ יש הפוכים כמו "תל אביב - יפו"
    n = re.sub(r'\s*-\s*', '-', n)
    return n


def cities():
    out, off = [], 0
    while True:
        res = get({'resource_id': CITIES_RES, 'limit': 1000, 'offset': off})
        rec = res['records']
        for r in rec:
            name = clean_city(r.get('שם_ישוב') or '')
            if not name or name in ('לא רשום',) or int(r.get('סמל_ישוב') or 0) == 0:
                continue
            c = {'n': name, 'd': (r.get('שם_נפה') or '').strip()}
            if not int(r.get('סמל_מועצה_איזורית') or 0): c['c'] = 1   # עירייה / מועצה מקומית (לא יישוב במועצה אזורית)
            out.append(c)
        off += len(rec)
        if not rec or off >= res.get('total', 0):
            break
    seen, uniq = set(), []
    for c in sorted(out, key=lambda c: c['n']):
        if c['n'] not in seen:
            seen.add(c['n']); uniq.append(c)
    return uniq


# שם מותג לתצוגה + שם באנגלית (לחיפוש). המפתח = תחילת השם במאגר.
BRANDS = [
    ('אאודי', 'אאודי', 'Audi'), ('אודי', 'אאודי', 'Audi'), ('אומודה', 'אומודה', 'Omoda'), ('אופל', 'אופל', 'Opel'),
    ('אורה', 'אורה', 'ORA'), ('איווייס', 'אייווייס', 'Aiways'), ('איווקו', 'איווקו', 'Iveco'), ('איויאיסי', 'EVEASY', 'EVEASY'),
    ('איון', 'איון', 'Aion'), ('איי אם', 'AM', 'AM'), ('איסוזו', 'איסוזו', 'Isuzu'), ('אלפא רומיאו', 'אלפא רומיאו', 'Alfa Romeo'),
    ('אס דבליו אמ', 'SWM', 'SWM'), ('אף איי דבליו', 'FIW', 'FIW'), ('אקספנג', 'אקספנג', 'Xpeng'), ('ב מ וו', 'ב.מ.וו', 'BMW'),
    ('באייק', 'BAIC', 'BAIC'), ('בי ווי די', 'BYD', 'BYD'), ('ביואיק', 'ביואיק', 'Buick'), ('בנטלי', 'בנטלי', 'Bentley'),
    ("ג'אקו", "ג'אקו", 'Jaecoo'), ("ג'אק", "ג'אק", 'JAC'), ("ג'י.אמ.סי", 'GMC', 'GMC'), ("ג'יי איי סי", "ג'אק", 'JAC'),
    ("ג'ילי", "ג'ילי", 'Geely'), ("ג'יפ", "ג'יפ", 'Jeep'), ('גיפ', "ג'יפ", 'Jeep'), ('גי.איי.סי', 'GAC', 'GAC'),
    ('גרייט וול', 'גרייט וול', 'Great Wall'), ("דאצ'יה", "דאצ'יה", 'Dacia'), ('דאציה', "דאצ'יה", 'Dacia'),
    ("דודג'", "דודג'", 'Dodge'), ('דונגפנג', 'דונגפנג', 'Dongfeng'), ('די אס', 'DS', 'DS'), ('דייהו', 'דייהו', 'Daewoo'),
    ('דייהטסו', 'דייהטסו', 'Daihatsu'), ('דיימלר קרייזלר', 'קרייזלר', 'Chrysler'), ('דימלרקריזלר', 'קרייזלר', 'Chrysler'),
    ('דיפאל', 'דיפאל', 'Deepal'), ('האמר', 'האמר', 'Hummer'), ('הונדה', 'הונדה', 'Honda'), ('וואי', 'WEY', 'WEY'),
    ('וויה', 'וויה', 'Voyah'), ('וולבו', 'וולבו', 'Volvo'), ('זיקר', 'זיקר', 'Zeekr'), ('טויוטה', 'טויוטה', 'Toyota'),
    ('טסלה', 'טסלה', 'Tesla'), ('יגואר', 'יגואר', 'Jaguar'), ('יונדאי', 'יונדאי', 'Hyundai'), ('לוטוס', 'לוטוס', 'Lotus'),
    ('למבורגיני', 'למבורגיני', 'Lamborghini'), ('לינק אנד קו', 'לינק אנד קו', 'Lynk & Co'), ('לינקולן', 'לינקולן', 'Lincoln'),
    ("לנצ'יה", "לנצ'יה", 'Lancia'), ('לנדרובר', 'לנד רובר', 'Land Rover'), ('ליפמוטור', 'ליפמוטור', 'Leapmotor'),
    ('לקסוס', 'לקסוס', 'Lexus'), ("מ.ג'י", 'MG', 'MG'), ('מאן', 'MAN', 'MAN'), ('מזארטי', 'מזראטי', 'Maserati'),
    ('מזדה', 'מאזדה', 'Mazda'), ('מיני', 'מיני', 'Mini'), ('מיצובישי', 'מיצובישי', 'Mitsubishi'), ('מקלארן', 'מקלארן', 'McLaren'),
    ('מקסוס', 'מקסוס', 'Maxus'), ('מרוטי סוזוקי', 'סוזוקי', 'Suzuki'), ('מרצדס', 'מרצדס-בנץ', 'Mercedes-Benz'),
    ('ניאו', 'NIO', 'NIO'), ('ניסאן', 'ניסאן', 'Nissan'), ('סאאב', 'סאאב', 'Saab'), ('סאנגיונג', 'סאנגיונג', 'SsangYong'),
    ('סובארו', 'סובארו', 'Subaru'), ('סוזוקי', 'סוזוקי', 'Suzuki'), ('סיאט', 'סיאט', 'Seat'), ('סיטרואן', 'סיטרואן', 'Citroen'),
    ('סמארט', 'סמארט', 'Smart'), ('סקודה', 'סקודה', 'Skoda'), ('סקיוול', 'סקיוול', 'Skywell'), ('סרס', 'סרס', 'Seres'),
    ('פוטון', 'פוטון', 'Foton'), ('פולסטאר', 'פולסטאר', 'Polestar'), ('פולקסווגן', 'פולקסווגן', 'Volkswagen'),
    ('פורד', 'פורד', 'Ford'), ('פורשה', 'פורשה', 'Porsche'), ('פורתינג', 'פורתינג', 'Forthing'), ('פיאט', 'פיאט', 'Fiat'),
    ("פיג'ו", "פיג'ו", 'Peugeot'), ('פרארי', 'פרארי', 'Ferrari'), ("צ'רי", "צ'רי", 'Chery'), ('קאדילאק', 'קאדילאק', 'Cadillac'),
    ('קופרה', 'קופרה', 'Cupra'), ('קיה', 'קיה', 'Kia'), ("קיי ג'י מובילי", 'KGM', 'KGM'), ('קרייזלר', 'קרייזלר', 'Chrysler'),
    ('רובר', 'רובר', 'Rover'), ('רולס רויס', 'רולס-רויס', 'Rolls-Royce'), ('רנו', 'רנו', 'Renault'), ('שברולט', 'שברולט', 'Chevrolet'),
    ('אסטון מרטין', 'אסטון מרטין', 'Aston Martin'),
]
BRANDS.sort(key=lambda b: -len(b[0]))
SEED = ['מיני', 'לינקולן', 'דודג', 'למבורגיני', 'אסטון', 'מקלארן', 'לוטוס', "לנצ'יה", 'גרייט', "ג'יי", 'סמארט', 'האמר',
        'אקספנג', "ג'ילי", "צ'רי", 'פורשה', 'יגואר', 'בנטלי', 'פרארי']


def maker_names():
    s = set()
    def q(params):
        p = {'resource_id': CARS_RES, 'fields': 'tozeret_nm', 'distinct': 'true', 'limit': 100, **params}
        try:
            return [r['tozeret_nm'] for r in get(p)['records']]
        except Exception as e:  # רשת איטית — ממשיכים
            print('skip', params, e); return []
    # במאגר יש מגבלת 100 ערכים שונים לשאילתה — מפצלים לפי שנה וסוג דלק
    for y in range(1990, 2028):
        for fuel in ('בנזין', 'חשמל', 'דיזל'):
            s |= set(q({'filters': json.dumps({'shnat_yitzur': y, 'sug_delek_nm': fuel}, ensure_ascii=False)}))
    for p in SEED:
        s |= set(q({'q': json.dumps({'tozeret_nm': p + ':*'}, ensure_ascii=False), 'plain': 'false'}))
    return s


def makers():
    out = {}
    for raw in maker_names():
        raw = raw.strip()
        for key, he, en in BRANDS:
            if raw.startswith(key):
                out[he] = en; break
        else:
            he = raw.split()[0].strip('-"')
            out.setdefault(he, '')
    return [{'he': he, 'en': en} for he, en in sorted(out.items())]


if __name__ == '__main__':
    c = cities(); m = makers()
    with open(os.path.join(ROOT, 'data', 'cities.json'), 'w', encoding='utf-8') as f:
        json.dump({'source': 'הלמ"ס — רשימת יישובים (data.gov.il)', 'resource': CITIES_RES, 'cities': c}, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(ROOT, 'data', 'car_makers.json'), 'w', encoding='utf-8') as f:
        json.dump({'source': 'משרד התחבורה — מאגר כלי הרכב (data.gov.il)', 'resource': CARS_RES, 'makers': m}, f, ensure_ascii=False, separators=(',', ':'))
    print(len(c), 'cities,', len(m), 'makers')
