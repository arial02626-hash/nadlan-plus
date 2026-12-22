-- NexIL - 032 (package 14, 22.12.2026): business dashboard in the personal area.
--   1. listing_stats also counts 'fav': a visitor saved the ad to favourites (counts only, no visitor data).
--   2. my_business_stats(): views, leads (phone + chat) and favourites of the signed-in user's own ads,
--      for the last 7 and 30 days (Asia/Jerusalem dates, today included), and views/leads per day for 30 days.
--   3. lead_stages: the stage of every lead (chat or price offer), saved per business so it is the same on every device.
--      Only the seller of that chat/offer can write a stage, and only for himself. Notes and follow-up dates stay on the device.
-- Nothing here deletes data. The site keeps working before this file is run (the dashboard is hidden, stages stay on the device).
-- Section 4 is a self-check: 34 checks with temporary users, always rolled back; any failure aborts the whole migration.
begin;

-- ---------- 1. 'fav' event ----------
alter table public.listing_stats drop constraint if exists listing_stats_ev_check;
alter table public.listing_stats add constraint listing_stats_ev_check check (ev in ('view', 'phone', 'msg', 'share', 'fav'));

create or replace function public.log_listing_event(p_kind text, p_id bigint, p_ev text)
returns void language plpgsql security definer set search_path = '' as $$
declare t timestamp := now() at time zone 'Asia/Jerusalem'; v_owner uuid;
begin
  if p_ev not in ('view', 'phone', 'msg', 'share', 'fav') then return; end if;
  if p_kind = 'home' then select owner_id into v_owner from public.listings where id = p_id and status = 'approved';
  elsif p_kind = 'car' then select owner_id into v_owner from public.car_listings where id = p_id and status = 'approved';
  else return; end if;
  if v_owner is null or v_owner = auth.uid() then return; end if;
  insert into public.listing_stats (kind, item_id, day, hour, ev, n) values (p_kind, p_id, t::date, extract(hour from t)::smallint, p_ev, 1)
  on conflict (kind, item_id, day, hour, ev) do update set n = public.listing_stats.n + 1;
end $$;
revoke all on function public.log_listing_event(text, bigint, text) from public;
grant execute on function public.log_listing_event(text, bigint, text) to anon, authenticated;

-- ---------- 2. the numbers of my own ads ----------
create or replace function public.my_business_stats()
returns json language sql stable security definer set search_path = '' as $$
  with t as (
    select (now() at time zone 'Asia/Jerusalem')::date as today
  ), mine as (
    select 'home'::text as kind, l.id from public.listings l where l.owner_id = (select auth.uid())
    union all
    select 'car'::text, c.id from public.car_listings c where c.owner_id = (select auth.uid())
  ), s as (   -- the last 30 dates, today included; last7 = the last 7 of them
    select x.kind, x.item_id, x.day, x.ev, x.n, x.day >= t.today - 6 as last7
      from public.listing_stats x
      join mine m on m.kind = x.kind and m.id = x.item_id
      cross join t
     where x.day between t.today - 29 and t.today
  ), per_item as (
    select m.kind, m.id,
           coalesce(sum(s.n) filter (where s.last7 and s.ev = 'view'), 0) as w_view,
           coalesce(sum(s.n) filter (where s.last7 and s.ev in ('phone', 'msg')), 0) as w_lead,
           coalesce(sum(s.n) filter (where s.last7 and s.ev = 'fav'), 0) as w_fav,
           coalesce(sum(s.n) filter (where s.ev = 'view'), 0) as m_view,
           coalesce(sum(s.n) filter (where s.ev in ('phone', 'msg')), 0) as m_lead,
           coalesce(sum(s.n) filter (where s.ev = 'fav'), 0) as m_fav
      from mine m left join s on s.kind = m.kind and s.item_id = m.id
     group by m.kind, m.id
  ), per_day as (
    select t.today - g.i as day,
           coalesce(sum(s.n) filter (where s.ev = 'view'), 0) as v_view,
           coalesce(sum(s.n) filter (where s.ev in ('phone', 'msg')), 0) as v_lead
      from t cross join generate_series(0, 29) as g(i)
      left join s on s.day = t.today - g.i
     group by t.today - g.i
  )
  select json_build_object(
    'today', (select t.today from t),
    'items', coalesce((select json_agg(json_build_object(
                 'kind', p.kind, 'id', p.id,
                 'w', json_build_object('view', p.w_view, 'lead', p.w_lead, 'fav', p.w_fav),
                 'm', json_build_object('view', p.m_view, 'lead', p.m_lead, 'fav', p.m_fav)) order by p.kind, p.id)
               from per_item p), '[]'::json),
    'days', (select json_agg(json_build_object('day', d.day, 'view', d.v_view, 'lead', d.v_lead) order by d.day) from per_day d));
