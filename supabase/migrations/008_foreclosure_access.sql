-- =====================================================================
-- נדלן+ — שינוי 8: מנוי "כונס נכסים" לקונים (49 ₪ לחודש, בלי ניסיון — חיוב מהיום הראשון)
-- להריץ אחרי 001–007. נפרד ממנויי המתווכים (טבלה משלו), כך שאפשר להחזיק את שניהם.
--   * הציבור רואה טיזר (עיר, חדרים, טווח מחיר). כתובת, תיק הנכס, מועדים ופרטי קשר — רק למנויים.
--   * חשוב: כשיהיו נכסי כונס אמיתיים במסד, לשמור את הפרטים הנעולים בטבלה שהקריאה ממנה עוברת דרך
--     public.has_fc_access() (למטה) — כדי שהנעילה תהיה בשרת ולא רק בממשק.
-- =====================================================================

create table public.fc_subscriptions (
  user_id              uuid primary key references public.profiles (id) on delete cascade,
  status               text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  trial_used           boolean not null default false,   -- ניסיון 7 ימים (כבוי כרגע באתר: FC_PLAN.trialDays)
  current_period_end   timestamptz not null,
  cancel_at_period_end boolean not null default false,
  provider             text,
  provider_ref         text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
alter table public.fc_subscriptions enable row level security;
create policy "fc: read own or admin" on public.fc_subscriptions for select using (user_id = auth.uid() or public.is_admin());

create or replace function public.has_fc_access() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from fc_subscriptions where user_id = auth.uid() and status in ('trialing', 'active', 'past_due') and current_period_end > now());
$$;
grant execute on function public.has_fc_access() to anon, authenticated;

create or replace function public.resume_fc() returns void language sql security definer set search_path = public as $$
  update fc_subscriptions set cancel_at_period_end = false, updated_at = now() where user_id = auth.uid() and status in ('active', 'past_due');
$$;
-- ניסיון 7 ימים בלי התחייבות (מוכן לעתיד; האתר מציג אותו רק כש-FC_PLAN.trialDays > 0)
create or replace function public.start_fc_trial() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from fc_subscriptions where user_id = auth.uid() and (trial_used or status in ('active', 'past_due'))) then raise exception 'trial used'; end if;
  insert into fc_subscriptions (user_id, status, trial_used, current_period_end) values (auth.uid(), 'trialing', true, now() + interval '7 days')
  on conflict (user_id) do update set status = 'trialing', trial_used = true, current_period_end = now() + interval '7 days', cancel_at_period_end = false, updated_at = now();
end $$;
create or replace function public.cancel_fc() returns void language sql security definer set search_path = public as $$
  update fc_subscriptions set status = case when status = 'trialing' then 'canceled' else status end, cancel_at_period_end = (status <> 'trialing'), updated_at = now() where user_id = auth.uid();
$$;
grant execute on function public.cancel_fc(), public.resume_fc(), public.start_fc_trial() to authenticated;

-- רק לשרת (service role), מה-Webhook של חברת הסליקה
create or replace function public.apply_fc_payment(uid uuid, period_end timestamptz, p_provider text, p_ref text) returns void
language sql security definer set search_path = public as $$
  insert into fc_subscriptions (user_id, status, current_period_end, provider, provider_ref) values (uid, 'active', period_end, p_provider, p_ref)
  on conflict (user_id) do update set status = 'active', current_period_end = period_end, provider = p_provider, provider_ref = p_ref, cancel_at_period_end = false, updated_at = now();
$$;
revoke all on function public.apply_fc_payment(uuid, timestamptz, text, text) from public, anon, authenticated;
