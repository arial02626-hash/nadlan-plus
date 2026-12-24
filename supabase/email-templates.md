# תבניות מייל בעברית ל-NexIL (להדביק ב-Supabase)

**איפה:** Supabase ← Authentication ← Emails (Email Templates). לכל תבנית: להחליף את **Subject** ואת **Message body** בטקסט שלמטה ← Save.

**חשוב:** הקישורים בתבניות האלה מובילים לדף באתר שבו לוחצים "אישור". כך סורקי מייל (כמו של Gmail) שפותחים קישורים מראש לא "שורפים" אותם. ב-URL Configuration צריך Site URL = `https://arial02626-hash.github.io/nadlan-plus/`. הכתובת חייבת להסתיים ב-`/`: ממנה נבנים גם הקישורים וגם הלוגו שבמייל (`assets/icons/icon-192.png`).

**שם השולח:** במייל המובנה של Supabase אי אפשר לשנות את כתובת השולח. כדי שיופיע "NexIL" כשולח צריך שירות מייל משלכם (Custom SMTP, למשל Resend עם דומיין משלכם) — ב-Authentication ← Emails ← SMTP Settings: Sender name = `NexIL`.

---

## 1. Confirm signup (אישור הרשמה)
**Subject:** `אישור ההרשמה ל-NexIL`

```html
<div dir="rtl" lang="he" style="font-family:Arial,Helvetica,sans-serif;background:#F5F1EC;padding:24px 12px">
  <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:16px;padding:28px 24px;text-align:right;color:#2B2326">
    <p style="margin:0 0 20px;font-size:22px;font-weight:bold;color:#9B5470"><img src="{{ .SiteURL }}assets/icons/icon-192.png" width="40" height="40" alt="" style="vertical-align:middle;border:0;margin-left:10px">NexIL</p>
    <p style="margin:0 0 18px;font-size:16px;line-height:1.6">שלום, תודה שנרשמתם ל-NexIL. כדי להפעיל את החשבון, אשרו את כתובת המייל:</p>
    <p style="margin:0 0 24px"><a href="{{ .SiteURL }}#confirm?token_hash={{ .TokenHash }}&type=email" style="display:inline-block;background:#9B5470;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 28px;border-radius:999px">אישור המייל</a></p>
    <p style="margin:0 0 12px;font-size:12px;color:#6E6068;line-height:1.6">הכפתור לא נפתח? מעתיקים את הכתובת הזאת לדפדפן:<br><span dir="ltr" style="word-break:break-all">{{ .SiteURL }}#confirm?token_hash={{ .TokenHash }}&amp;type=email</span></p>
    <p style="margin:0;font-size:12px;color:#6E6068;line-height:1.6">לא נרשמתם? אפשר להתעלם מהמייל. אחרי האישור נכנסים לאתר עם המייל והסיסמה שבחרתם.</p>
  </div>
</div>
```

## 2. Reset password (איפוס סיסמה)
**Subject:** `בחירת סיסמה חדשה — NexIL`

```html
<div dir="rtl" lang="he" style="font-family:Arial,Helvetica,sans-serif;background:#F5F1EC;padding:24px 12px">
  <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:16px;padding:28px 24px;text-align:right;color:#2B2326">
    <p style="margin:0 0 20px;font-size:22px;font-weight:bold;color:#9B5470"><img src="{{ .SiteURL }}assets/icons/icon-192.png" width="40" height="40" alt="" style="vertical-align:middle;border:0;margin-left:10px">NexIL</p>
    <p style="margin:0 0 18px;font-size:16px;line-height:1.6">ביקשתם לבחור סיסמה חדשה לחשבון ב-NexIL. לחצו כדי להמשיך:</p>
    <p style="margin:0 0 24px"><a href="{{ .SiteURL }}#confirm?token_hash={{ .TokenHash }}&type=recovery" style="display:inline-block;background:#9B5470;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 28px;border-radius:999px">בחירת סיסמה חדשה</a></p>
    <p style="margin:0 0 12px;font-size:12px;color:#6E6068;line-height:1.6">הכפתור לא נפתח? מעתיקים את הכתובת הזאת לדפדפן:<br><span dir="ltr" style="word-break:break-all">{{ .SiteURL }}#confirm?token_hash={{ .TokenHash }}&amp;type=recovery</span></p>
    <p style="margin:0;font-size:12px;color:#6E6068;line-height:1.6">לא ביקשתם? אפשר להתעלם — הסיסמה שלכם לא תשתנה.</p>
  </div>
</div>
```

## 3. Change email address (שינוי מייל)
**Subject:** `אישור כתובת מייל חדשה — NexIL`

```html
<div dir="rtl" lang="he" style="font-family:Arial,Helvetica,sans-serif;background:#F5F1EC;padding:24px 12px">
  <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:16px;padding:28px 24px;text-align:right;color:#2B2326">
    <p style="margin:0 0 20px;font-size:22px;font-weight:bold;color:#9B5470"><img src="{{ .SiteURL }}assets/icons/icon-192.png" width="40" height="40" alt="" style="vertical-align:middle;border:0;margin-left:10px">NexIL</p>
    <p style="margin:0 0 18px;font-size:16px;line-height:1.6">אשרו את כתובת המייל החדשה לחשבון שלכם ב-NexIL:</p>
    <p style="margin:0 0 24px"><a href="{{ .SiteURL }}#confirm?token_hash={{ .TokenHash }}&type=email_change" style="display:inline-block;background:#9B5470;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 28px;border-radius:999px">אישור המייל החדש</a></p>
    <p style="margin:0 0 12px;font-size:12px;color:#6E6068;line-height:1.6">הכפתור לא נפתח? מעתיקים את הכתובת הזאת לדפדפן:<br><span dir="ltr" style="word-break:break-all">{{ .SiteURL }}#confirm?token_hash={{ .TokenHash }}&amp;type=email_change</span></p>
    <p style="margin:0;font-size:12px;color:#6E6068;line-height:1.6">לא ביקשתם לשנות מייל? אל תאשרו, וכתבו לנו דרך טופס יצירת הקשר באתר.</p>
  </div>
</div>
```