$$;
revoke all on function public.my_business_stats() from public, anon;
grant execute on function public.my_business_stats() to authenticated;

-- ---------- 3. lead stages ----------
create table if not exists public.lead_stages (
  id              bigint generated always as identity primary key,
  owner_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  conversation_id bigint references public.conversations (id) on delete cascade,
  offer_id        bigint references public.offers (id) on delete cascade,
  stage           text not null,
  constraint lead_stages_stage_ok check (stage in ('new', 'work', 'visit', 'deal', 'done')),
  constraint lead_stages_one_lead check (num_nonnulls(conversation_id, offer_id) = 1),
  constraint lead_stages_owner_conversation unique (owner_id, conversation_id),
  constraint lead_stages_owner_offer unique (owner_id, offer_id)
);
create index if not exists lead_stages_conversation_idx on public.lead_stages (conversation_id);
create index if not exists lead_stages_offer_idx on public.lead_stages (offer_id);

alter table public.lead_stages enable row level security;
revoke all on table public.lead_stages from public, anon, authenticated;
grant select, insert, update, delete on table public.lead_stages to authenticated;

drop policy if exists "lead stages: read own" on public.lead_stages;
create policy "lead stages: read own" on public.lead_stages for select to authenticated
  using (owner_id = (select auth.uid()));
drop policy if exists "lead stages: seller adds" on public.lead_stages;
create policy "lead stages: seller adds" on public.lead_stages for insert to authenticated
  with check (owner_id = (select auth.uid())
    and (lead_stages.conversation_id is null or exists (select 1 from public.conversations c
          where c.id = lead_stages.conversation_id and c.seller_id = (select auth.uid())))
    and (lead_stages.offer_id is null or exists (select 1 from public.offers o
          where o.id = lead_stages.offer_id and o.seller_id = (select auth.uid()))));
drop policy if exists "lead stages: seller edits" on public.lead_stages;
create policy "lead stages: seller edits" on public.lead_stages for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid())
    and (lead_stages.conversation_id is null or exists (select 1 from public.conversations c
          where c.id = lead_stages.conversation_id and c.seller_id = (select auth.uid())))
    and (lead_stages.offer_id is null or exists (select 1 from public.offers o
          where o.id = lead_stages.offer_id and o.seller_id = (select auth.uid()))));
drop policy if exists "lead stages: delete own" on public.lead_stages;
create policy "lead stages: delete own" on public.lead_stages for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------- 4. self-check while applying ----------
-- Same technique as 031: temporary users inside a sub-transaction that is always rolled back, so no test data stays.
-- Any failed check aborts the whole migration (nothing above is kept either).
-- The result is written as a comment on my_business_stats().
do $t$
declare
  ok int := 0; f text := '';
  b uuid := gen_random_uuid(); d uuid := gen_random_uuid(); o uuid := gen_random_uuid();
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
  v_home bigint; v_car bigint; v_other bigint; v_wait bigint;
  c_mine bigint; c_buyer bigint; f_mine bigint; f_buyer bigint;
  v jsonb; i jsonb; r int; e boolean;
