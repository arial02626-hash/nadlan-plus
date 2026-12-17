-- =====================================================================
-- NexIL - 028: developers can save projects again (found in the package 8 review, 17.12.2026)
-- guard_listing() is the BEFORE INSERT/UPDATE trigger of listings, car_listings AND projects (004).
-- 020 added bumped_at / auto_bump_until only to listings and car_listings, but the function set them
-- on every save by a signed-in non-admin, so on projects it failed ('record "new" has no field
-- "bumped_at"'): since 11.12.2026 a developer could not add, edit or take down a project.
-- Same function as 020; the bump lines now run only on the tables that have those columns.
-- No data is changed.
-- =====================================================================
create or replace function public.guard_listing()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if coalesce(current_setting('app.bump', true), '') = 'on' then return new; end if;
  new.updated_at := now();
  if auth.uid() is null or public.is_admin() then
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then new.approved_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending'; new.approved_at := null; new.reject_reason := null;
    if tg_table_name in ('listings', 'car_listings') then
      new.bumped_at := null; new.auto_bump_until := null;
    end if;
  else
    if tg_table_name in ('listings', 'car_listings') then
      new.bumped_at := old.bumped_at; new.auto_bump_until := old.auto_bump_until;
    end if;
    if new.status <> 'removed' then
      new.status := 'pending'; new.approved_at := null; new.reject_reason := null; new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end $function$;
