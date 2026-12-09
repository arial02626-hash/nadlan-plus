#!/usr/bin/env python3
"""
נתוני שוק אמיתיים ל-NexIL: מדד מחירי הדירות של הלמ״ס (ארצי, לפי מחוזות, ודירות חדשות)
מקור: ממשק ה-API הפתוח של הלשכה המרכזית לסטטיסטיקה — https://api.cbs.gov.il (חינם, בלי מפתח)
פלט: data/market.json — האתר קורא ממנו (src/app30.js). רץ אוטומטית ב-GitHub Actions (.github/workflows/market-data.yml).
הרצה: python scripts/market_data.py   ללא ספריות חיצוניות.
"""
import json, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'data' / 'market.json'
API = 'https://api.cbs.gov.il/index/data'
UA = {'User-Agent': 'nadlan-plus market data (open data)'}
START = '01-2016'

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read().decode('utf-8')

def series_list():
    """כל המדדים בפרק 'מדד ומחירים ממוצעים משוק הדירות' (aa), עם הקוד והשם"""
    root = ET.fromstring(get(f'{API}/price_all?lang=he&chapter=aa&format=xml&PageSize=100'))
    out = {}
    for ix in root.iter('index'):
        code, name = ix.get('code'), (ix.findtext('index_name') or '').strip()
        if code and name and code not in out: out[code] = name
    return out

def history(code):
    end = date.today().strftime('%m-%Y')
    d = json.loads(get(f'{API}/price?id={code}&startPeriod={START}&endPeriod={end}&format=json&download=false&lang=he&PageSize=500'))
    pts, base = [], ''
    for m in d.get('month', []):
        for p in m.get('date', []):
            cb = p.get('currBase') or {}
            if cb.get('value') is None: continue
            base = base or cb.get('baseDesc', '')
            pts.append({'y': p['year'], 'm': p['month'], 'v': cb['value'], 'pct': p.get('percent'), 'yoy': p.get('percentYear'), 'base': cb.get('baseDesc', '')})
    pts.sort(key=lambda x: (x['y'], x['m']))
    # המדד מחושב לפעמים בבסיסים שונים לאורך הזמן: שומרים רק את הרצף בבסיס האחרון
    last = pts[-1]['base'] if pts else ''
    pts = [p for p in pts if p['base'] == last]
    return [{k: p[k] for k in ('y', 'm', 'v', 'pct', 'yoy')} for p in pts], last

def main():
    try:
        names = series_list()
        series = []
        for code, name in names.items():
            try: pts, base = history(code)
            except Exception as e: print(f'דילוג על {name} ({code}): {e}', file=sys.stderr); continue   # סדרה שה-API לא מחזיר — לא עוצרים בגללה
            if len(pts) >= 6: series.append({'code': code, 'name': name, 'base': base, 'points': pts})
        if not series: raise RuntimeError('לא התקבלו סדרות')
    except Exception as e:
        print('שגיאה במשיכת נתוני הלמ״ס:', e, file=sys.stderr); return 1    # הקובץ הקודם נשאר
    data = {'updated': date.today().isoformat(), 'source': 'הלשכה המרכזית לסטטיסטיקה — מדד מחירי הדירות', 'sourceUrl': 'https://www.cbs.gov.il/he/Pages/%D7%9E%D7%93%D7%93%D7%99-%D7%9E%D7%97%D7%99%D7%A8%D7%99%D7%9D-%D7%91%D7%90%D7%9E%D7%A6%D7%A2%D7%95%D7%AA-API.aspx',
            'note': 'מדד מחירי דירות בבעלות (לא שכירות), לפי עסקאות שדווחו לרשות המסים. הנתון לחודש מתפרסם באיחור של כחודשיים.', 'series': series}
    old = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
    new = json.dumps(data, ensure_ascii=False, indent=1)
    if json.loads(old or '{}').get('series') == series: print('אין נתונים חדשים'); return 0
    OUT.write_text(new, encoding='utf-8'); print(f'נשמרו {len(series)} סדרות:', ', '.join(s['name'] for s in series)); return 0

if __name__ == '__main__': sys.exit(main())
