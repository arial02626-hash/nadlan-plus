// חבילה 6 (17.12.2026): מוחקת מהאחסון את הקבצים של מודעות שנמחקו.
// מסד הנתונים רושם אותם ב-public.storage_trash (טריגר after delete), ו-pg_cron קורא לפונקציה הזו כל לילה.
// הפונקציה מוחקת רק קבצים שכבר בתור — קריאה ממישהו אחר לא יכולה למחוק שום דבר אחר.
// מפתח השרת (service role) קיים רק כאן, בסביבת Supabase, ולא באתר.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async () => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: rows, error } = await sb.from('storage_trash').select('id, bucket, path').order('id').limit(1000);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  let removed = 0;
  const by: Record<string, { id: number; path: string }[]> = {};
  for (const r of rows ?? []) (by[r.bucket] ??= []).push(r);
  for (const [bucket, list] of Object.entries(by)) {
    for (let i = 0; i < list.length; i += 100) {
      const part = list.slice(i, i + 100);
      const { error: e } = await sb.storage.from(bucket).remove(part.map((x) => x.path));
      if (e) { console.warn('storage-gc', bucket, e.message); continue; }   // ננסה שוב בלילה הבא
      await sb.from('storage_trash').delete().in('id', part.map((x) => x.id));
      removed += part.length;
    }
  }
  return Response.json({ ok: true, queued: rows?.length ?? 0, removed });
});
