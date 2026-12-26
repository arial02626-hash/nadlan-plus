# האחסון של NexIL (Cloudflare)

האתר נשאר אותו אתר: קבצים מוכנים שנבנים ב-`python src/build.py`. התיקייה הזאת רק מעלה אותם לאחסון עם הגדרות אבטחה,
ומכינה תצוגה מקדימה לקישור של מודעה (תמונה, מחיר ועיר) בוואטסאפ, פייסבוק וטלגרם.

| קובץ | מה הוא עושה |
|---|---|
| `pack.mjs` | מעתיק ל-`.cf/site` רק קבצים שגולשים צריכים, בודק אותם וכותב את כותרות האבטחה (`_headers`) |
| `worker.mjs`, `preview.mjs` | הקוד היחיד שרץ באחסון: תצוגה מקדימה לקישורים. גולש רגיל לא עובר דרכו |
| `test.mjs` | כל הבדיקות, בלי רשת: `node hosting/test.mjs` |
| `serve.mjs` | האתר על המחשב בדיוק כמו באחסון: `node hosting/serve.mjs 8765` |
| `../wrangler.jsonc` | ההגדרות של Cloudflare |

**ביום יום אין מה לעשות:** כל `git push` ל-main עולה לבד. אם `pack.mjs` מוצא בעיה הוא נעצר, והגרסה הקודמת נשארת באוויר.

## כללים, כדי שדברים לא ייחסמו
- אין `onerror="…"` או `onclick="…"` בתוך HTML. לתמונה שלא נטענה: `data-err="rm"` (להסיר) או `data-err="hide"` (להסתיר).
- קוד מוטמע ב-HTML מוכר לפי טביעת אצבע ש-`pack.mjs` מחשב לבד. אין צורך לעדכן כלום.
- כתובת חיצונית חדשה (ספרייה, API, סיור וירטואלי, סטטיסטיקה) צריך להוסיף ל-`csp` ב-`pack.mjs`. סיורים נלקחים לבד מ-`TOUR_HOSTS`.
- קובץ ציבורי חדש שלא ב-`assets/` או ב-`p/` צריך להוסיף ל-`FILES` ב-`pack.mjs`.

## החיבור הראשון (פעם אחת, לפי הסדר)

### 1. כתובת לבדיקה ✅ בוצע ב-26.12.2026: https://nexil.arial02626.workers.dev
Cloudflare ← **Workers & Pages** ← **Create application** ← **From Git repository** ← **Connect GitHub** ← לאשר גישה **רק** ל-`nadlan-plus` (‏Only select repositories) ← לבחור אותו ברשימה.
- Project name: `nexil` (חייב להיות זהה ל-`name` ב-`wrangler.jsonc`)
- Build command: `node hosting/pack.mjs`
- Deploy command: `npx wrangler@4.177.0 deploy`
- **Enable Preview builds** כבוי, כדי שענף עבודה לא יעלה לכתובת ציבורית. **Protect with Cloudflare Access** כבוי. את מפתח הבנייה (`nexil build token`) Cloudflare יוצר ושומר לבד. בסוף: **Deploy**.

בנייה לוקחת פחות מדקה, והיומן נמצא ב-Deployments. הכתובת הזאת לא נכנסת לגוגל. קישורים שנשלחים במייל (איפוס סיסמה) מובילים עדיין לכתובת הישנה, עד סעיף 4.
תצוגה מקדימה בודקים שם עם `/_ad/?listing=u<מספר>` ו-`/_ad/p/?<מספר>`, כי הכלל מסעיף 3 קיים רק בדומיין.

### 2. הדומיין (אריאל)
1. Cloudflare ← **Add a domain** ← `nex-il.co.il` ← תוכנית **Free**.
2. להעתיק את שני שרתי השמות ש-Cloudflare נותן, ולהדביק אותם אצל הרשם (Jetserver) במקום הקיימים.
3. לחכות ש-Cloudflare יכתוב **Active** (עד 24 שעות).

### 3. חיבור הדומיין לאתר (רק אחרי שאריאל אישר את כתובת הבדיקה)
1. ב-`wrangler.jsonc`: ‏`"routes": [{ "pattern": "nex-il.co.il", "custom_domain": true }]`, ואז commit ו-push (רק הקובץ הזה). הכתובת ותעודת ה-https נוצרות לבד. `workers_dev` נשאר `true` עד סוף הבדיקות.
2. **SSL/TLS ← Edge Certificates**: להדליק **Always Use HTTPS**, ו-Minimum TLS Version ל-1.2.
3. **DNS**: רשומה `AAAA`, שם `www`, תוכן `100::`, ‏**Proxied**.
4. **Rules ← Redirect Rule** בשם `www to root`: ‏Wildcard pattern ‏`https://www.*` ← Target URL ‏`https://${1}`, קוד 301, עם Preserve query string.
5. **Rules ← URL Rewrite Rule** בשם `Ad link previews` ← Custom filter expression ← Edit expression:

```
not any(http.request.headers.names[*] == "sec-fetch-mode") and not starts_with(http.request.uri.path, "/_ad") and (http.request.uri.path eq "/p/" or http.request.uri.query contains "listing=" or http.request.uri.query contains "car=" or http.request.uri.query contains "prj=" or http.request.uri.query contains "agency=" or http.request.uri.query contains "agent=" or http.request.uri.query contains "dealer=")
```

   Path ← Rewrite to ← **Dynamic**: ‏`concat("/_ad", http.request.uri.path)`. ‏Query ← **Preserve**.
   בלי הכלל הזה האתר עובד רגיל, וקישורים פשוט מראים את התמונה הכללית.
