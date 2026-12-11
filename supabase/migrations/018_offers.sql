-- 018: הצעות מחיר שקופות (אפיון 2.md, פיצ׳ר 6; אריאל 11.12.2026)
-- קונה מגיש הצעה (סכום, מוכנות תשלום, מועד כניסה, הערה) על מודעת נכס/רכב מאושרת; המוכר מקבל / מציע נגד / דוחה;
-- הקונה יכול לקבל הצעה נגדית או לבטל. רק שני הצדדים רואים. כל שינוי דרך פונקציות — אין כתיבה ישירה לטבלה.
create table public.offers (
  id            bigserial primary key,
  kind          text not null check (kind in ('home', 'car')),
  item_id       bigint not null,
  title         text not null,
  list_price    bigint,
  buyer_id      uuid not null references public.profiles (id) on delete cascade,
  seller_id     uuid not null references public.profiles (id) on delete cascade,
  amount        bigint not null check (amount > 0),
  readiness     text not null check (readiness in ('cash', 'mortgage_ok', 'mortgage_pending', 'sell_first', 'finance')),
  move_date     date,
  note          text check (char_length(note) <= 300),
  status        text not null default 'pending' check (status in ('pending', 'countered', 'accepted', 'declined', 'withdrawn')),
  counter_amount bigint check (counter_amount > 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index offers_buyer_idx on public.offers (buyer_id);
create index offers_seller_idx on public.offers (seller_id);
alter table public.offers enable row level security;
create policy offers_parties_read on public.offers for select to authenticated using (auth.uid() in (buyer_id, seller_id));

create or replace function public.make_offer(p_kind text, p_item bigint, p_amount bigint, p_readiness text, p_date date, p_note text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_seller uuid; v_title text; v_price bigint; v_id bigint;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_kind = 'home' then select owner_id, street || ', ' || city, price into v_seller, v_title, v_price from listings where id = p_item and status = 'approved';
  elsif p_kind = 'car' then select owner_id, make || ' ' || model || ' ' || year, price into v_seller, v_title, v_price from car_listings where id = p_item and status = 'approved';
  else raise exception 'bad kind'; end if;
  if v_seller is null then raise exception 'listing not found'; end if;
  if v_seller = auth.uid() then raise exception 'own listing'; end if;
  if (select count(*) from offers where buyer_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then raise exception 'too many'; end if;
  -- הצעה פתוחה קודמת של אותו קונה על אותה מודעה מתבטלת (רק האחרונה בתוקף)
  update offers set status = 'withdrawn', updated_at = now() where buyer_id = auth.uid() and kind = p_kind and item_id = p_item and status in ('pending', 'countered');
  insert into offers (kind, item_id, title, list_price, buyer_id, seller_id, amount, readiness, move_date, note)
  values (p_kind, p_item, v_title, v_price, auth.uid(), v_seller, p_amount, p_readiness, p_date, nullif(left(coalesce(p_note, ''), 300), '')) returning id into v_id;
  return v_id;
end $$;

create or replace function public.respond_offer(p_id bigint, p_action text, p_counter bigint default null)
returns void language plpgsql security definer set search_path = public as $$
declare o offers;
begin
  select * into o from offers where id = p_id; if o.id is null then raise exception 'not found'; end if;
  if p_action in ('accept', 'decline', 'counter') then
    if o.seller_id <> auth.uid() or o.status <> 'pending' then raise exception 'not allowed'; end if;
    if p_action = 'counter' and (p_counter is null or p_counter <= 0) then raise exception 'bad counter'; end if;
    update offers set status = case p_action when 'accept' then 'accepted' when 'decline' then 'declined' else 'countered' end,
      counter_amount = case when p_action = 'counter' then p_counter else counter_amount end, updated_at = now() where id = p_id;
  elsif p_action in ('accept_counter', 'withdraw') then
    if o.buyer_id <> auth.uid() or o.status not in ('pending', 'countered') or (p_action = 'accept_counter' and o.status <> 'countered') then raise exception 'not allowed'; end if;
    update offers set status = case p_action when 'withdraw' then 'withdrawn' else 'accepted' end,
      amount = case when p_action = 'accept_counter' then counter_amount else amount end, updated_at = now() where id = p_id;
  else raise exception 'bad action'; end if;
end $$;

-- שם הצד השני (כמו conversation_names) — בלי טלפון ומייל
create or replace function public.offer_names(ids bigint[])
returns table (id bigint, other_name text) language sql security definer set search_path = public stable as $$
  select o.id, coalesce(nullif(p.full_name, ''), 'משתמש/ת') from offers o
  join profiles p on p.id = case when o.buyer_id = auth.uid() then o.seller_id else o.buyer_id end
  where o.id = any(ids) and auth.uid() in (o.buyer_id, o.seller_id);
$$;

revoke all on function public.make_offer(text, bigint, bigint, text, date, text), public.respond_offer(bigint, text, bigint), public.offer_names(bigint[]) from public, anon;
grant execute on function public.make_offer(text, bigint, bigint, text, date, text), public.respond_offer(bigint, text, bigint), public.offer_names(bigint[]) to authenticated;
