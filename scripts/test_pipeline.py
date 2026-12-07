#!/usr/bin/env python3
"""בדיקות יחידה לשכבת האימות של מנוע הכתבות. רצות לפני כל הפקה ב-GitHub Actions (בלי רשת ובלי עלות)."""
import json, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import daily_articles as D
D.MIN_WORDS, D.MAX_WORDS = 120, 800   # הכתבות לדוגמה בבדיקות קצרות; האורך הארוך נבדק בנפרד למטה

CAT = {'id': 'market', 'name': 'שוק ומחירים', 'brief': '', 'queries': []}
OFFICIAL = ['gov.il', 'boi.org.il', 'cbs.gov.il']
GOV = 'https://www.cbs.gov.il/he/mediarelease/Pages/2026/madad.aspx'
NEWS1, NEWS2 = 'https://www.example-news.co.il/a/123', 'https://www.other-site.com/b/456'
RETRIEVED = {GOV, NEWS1, NEWS2}

def para(extra=''):
    base = 'הנתונים שפורסמו השבוע מצביעים על שינוי בקצב העסקאות בשוק הדיור בישראל והמומחים מציינים כי התמונה אינה אחידה בין אזורי הארץ השונים ' * 3
    return base + extra

def good():
    return {'skip': False, 'title': 'מדד מחירי הדירות עלה בחודש האחרון', 'dek': 'תקציר קצר',
            'body': [{'h': 'הנתון', 'p': para('מדד מחירי הדירות עלה ב-0.4% לעומת החודש הקודם.')}, {'h': 'ההקשר', 'p': para()}],
            'claims': [{'text': 'מדד מחירי הדירות עלה ב-0.4% לעומת החודש הקודם', 'status': 'confirmed', 'source_urls': [GOV, NEWS1]}],
            'sources': [{'title': 'הלמ"ס', 'publisher': 'הלמ"ס', 'url': GOV}, {'title': 'כתבה', 'publisher': 'אתר חדשות', 'url': NEWS1}]}

def run(raw, retrieved=RETRIEVED, recent=()):
    return D.build_article(CAT, raw, retrieved, OFFICIAL, list(recent), '2026-11-22', {})

