-- Per-user UI theme preference ("dark" | "light"); unconstrained text by
-- convention (same as language columns). Null = app default (dark).
alter table public.profiles add column if not exists preferred_theme text;
