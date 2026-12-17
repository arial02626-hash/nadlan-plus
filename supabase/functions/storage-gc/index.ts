// NexIL — מחיקת קבצים מהאחסון שמסד הנתונים הכניס לתור (public.storage_trash).
// נקרא כל לילה מ-pg_cron (המשימה nexil-expire) עם הכותרת x-gc-key, מפתח שנשמר מוצפן ב-Vault.
// בלי המפתח הנכון: 401 ושום דבר לא קורה. מוחק רק נתיבים שכבר בתור.
// פריסה: verify_jwt = false (pg_cron שולח בלי JWT; ההגנה היא המפתח).
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const key = req.headers.get('x-gc-key') ?? '';
  const { data: ok, error: kErr } = await sb.rpc('storage_gc_key_ok', { p_key: key });
  if (kErr) return Response.json({ ok: false, error: kErr.message }, { status: 500 });
  if (!key || ok !== true) return Response.json({ ok: false }, { status: 401 });

  const started = Date.now();
  let removed = 0, failed = 0, lastId = 0;
  while (Date.now() - started < 50_000) {
    const { data: rows, error } = await sb.from('storage_trash').select('id, bucket, path')
      .gt('id', lastId).order('id').limit(500);
    if (error) return Response.json({ ok: false, error: error.message, removed }, { status: 500 });
    if (!rows?.length) break;
    lastId = rows[rows.length - 1].id;
    const by: Record<string, { id: number; path: string }[]> = {};
    for (const r of rows) (by[r.bucket] ??= []).push(r);
    for (const [bucket, list] of Object.entries(by)) {
      for (let i = 0; i < list.length; i += 100) {
        const part = list.slice(i, i + 100);
        // remove() מצליח גם כשחלק מהקבצים כבר לא קיימים
        const { error: e } = await sb.storage.from(bucket).remove(part.map((x) => x.path));
        if (e) { console.warn('storage-gc', bucket, e.message); failed += part.length; continue; }
        await sb.from('storage_trash').delete().in('id', part.map((x) => x.id));
        removed += part.length;
      }
    }
  }
  return Response.json({ ok: true, removed, failed });
});