class T(unittest.TestCase):
    def test_good_article_passes(self):
        a, why = run(good()); self.assertIsNone(why); self.assertEqual(a['id'], '2026-11-22-market')
        self.assertEqual(a['claims'][0]['status'], 'confirmed'); self.assertEqual(len(a['sources']), 2)
    def test_skip_is_respected(self):
        a, why = run({'skip': True, 'reason': 'אין חדשות'}); self.assertIsNone(a); self.assertIn('skip', why)
    def test_invented_url_is_dropped(self):
        r = good(); r['sources'][1]['url'] = 'https://invented.example/never-searched'
        a, why = run(r); self.assertIsNone(a); self.assertIn('מקורות אמיתיים', why)
    def test_trailing_slash_and_www_still_match(self):
        r = good(); r['sources'][0]['url'] = 'https://cbs.gov.il/he/mediarelease/Pages/2026/madad.aspx/'
        a, why = run(r); self.assertIsNone(why)
    def test_unverified_numeric_claim_rejects_article(self):
        r = good(); r['claims'].append({'text': 'המחירים יעלו ב-9% בשנה הבאה', 'status': 'confirmed', 'source_urls': ['https://invented.example/x']})
        a, why = run(r); self.assertIsNone(a); self.assertIn('לא אומתו', why)
    def test_single_unofficial_source_cannot_be_confirmed(self):
        r = good(); r['claims'][0]['source_urls'] = [NEWS1]
        r['claims'] += [{'text': 'נתון נוסף מהלמ"ס', 'status': 'confirmed', 'source_urls': [GOV]}, {'text': 'נתון שלישי מהלמ"ס', 'status': 'confirmed', 'source_urls': [GOV]}]
        a, why = run(r); self.assertIsNone(why)
        self.assertEqual(a['claims'][0]['status'], 'partial')
    def test_two_independent_unofficial_sources_can_confirm(self):
        r = good(); r['claims'][0]['source_urls'] = [NEWS1, NEWS2]; r['sources'].append({'title': 'ב', 'url': NEWS2})
        a, why = run(r); self.assertIsNone(why); self.assertEqual(a['claims'][0]['status'], 'confirmed')
    def test_mostly_partial_is_rejected(self):
        r = good(); r['claims'][0]['source_urls'] = [NEWS1]; a, why = run(r)
        self.assertIsNone(a); self.assertIn('60%', why)
    def test_numbers_in_body_not_in_claims_rejected(self):
        r = good(); r['body'][1]['p'] = para('עלייה של 12% בירושלים, 8% בחיפה ו-15% באילת.')
        a, why = run(r); self.assertIsNone(a); self.assertIn('מספרים בגוף', why)
    def test_years_are_not_counted_as_loose_numbers(self):
        r = good(); r['body'][1]['p'] = para('בשנים 2024 ו-2025 וגם ב-2026 נרשמה מגמה דומה.')
        a, why = run(r); self.assertIsNone(why)
    def test_single_digit_percent_counts_as_a_number(self):
        r = good(); r['body'][1]['p'] = para('בירושלים 8% ובחיפה 7% בלבד.')
        a, why = run(r); self.assertIsNone(a); self.assertIn('מספרים בגוף', why)
    def test_small_plain_numbers_are_ignored(self):
        r = good(); r['body'][1]['p'] = para('מדובר בדירות של 4 חדרים בקומה 3.')
        a, why = run(r); self.assertIsNone(why)
    def test_duplicate_title_rejected(self):
        a, why = run(good(), recent=['מדד מחירי הדירות עלה בחודש האחרון']); self.assertIsNone(a); self.assertIn('דומה', why)
    def test_too_short_rejected(self):
        r = good(); r['body'] = [{'h': 'א', 'p': 'קצר מדי.'}, {'h': 'ב', 'p': 'גם זה.'}]; a, why = run(r)
        self.assertIsNone(a); self.assertIn('אורך', why)
    def test_parse_json_with_fences_and_noise(self):
        self.assertEqual(D.parse_json('הנה:\n```json\n{"a": 1}\n```'), {'a': 1})
        with self.assertRaises(ValueError): D.parse_json('אין כאן כלום')
    def test_merge_prunes_samples_and_old_and_replaces_same_id(self):
        old = [{'id': 's1', 'date': '2026-11-01', 'sample': True}, {'id': 'x', 'date': '2025-01-01'}, {'id': '2026-11-22-market', 'date': '2026-11-22', 'v': 1}, {'id': 'keep', 'date': '2026-11-10'}]
        m = D.merge(old, [{'id': '2026-11-22-market', 'date': '2026-11-22', 'v': 2}], '2026-11-22')
        self.assertEqual([a['id'] for a in m], ['2026-11-22-market', 'keep']); self.assertEqual(m[0]['v'], 2)
    def test_official_domain_matching(self):
        self.assertTrue(D.is_official('https://www.boi.org.il/x', OFFICIAL)); self.assertTrue(D.is_official('https://data.gov.il/x', OFFICIAL))
        self.assertFalse(D.is_official('https://evilgov.il/x', OFFICIAL)); self.assertFalse(D.is_official('https://gov.il.evil.com/x', OFFICIAL))
    def test_long_article_limits(self):
        old = D.MIN_WORDS, D.MAX_WORDS
        try:
            D.MIN_WORDS, D.MAX_WORDS = 600, 1600
            a, why = run(good()); self.assertIsNone(a); self.assertIn('אורך', why)          # ~140 מילים: קצר מדי לכתבה ארוכה
            r = good(); r['body'] = r['body'] + [{'h': f'סעיף {i}', 'p': para() + para()} for i in range(5)]
            a, why = run(r); self.assertIsNone(why); self.assertGreaterEqual(a['readMin'], 3)
        finally: D.MIN_WORDS, D.MAX_WORDS = old
    def test_drafts_mode_drops_dead_links_and_publishes(self):
        cfg = {'official_domains': OFFICIAL, 'categories': [CAT]}
        with tempfile.TemporaryDirectory() as d:
            ok = good(); (Path(d) / 'market.json').write_text(json.dumps({'category': 'market', 'raw': ok}, ensure_ascii=False), encoding='utf-8')
            new, log = D.run_drafts(d, cfg, {'articles': []}, dry=False, check_links=lambda u: True)
            self.assertEqual(len(new), 1); self.assertEqual(new[0]['engine']['model'], 'claude-subscription-routine'); self.assertFalse(list(Path(d).glob('*.json')))
            (Path(d) / 'market.json').write_text(json.dumps({'category': 'market', 'raw': ok}, ensure_ascii=False), encoding='utf-8')
            new, log = D.run_drafts(d, cfg, {'articles': []}, dry=True, check_links=lambda u: u == GOV)   # קישור החדשות "לא קיים"
            self.assertEqual(new, []); self.assertIn('מקורות', log['results'][0]['reason'])
    def test_plan_rotates_categories(self):
        cats = [{'id': str(i)} for i in range(7)]
        a, b = D.plan(4, cats, '2026-12-07'), D.plan(4, cats, '2026-12-08')
        self.assertEqual(len(a), 4); self.assertNotEqual(a[0]['id'], b[0]['id'])
    def test_cli_with_fixture_dry_run(self):
        with tempfile.TemporaryDirectory() as d:
            fx = Path(d) / 'fx.json'; fx.write_text(json.dumps({'text': json.dumps(good(), ensure_ascii=False), 'urls': sorted(RETRIEVED)}, ensure_ascii=False), encoding='utf-8')
            out = subprocess.run([sys.executable, str(Path(__file__).parent / 'daily_articles.py'), '--dry-run', '--categories', 'market', '--fixture', str(fx)], capture_output=True, text=True, encoding='utf-8', env={**__import__('os').environ, 'MIN_WORDS': '120', 'MAX_WORDS': '800', 'PYTHONIOENCODING': 'utf-8'})
            self.assertEqual(out.returncode, 0, out.stderr); self.assertIn('פורסמה', out.stdout)

if __name__ == '__main__': unittest.main(verbosity=1)