6. **Analytics ← Web Analytics**: לכבות הוספה אוטומטית של קוד (מדיניות האבטחה חוסמת אותו, וגם מדיניות הפרטיות לא מזכירה אותו).
7. **Security ← Bots**: לבדוק ש-Bot Fight Mode כבוי. הוא עלול לחסום את וואטסאפ ופייסבוק כשהם מכינים תצוגה מקדימה.
8. **לפני שממשיכים לסעיף 4:** ‏`https://nex-il.co.il/`, ‏`/en` וקישור למודעה אחת נפתחים, ו-`http://` ו-`www` עוברים לכתובת הראשית. סעיף 4 שולח לשם את כל מי שמגיע לכתובת הישנה.

### 4. האתר עובר לכתובת החדשה
כדאי לעשות את זה לפני שמתחילים לעבוד עם מתווכים וגולשים אמיתיים. אחרי המעבר כולם נכנסים לחשבון מחדש, ומה שנשמר רק במכשיר
(מועדפים, חיפושים שמורים, הערות ותאריכים על לידים, טיוטות, הגדרות תצוגה) לא עובר. מי שצריך הערות על לידים מעתיק אותן קודם.
1. `src/build.py`: ‏`SITE_URL = 'https://nex-il.co.il/'`. מזה, אחרי הבנייה (שלב 5 ברשימה הזאת): כתובות נקיות בלי `.html`, מפת אתר, קישורי שפה, ומעבר אוטומטי מהכתובת הישנה ב-GitHub לאותו דף בחדשה.
2. המסמכים המשפטיים, באותו commit: ב-`docs/legal/מדיניות_פרטיות.md` (סעיף 5 במסמך) מוסיפים שורה ל-Cloudflare (אחסון האתר והגנה עליו, ארה״ב / גלובלי, נתונים טכניים), וב-`docs/legal/הסכם_אבטחת_מידע.md` מוסיפים אותו בכל מקום שכתוב GitHub. GitHub נשאר ברשימה בגלל הכתובת הישנה. מספר גרסה ותאריך חדשים. **לא לפני המעבר**, כי עד אז GitHub הוא הנכון.
3. המיילים: `DEFAULT_SITE` ב-`supabase/functions/notify-lead/logic.js`, ולהעלות מחדש עם `supabase functions deploy notify-lead --no-verify-jwt` (חובה בלי בדיקת JWT, אחרת המיילים על לידים נעצרים). אם מוגדר `SITE_URL` ב-Secrets של Supabase, לעדכן גם שם. גם `supabase/email-templates.md`, `docs/השוואת_סליקה.md` ו-`CLAUDE.md`.
4. Supabase ← Authentication ← URL Configuration: ‏Site URL ‏`https://nex-il.co.il/`, ‏Redirect URLs ‏`https://nex-il.co.il/**`. אחרי שהכול עובד מסירים משם את הכתובת הישנה.
5. `python src/build.py`, אחר כך `node hosting/test.mjs`, ואז commit ו-push של כל הקבצים שנוצרו.
6. ב-GitHub **לא** מכבים את Pages: משם אנשים עוברים לכתובת החדשה.
7. מי שהתקין את האפליקציה מהכתובת הישנה: למחוק ולהתקין מהחדשה.

### 5. מה בודקים
- https פתוח, `http://` ו-`www` עוברים לכתובת הראשית, והקישור הישן ב-GitHub עובר לאותו דף.
- [securityheaders.com](https://securityheaders.com) נותן A לפחות.
- קישור למודעה אמיתית בוואטסאפ מראה תמונה, מחיר ועיר. וואטסאפ זוכר קישור ישן, לכן בודקים עם מודעה שעוד לא נשלחה.
- כניסה, הרשמה, "שכחתי סיסמה", חיפוש קולי, מפה, סיור, העלאת תמונה, אנגלית וערבית, והאפליקציה באייפון.
- טופס אחד של יזם: המייל מגיע עם קישור ל-`nex-il.co.il`, ובלוח המנהל כתוב "נשלח".
- אחרי שהכול עובד: `"workers_dev": false`.

## אם משהו השתבש
- **גרסה לא טובה:** ‏Workers & Pages ← `nexil` ← Deployments ← הגרסה הקודמת ← **Rollback**. אחר כך מתקנים ודוחפים.
- **הכתובת החדשה לא עובדת אחרי סעיף 4:** Rollback לא עוצר את המעבר מהכתובת הישנה. מחזירים את `SITE_URL` הקודם ב-`src/build.py`, מריצים `python src/build.py`, ואז commit ו-push. האתר הישן חוזר לעבוד לבד.
- **משהו נחסם באתר:** בקונסול של הדפדפן כתוב "Content Security Policy" עם הכתובת שנחסמה. מוסיפים אותה ל-`pack.mjs`.
- **תצוגה מקדימה לא מופיעה:** לבדוק את הכלל `Ad link previews`, ואת `/_ad/?listing=u<מספר>` בדפדפן בגלישה בסתר (דפדפן מקבל את הדף הרגיל; לבדיקה: `curl "https://nex-il.co.il/?listing=u<מספר>"`).
- **מגבלות החינם:** קבצים ללא הגבלה. התצוגה המקדימה עד 100,000 בקשות ביום; אם נגמר, רק היא מפסיקה.
