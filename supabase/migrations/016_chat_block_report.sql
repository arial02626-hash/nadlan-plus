-- 016: חסימה ודיווח בצ׳אט (אריאל, 10.12.2026)
-- חסימה: מי שנחסם לא יכול לשלוח הודעות למי שחסם אותו, ולא לפתוח איתו שיחה חדשה. השיחה הקיימת נשארת לקריאה.
-- דיווח: המדווח שולח למנהל את סיבת הדיווח + עותק של עד 30 ההודעות האחרונות בשיחה (רק בדיווח, ובהסכמת המדווח).
--        המנהל לא קורא שיחות בשום דרך אחרת.

create table public.chat_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.chat_blocks enable row level security;
create policy "blocks: own read" on public.chat_blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks: own add" on public.chat_blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "blocks: own remove" on public.chat_blocks for delete to authenticated using (blocker_id = auth.uid());

-- האם הצד השני בשיחה חסם אותי / אני חסמתי אותו
create or replace function public.chat_block_state(cid bigint) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from conversations c join chat_blocks b on b.blocker_id = auth.uid() and b.blocked_id = case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end where c.id = cid) then 'me'
    when exists (select 1 from conversations c join chat_blocks b on b.blocked_id = auth.uid() and b.blocker_id = case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end where c.id = cid) then 'them'
    else null end
  from conversations c where c.id = cid and auth.uid() in (c.buyer_id, c.seller_id);
$$;
grant execute on function public.chat_block_state(bigint) to authenticated;

-- חסימה / ביטול לפי שיחה (בלי לחשוף למשתמש את מזהה הצד השני)
create or replace function public.chat_set_block(cid bigint, on_off boolean) returns void
language plpgsql security definer set search_path = public as $$
declare other uuid;
begin
  select case when buyer_id = auth.uid() then seller_id else buyer_id end into other from conversations where id = cid and auth.uid() in (buyer_id, seller_id);
  if other is null then raise exception 'no access'; end if;
  if on_off then insert into chat_blocks (blocker_id, blocked_id) values (auth.uid(), other) on conflict do nothing;
  else delete from chat_blocks where blocker_id = auth.uid() and blocked_id = other; end if;
end $$;
revoke all on function public.chat_set_block(bigint, boolean) from public;
grant execute on function public.chat_set_block(bigint, boolean) to authenticated;

-- שליחת הודעה: רק אם אף צד לא חסם
drop policy "msg: participant sends" on public.messages;
create policy "msg: participant sends" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.in_conversation(conversation_id) and public.chat_block_state(conversation_id) is null);

-- פתיחת שיחה חדשה: לא מול מי שחסם אותי
create or replace function public.start_conversation(p_kind text, p_item bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare seller uuid; ttl text; cid bigint;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_kind = 'home' then select owner_id, street || ', ' || city into seller, ttl from listings where id = p_item and status = 'approved';
  elsif p_kind = 'car' then select owner_id, make || ' ' || model || ' ' || year into seller, ttl from car_listings where id = p_item and status = 'approved';
  elsif p_kind = 'project' then select owner_id, name into seller, ttl from projects where id = p_item and status = 'approved';
  else raise exception 'bad kind'; end if;
  if seller is null then raise exception 'listing not found'; end if;
  if seller = auth.uid() then raise exception 'own listing'; end if;
  if exists (select 1 from chat_blocks where blocker_id = seller and blocked_id = auth.uid()) then raise exception 'blocked'; end if;
  select id into cid from conversations where kind = p_kind and item_id = p_item and buyer_id = auth.uid();
  if cid is null then
    insert into conversations (kind, item_id, title, buyer_id, seller_id) values (p_kind, p_item, left(ttl, 120), auth.uid(), seller) returning id into cid;
  end if;
  return cid;
end $$;

create table public.chat_reports (
  id bigint generated always as identity primary key,
  conversation_id bigint references public.conversations(id) on delete set null,
  reporter_id uuid references public.profiles(id) on delete set null,
  reported_id uuid references public.profiles(id) on delete set null,
  reason text not null check (reason in ('spam', 'scam', 'harass', 'fake', 'other')),
  note text check (char_length(note) <= 500),
  snapshot jsonb not null default '[]',
  status text not null default 'open' check (status in ('open', 'handled')),
  created_at timestamptz not null default now()
);
alter table public.chat_reports enable row level security;
create policy "reports: admin read" on public.chat_reports for select to authenticated using (public.is_admin());
create policy "reports: admin update" on public.chat_reports for update to authenticated using (public.is_admin());

create or replace function public.report_conversation(cid bigint, p_reason text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare other uuid; snap jsonb;
begin
  select case when buyer_id = auth.uid() then seller_id else buyer_id end into other from conversations where id = cid and auth.uid() in (buyer_id, seller_id);
  if other is null then raise exception 'no access'; end if;
  if (select count(*) from chat_reports where reporter_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then raise exception 'too many'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('from', case when m.sender_id = auth.uid() then 'reporter' else 'reported' end, 'body', m.body, 'at', m.created_at) order by m.created_at), '[]')
    into snap from (select * from messages where conversation_id = cid order by created_at desc limit 30) m;
  insert into chat_reports (conversation_id, reporter_id, reported_id, reason, note, snapshot) values (cid, auth.uid(), other, p_reason, left(p_note, 500), snap);
end $$;
revoke all on function public.report_conversation(bigint, text, text) from public;
grant execute on function public.report_conversation(bigint, text, text) to authenticated;
