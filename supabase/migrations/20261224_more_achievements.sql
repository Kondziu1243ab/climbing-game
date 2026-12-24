-- Two more kinds of achievement (applied via the Supabase connector as "more_achievements"): every
-- shrimp of a stage eaten, a stage finished without losing a life. Only widens the allowed keys.
alter table public.achievements drop constraint achievements_key_fmt;
alter table public.achievements add constraint achievements_key_fmt
  check (key ~ '^((hard|shrimps|flawless):level[0-9]+-[a-z0-9-]{1,40}|secret:level[0-9]+-[a-z0-9-]{1,40}:[a-z0-9-]{1,40})$');
