-- 015: קטגוריה חדשה "עסקים למכירה" (אריאל, 10.12.2026). סוג הנכס (kind) נשמר עכשיו גם במגורים (דירת גן, קוטג׳, מגרש…).
alter table public.listings drop constraint if exists listings_mode_check;
alter table public.listings add constraint listings_mode_check check (mode in ('buy', 'rent', 'commercial', 'business'));