begin
  begin
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
      (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t14-b@test.invalid', '{"role":"broker","full_name":"test agent"}', now(), now()),
      (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t14-d@test.invalid', '{"role":"broker","full_name":"test agent 2"}', now(), now()),
      (o, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nexil-t14-o@test.invalid', '{"role":"owner","full_name":"test buyer"}', now(), now());
    insert into public.listings (owner_id, status, mode, city, street, price) values (b, 'approved', 'buy', 'חולון', 'בדיקה 1', 1000000) returning id into v_home;
    insert into public.car_listings (owner_id, status, make, model, year, price, city) values (b, 'approved', 'test', 'test', 2020, 50000, 'חולון') returning id into v_car;
    insert into public.listings (owner_id, status, mode, city, street, price) values (d, 'approved', 'buy', 'חולון', 'בדיקה 2', 1000000) returning id into v_other;
    insert into public.listings (owner_id, status, mode, city, street, price) values (b, 'pending', 'buy', 'חולון', 'בדיקה 3', 1000000) returning id into v_wait;
    -- different sizes, so every wrong window gives a different sum
    insert into public.listing_stats (kind, item_id, day, hour, ev, n) values
      ('home', v_home, v_today - 6, 1, 'view', 10), ('home', v_home, v_today - 7, 1, 'view', 100),
      ('home', v_home, v_today - 29, 1, 'view', 1000), ('home', v_home, v_today - 30, 1, 'view', 10000),
      ('car', v_car, v_today - 7, 1, 'phone', 5), ('car', v_car, v_today - 6, 1, 'fav', 3),
      ('home', v_other, v_today - 1, 1, 'view', 70);
    insert into public.conversations (kind, item_id, title, buyer_id, seller_id) values ('home', v_home, 'test', o, b) returning id into c_mine;
    insert into public.conversations (kind, item_id, title, buyer_id, seller_id) values ('home', v_other, 'test', b, d) returning id into c_buyer;
    insert into public.offers (kind, item_id, title, buyer_id, seller_id, amount, readiness) values ('home', v_home, 'test', o, b, 900000, 'cash') returning id into f_mine;
    insert into public.offers (kind, item_id, title, buyer_id, seller_id, amount, readiness) values ('home', v_other, 'test', b, d, 900000, 'cash') returning id into f_buyer;

    -- visitors (anon): events are counted, nothing can be read
    perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
    perform public.log_listing_event('home', v_home, 'view');
    perform public.log_listing_event('home', v_home, 'phone');
    perform public.log_listing_event('home', v_home, 'msg');
    perform public.log_listing_event('home', v_home, 'share');
    perform public.log_listing_event('home', v_home, 'fav');
    perform public.log_listing_event('home', v_home, 'fav');
    perform public.log_listing_event('home', v_home, 'evil');
    perform public.log_listing_event('boat', v_home, 'view');
    perform public.log_listing_event('home', v_wait, 'view');
    begin perform public.my_business_stats(); f := f || E'\n1 anon ran my_business_stats';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin perform 1 from public.lead_stages; f := f || E'\n2 anon read lead_stages';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin insert into public.lead_stages (owner_id, conversation_id, stage) values (b, c_mine, 'done'); f := f || E'\n3 anon wrote lead_stages';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- the business: own events are not counted, own numbers only, exact windows
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    perform public.log_listing_event('home', v_home, 'view');
    perform public.log_listing_event('home', v_home, 'fav');
    v := public.my_business_stats()::jsonb;
    execute 'reset role';
    select x into i from jsonb_array_elements(v->'items') x where x->>'kind' = 'home' and (x->>'id')::bigint = v_home;
    e := (i->'w'->>'view')::int = 11;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n4 week views: ' || coalesce(i::text, 'null'); end if;
    e := (i->'m'->>'view')::int = 1111;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n5 month views: ' || coalesce(i::text, 'null'); end if;
    e := (i->'w'->>'lead')::int = 2 and (i->'m'->>'lead')::int = 2;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n6 leads = phone + chat: ' || coalesce(i::text, 'null'); end if;
    e := (i->'w'->>'fav')::int = 2 and (i->'m'->>'fav')::int = 2;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n7 favourites: ' || coalesce(i::text, 'null'); end if;
    select x into i from jsonb_array_elements(v->'items') x where x->>'kind' = 'car' and (x->>'id')::bigint = v_car;
    e := i->'w' = '{"view":0,"lead":0,"fav":3}'::jsonb and i->'m' = '{"view":0,"lead":5,"fav":3}'::jsonb;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n8 car numbers: ' || coalesce(i::text, 'null'); end if;
    e := jsonb_array_length(v->'items') = 3 and not exists (select 1 from jsonb_array_elements(v->'items') x where x->>'kind' = 'home' and (x->>'id')::bigint = v_other);
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n9 only my own ads: ' || coalesce((v->'items')::text, 'null'); end if;
    e := jsonb_array_length(v->'days') = 30 and (v->>'today')::date = v_today
         and (v->'days'->0->>'day')::date = v_today - 29 and (v->'days'->29->>'day')::date = v_today;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n10 30 days, oldest first'; end if;
    e := (select sum((x->>'view')::int) = 1111 and sum((x->>'lead')::int) = 7 and count(*) filter (where x->>'view' = '0') = 26 from jsonb_array_elements(v->'days') x)
         and (v->'days'->0->>'view')::int = 1000 and (v->'days'->29->>'view')::int = 1 and (v->'days'->29->>'lead')::int = 2;
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n11 numbers per day: ' || coalesce((v->'days')::text, 'null'); end if;
    if (select count(*) from public.listing_stats s where s.kind = 'home' and s.item_id = v_home and s.day = v_today and s.ev not in ('view', 'phone', 'msg', 'share', 'fav')) = 0
       and (select s.n from public.listing_stats s where s.kind = 'home' and s.item_id = v_home and s.day = v_today and s.ev = 'share') = 1
       and not exists (select 1 from public.listing_stats s where s.item_id = v_wait and s.kind = 'home') then ok := ok + 1;
    else f := f || E'\n12 unknown event or an ad that is not live was counted'; end if;

    -- another business, and a user without ads
    perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    v := public.my_business_stats()::jsonb;
    execute 'reset role';
    e := jsonb_array_length(v->'items') = 1 and (v->'items'->0->>'id')::bigint = v_other and (v->'items'->0->'w'->>'view')::int = 70
         and (select sum((x->>'view')::int) = 70 and sum((x->>'lead')::int) = 0 from jsonb_array_elements(v->'days') x);
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n13 another business: ' || coalesce(v::text, 'null'); end if;
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    v := public.my_business_stats()::jsonb;
    execute 'reset role';
    e := v->'items' = '[]'::jsonb and jsonb_array_length(v->'days') = 30 and (select sum((x->>'view')::int) = 0 from jsonb_array_elements(v->'days') x);
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n14 user without ads: ' || coalesce(v::text, 'null'); end if;

    -- lead stages: the seller, own leads
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin insert into public.lead_stages (conversation_id, stage) values (c_mine, 'work'); ok := ok + 1;
    exception when others then f := f || E'\n15 own chat refused: ' || left(sqlerrm, 80); end;
    begin insert into public.lead_stages (offer_id, stage) values (f_mine, 'visit'); ok := ok + 1;
    exception when others then f := f || E'\n16 own offer refused: ' || left(sqlerrm, 80); end;
    begin   -- the exact upsert the site sends
      insert into public.lead_stages (owner_id, conversation_id, stage) values (b, c_mine, 'done')
        on conflict (owner_id, conversation_id) do update set owner_id = excluded.owner_id, conversation_id = excluded.conversation_id, stage = excluded.stage;
      insert into public.lead_stages (owner_id, offer_id, stage) values (b, f_mine, 'deal')
        on conflict (owner_id, offer_id) do update set owner_id = excluded.owner_id, offer_id = excluded.offer_id, stage = excluded.stage;
    exception when others then f := f || E'\n17 upsert: ' || left(sqlerrm, 80); end;
    if (select count(*) = 2 and bool_or(s.conversation_id = c_mine and s.stage = 'done') and bool_or(s.offer_id = f_mine and s.stage = 'deal') from public.lead_stages s) then ok := ok + 1;
    else f := f || E'\n17 upsert result'; end if;
    begin insert into public.lead_stages (conversation_id, stage) values (c_buyer, 'done'); f := f || E'\n18 buyer set a stage on a chat';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin insert into public.lead_stages (offer_id, stage) values (f_buyer, 'done'); f := f || E'\n19 buyer set a stage on an offer';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin insert into public.lead_stages (stage) values ('done'); f := f || E'\n20 stage without a lead accepted';
    exception when check_violation then ok := ok + 1; end;
    delete from public.lead_stages where offer_id = f_mine; get diagnostics r = row_count;
    if r = 1 then ok := ok + 1; else f := f || E'\n21 own stage not deleted'; end if;
    begin insert into public.lead_stages (conversation_id, offer_id, stage) values (c_mine, f_mine, 'done'); f := f || E'\n22 stage with two leads accepted';
    exception when check_violation then ok := ok + 1; when unique_violation then f := f || E'\n22 checked too late'; end;
    begin insert into public.lead_stages (offer_id, stage) values (f_mine, 'closed'); f := f || E'\n23 unknown stage accepted';
    exception when check_violation then ok := ok + 1; end;
    begin insert into public.lead_stages (owner_id, offer_id, stage) values (d, f_mine, 'done'); f := f || E'\n24 stage written for another owner';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin update public.lead_stages set conversation_id = c_buyer where conversation_id = c_mine; f := f || E'\n25 stage moved to a chat of another seller';
    exception when insufficient_privilege then ok := ok + 1; end;
    begin update public.lead_stages set owner_id = d where conversation_id = c_mine; f := f || E'\n26 stage given to another owner';
    exception when insufficient_privilege then ok := ok + 1; end;
    insert into public.lead_stages (offer_id, stage) values (f_mine, 'visit');
    execute 'reset role';

    -- another business, and the buyer of the same chat
    perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    if (select count(*) from public.lead_stages) = 0 then ok := ok + 1; else f := f || E'\n27 another business reads my stages'; end if;
    update public.lead_stages set stage = 'new' where conversation_id = c_mine or offer_id = f_mine; get diagnostics r = row_count;
    if r = 0 then ok := ok + 1; else f := f || E'\n28 another business changed my stages'; end if;
    delete from public.lead_stages where conversation_id = c_mine or offer_id = f_mine; get diagnostics r = row_count;
    if r = 0 then ok := ok + 1; else f := f || E'\n29 another business deleted my stages'; end if;
    begin insert into public.lead_stages (conversation_id, stage) values (c_mine, 'new'); f := f || E'\n30 another business set a stage on my chat';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';
    perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
    begin
      if exists (select 1 from public.lead_stages) then f := f || E'\n31 the buyer reads the stage'; end if;
      insert into public.lead_stages (conversation_id, stage) values (c_mine, 'new'); f := f || E'\n31 the buyer set a stage';
    exception when insufficient_privilege then ok := ok + 1; end;
    execute 'reset role';

    -- a deleted chat or offer takes its stage with it
    delete from public.conversations where id = c_mine;
    if not exists (select 1 from public.lead_stages s where s.conversation_id = c_mine) and exists (select 1 from public.lead_stages s where s.offer_id = f_mine) then ok := ok + 1;
    else f := f || E'\n32 stage of a deleted chat'; end if;
    delete from public.offers where id = f_mine;
    if not exists (select 1 from public.lead_stages s where s.owner_id = b) then ok := ok + 1; else f := f || E'\n33 stage of a deleted offer'; end if;

    -- permissions
    e := not has_function_privilege('anon', 'public.my_business_stats()', 'execute')
     and has_function_privilege('authenticated', 'public.my_business_stats()', 'execute')
     and has_function_privilege('anon', 'public.log_listing_event(text, bigint, text)', 'execute')
     and has_function_privilege('authenticated', 'public.log_listing_event(text, bigint, text)', 'execute')
     and not has_table_privilege('anon', 'public.lead_stages', 'select, insert, update, delete')
     and not has_table_privilege('authenticated', 'public.lead_stages', 'truncate')
     and (select c.relrowsecurity from pg_catalog.pg_class c where c.oid = 'public.lead_stages'::regclass);
    if coalesce(e, false) then ok := ok + 1; else f := f || E'\n34 permissions'; end if;

    raise exception 'nexil-032-rollback';
  exception when others then
    if sqlerrm <> 'nexil-032-rollback' then
      raise exception '032 self-check stopped: % (passed %, failed:%)', sqlerrm, ok, f;
    end if;
  end;
  if f <> '' or ok <> 34 then raise exception '032 self-check failed (% of 34 passed):%', ok, f; end if;
  execute format('comment on function public.my_business_stats() is %L',
    '032 self-check ' || to_char(now() at time zone 'Asia/Jerusalem', 'DD.MM.YYYY') || ': ' || ok || '/34 passed');
end $t$;

commit;
