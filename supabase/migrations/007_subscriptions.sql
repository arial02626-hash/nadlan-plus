-- =====================================================================
-- נדלן+ — שינוי 7: מנויים (בסיס / מקצועי) עם 14 יום ניסיון בחינם
-- להריץ אחרי 001–006.
--   * ניסיון אחד לכל משתמש, בלי כרטיס אשראי ובלי חיוב אוטומטי בסופו: בסוף הניסיון המשתמש בוחר אם לשלם.
--   * פרימיום (הקפצת מודעות) = מסלול "מקצועי" בתוקף. נשמר ב-profiles.premium_until, כך שכל שאר האתר לא משתנה.
--   * המשתמש לא כותב ישירות לטבלה: רק דרך הפונקציות למטה. תשלום אמיתי מעדכן את הטבלה רק מהשרת
--     (פונקציית apply_payment, שתופעל מה-Webhook של חברת הסליקה שתיבחר).
-- =====================================================================

create table public.subscriptions (
  user_id              uuid primary key references public.profiles (id) on delete cascade,
  plan                 text not null check (plan in ('basic', 'pro')),
  status               text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  trial_used           boolean not null default false,
  trial_ends_at        timestamptz,
  current_period_end   timestamptz,
  cancel_at_period_end boolean not null default false,
  provider             text,      -- שם חברת הסליקה (אחרי שנבחר)
  provider_ref         text,      -- מזהה הוראת הקבע אצלה
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
create policy "sub: read own or admin" on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
-- אין policy לכתיבה: רק דרך הפונקציות (security definer) או השרת

-- guard_profile (001) מונע ממשתמש לשנות לעצמו premium_until. פונקציות המנוי מסמנות את עצמן כדי לעבור אותו.
create or replace function public.guard_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() and coalesce(current_setting('app.billing', true), '') <> 'on' then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    new.premium_until := old.premium_until;
  end if;
  return new;
end $$;

create or replace function public.sync_premium(uid uuid) returns void language plpgsql security definer set search_path = public as $$
declare s public.subscriptions; until date;
begin
  select * into s from subscriptions where user_id = uid;
  if s.plan = 'pro' and s.status = 'trialing' then until := s.trial_ends_at::date;
  elsif s.plan = 'pro' and s.status in ('active', 'past_due') then until := s.current_period_end::date;
  else until := null; end if;
  perform set_config('app.billing', 'on', true);
  update profiles set premium_until = until where id = uid;
  perform set_config('app.billing', '', true);
end $$;

create or replace function public.start_trial(p_plan text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_plan not in ('basic', 'pro') then raise exception 'bad plan'; end if;
  if exists (select 1 from subscriptions where user_id = auth.uid() and (trial_used or status in ('active', 'past_due'))) then raise exception 'trial used'; end if;
  insert into subscriptions (user_id, plan, status, trial_used, trial_ends_at)
  values (auth.uid(), p_plan, 'trialing', true, now() + interval '14 days')
  on conflict (user_id) do update set plan = excluded.plan, status = 'trialing', trial_used = true, trial_ends_at = excluded.trial_ends_at, cancel_at_period_end = false, updated_at = now();
  perform sync_premium(auth.uid());
end $$;

create or replace function public.cancel_subscription() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update subscriptions set status = case when status = 'trialing' then 'canceled' else status end,
                           cancel_at_period_end = (status <> 'trialing'), updated_at = now()
  where user_id = auth.uid();
  perform sync_premium(auth.uid());
  -- במנוי בתשלום: הפרימיום נשאר עד סוף התקופה ששולמה; את הוראת הקבע אצל חברת הסליקה מבטל ה-Webhook / השרת
end $$;

create or replace function public.resume_subscription() returns void language plpgsql security definer set search_path = public as $$
begin
  update subscriptions set cancel_at_period_end = false, updated_at = now() where user_id = auth.uid() and status in ('active', 'past_due');
end $$;

-- רק לשרת (service role), מה-Webhook של חברת הסליקה: תשלום הצליח
create or replace function public.apply_payment(uid uuid, p_plan text, period_end timestamptz, p_provider text, p_ref text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into subscriptions (user_id, plan, status, trial_used, current_period_end, provider, provider_ref)
  values (uid, p_plan, 'active', true, period_end, p_provider, p_ref)
  on conflict (user_id) do update set plan = p_plan, status = 'active', current_period_end = period_end, provider = p_provider, provider_ref = p_ref, cancel_at_period_end = false, updated_at = now();
  perform sync_premium(uid);
end $$;
revoke all on function public.apply_payment(uuid, text, timestamptz, text, text) from public, anon, authenticated;
revoke all on function public.sync_premium(uuid) from public, anon, authenticated;
grant execute on function public.start_trial(text), public.cancel_subscription(), public.resume_subscription() to authenticated;
