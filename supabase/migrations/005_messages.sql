-- =====================================================================
-- נדלן+ — שינוי 5: הודעות בין קונה למפרסם, בתוך האתר
-- להריץ אחרי 001–004.
--   * שיחה = קונה + מפרסם + מודעה (נכס / רכב / פרויקט). רק שני הצדדים רואים אותה.
--   * המפרסם לא חושף טלפון או מייל: הקונה רואה רק את השם שבפרופיל.
--   * פותחים שיחה רק דרך הפונקציה start_conversation — היא מוצאת את המפרסם בשרת,
--     כך שאי אפשר לשלוח הודעה לכל משתמש שרוצים, רק למפרסם של מודעה מאושרת.
--   * גם מנהל האתר לא קורא הודעות (פרטיות). דיווח על הודעה פוגענית — דרך "צור קשר".
-- =====================================================================

create table public.conversations (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('home', 'car', 'project')),
  item_id     bigint not null,
  title       text not null check (char_length(title) <= 120),
  buyer_id    uuid not null references public.profiles (id) on delete cascade,
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  last_at     timestamptz not null default now(),
  unique (kind, item_id, buyer_id),
  check (buyer_id <> seller_id)
);
create index conversations_buyer_idx on public.conversations (buyer_id, last_at desc);
create index conversations_seller_idx on public.conversations (seller_id, last_at desc);

create table public.messages (
  id              bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 1000),
  created_at      timestamptz not null default now(),
  read_at         timestamptz
);
create index messages_conv_idx on public.messages (conversation_id, created_at);

create or replace function public.in_conversation(cid bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations where id = cid and auth.uid() in (buyer_id, seller_id));
$$;

alter table public.conversations enable row level security;
create policy "conv: participants read" on public.conversations for select using (auth.uid() in (buyer_id, seller_id));
-- אין policy להוספה: שיחה נפתחת רק דרך start_conversation

alter table public.messages enable row level security;
create policy "msg: participants read" on public.messages for select using (public.in_conversation(conversation_id));
create policy "msg: participant sends" on public.messages for insert to authenticated with check (sender_id = auth.uid() and public.in_conversation(conversation_id));
-- סימון "נקרא": רק הצד שקיבל, ורק את read_at (הטריגר מחזיר את שאר השדות למה שהיו)
create policy "msg: recipient marks read" on public.messages for update using (public.in_conversation(conversation_id) and sender_id <> auth.uid());
create or replace function public.guard_message() returns trigger language plpgsql as $$
begin
  new.body := old.body; new.sender_id := old.sender_id; new.conversation_id := old.conversation_id; new.created_at := old.created_at;
  return new;
end $$;
create trigger messages_guard before update on public.messages for each row execute function public.guard_message();
create or replace function public.touch_conversation() returns trigger language plpgsql security definer set search_path = public as $$
begin update public.conversations set last_at = now() where id = new.conversation_id; return new; end $$;
create trigger messages_touch after insert on public.messages for each row execute function public.touch_conversation();

-- פתיחת שיחה (או החזרת הקיימת) על מודעה מאושרת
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
  select id into cid from conversations where kind = p_kind and item_id = p_item and buyer_id = auth.uid();
  if cid is null then
    insert into conversations (kind, item_id, title, buyer_id, seller_id) values (p_kind, p_item, left(ttl, 120), auth.uid(), seller) returning id into cid;
  end if;
  return cid;
end $$;
revoke all on function public.start_conversation(text, bigint) from public;
grant execute on function public.start_conversation(text, bigint) to authenticated;

-- שם הצד השני בשיחה (רק שם — בלי טלפון ומייל)
create or replace function public.conversation_names(cids bigint[]) returns table (id bigint, other_name text)
language sql stable security definer set search_path = public as $$
  select c.id, coalesce(nullif(p.company, ''), p.full_name, 'משתמש')
  from conversations c join profiles p on p.id = case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end
  where c.id = any (cids) and auth.uid() in (c.buyer_id, c.seller_id);
$$;
grant execute on function public.conversation_names(bigint[]) to authenticated;
