"""ממוצע מחירי עסקאות בשנה האחרונה, לפי עיר / שכונה ומספר חדרים — מאגר מידע נדל"ן (רשות המסים, nadlan.gov.il).
הקבצים הציבוריים שהאתר הממשלתי עצמו טוען (data.nadlan.gov.il/api/pages/...). אין להם CORS, ולכן נשמרים מראש ל-data/deals.json.
האתר הממשלתי עונה רק מכתובות בישראל — מריצים מהמחשב (לא מ-GitHub Actions):  python scripts/deals_data.py
המאגר מתעדכן לאט (ראו "version"); כדאי להריץ פעם בחודש."""
import json, time, urllib.request, pathlib, sys

BASE = 'https://data.nadlan.gov.il/api/pages/'
# שם באתר → סמל יישוב (למ"ס). השם שחוזר מהשרת נבדק מול המילה הראשונה.
CITIES = {
    'תל אביב-יפו': 5000, 'ירושלים': 3000, 'חיפה': 4000, 'רמת גן': 8600, 'גבעתיים': 6300, 'הרצליה': 6400, 'חולון': 6600,
    'בת ים': 6200, 'פתח תקווה': 7900, 'ראשון לציון': 8300, 'נתניה': 7400, 'באר שבע': 9000, 'אשדוד': 70, 'אשקלון': 7100,
    'רחובות': 8400, 'כפר סבא': 6900, 'רעננה': 8700, 'הוד השרון': 9700, 'מודיעין-מכבים-רעות': 1200, 'בני ברק': 6100,
    'בית שמש': 2610, 'אלעד': 1309, 'ביתר עילית': 3780, 'מודיעין עילית': 3797, 'רמלה': 8500, 'לוד': 7000, 'נצרת': 7300,
    'ראש העין': 2640, 'נס ציונה': 7200, 'יבנה': 2660, 'עפולה': 7700, 'טבריה': 6700, 'קריית אתא': 6800, 'אילת': 2600,
    'צפת': 8000, 'קריית ביאליק': 9500, 'קריית מוצקין': 8200, 'אור יהודה': 2400, 'יהוד-מונוסון': 9400, 'קריית אונו': 2620,
    'רמת השרון': 2650, 'גבעת שמואל': 681, 'קריית גת': 2630, 'אום אל-פחם': 2710, 'רהט': 1161, 'טייבה': 2730, 'סח\'נין': 7500, 'שפרעם': 8800,
}

def get(path):
    req = urllib.request.Request(BASE + path, headers={'User-Agent': 'Mozilla/5.0 (site data refresh)'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode('utf-8-sig'))

def rooms(d):
    out = {}
    for x in (d.get('trends') or {}).get('rooms') or []:
        p = (x.get('summary') or {}).get('lastYearAvgPrice')
        if p: out[str(x['numRooms'])] = int(p)
    return out

def add_rent(res):
    """שכר דירה ממוצע בשנה האחרונה (אותו מאגר): עיר לפי חדרים + ממוצע לשכונה (כל החדרים). בקשה אחת לעיר."""
    for name, city in res.items():
        time.sleep(0.15)
        try: d = get(f'settlement/rent/{CITIES[name]}.json')
        except Exception as e: print(name, 'שכירות:', e, file=sys.stderr); continue
        city['rent'] = rooms(d)
        hr = {}
        for nb in d.get('neighborhoodsPrices') or []:
            if nb.get('price'): hr[nb['title'].strip()] = int(nb['price'])
        if hr: city['rentHoods'] = hr

def main():
    if '--rent' in sys.argv:  # רק שכירות, על קובץ קיים (דקה בערך)
        p = pathlib.Path(__file__).resolve().parent.parent.joinpath('data', 'deals.json')
        out = json.loads(p.read_text(encoding='utf-8')); add_rent(out['cities'])
        p.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        print('שכירות:', sum(1 for c in out['cities'].values() if c.get('rent')), 'ערים', file=sys.stderr); return
    res, version, bad = {}, None, []
    for name, code in CITIES.items():
        try: d = get(f'settlement/buy/{code}.json')
        except Exception as e: bad.append(f'{name}: {e}'); continue
        got = (d.get('settlementName') or '').replace('-', ' ')
        if name.replace('-', ' ').split()[0].replace('יי', 'י') not in got.replace('יי', 'י'): bad.append(f'{name}: השרת החזיר "{got}"'); continue
        version = version or d.get('version')
        city = {'r': rooms(d), 'hoods': {}}
        for nb in d.get('otherNeighborhoods') or []:
            time.sleep(0.15)
            try: r = rooms(get(f'neighborhood/buy/{nb["id"]}.json'))
            except Exception: continue
            if r: city['hoods'][nb['title'].strip()] = r
        if city['r']: res[name] = city
        print(name, len(city['hoods']), 'שכונות', file=sys.stderr)
    add_rent(res)
    out = {'source': 'מאגר מידע נדל"ן — רשות המסים (nadlan.gov.il)', 'version': version, 'cities': res}
    pathlib.Path(__file__).resolve().parent.parent.joinpath('data', 'deals.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('ערים:', len(res), '| לא נמצאו:', bad or 'אין', file=sys.stderr)

if __name__ == '__main__': main()
