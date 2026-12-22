-- The fastest recorded run per level and difficulty, played back as the leader's ghost (applied via
-- the Supabase connector as "ghosts"). Additive: changes nothing.
create table public.ghosts (
  level text not null,
  difficulty text not null,
  nick text not null,
  time_ms integer not null,
  skin text not null,
  data text not null,
  updated_at timestamptz not null default now(),
  primary key (level, difficulty),
  constraint ghosts_skin_fmt check (skin ~ '^[a-z0-9-]{1,24}$'),
  constraint ghosts_data_fmt check (char_length(data) between 8 and 48000 and data ~ '^[A-Za-z0-9+/]+={0,2}$')
);
alter table public.ghosts enable row level security;

-- Taken only when the time is this player's own ranking time (so the score rules apply to it) and
-- it beats the kept run.
create or replace function public.submit_ghost(p_nick text, p_level text, p_difficulty text, p_time_ms integer, p_skin text, p_data text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
begin
  if not exists (
    select 1 from public.scores s
    where s.nick_key = lower(v_nick) and s.level = p_level and s.difficulty = p_difficulty and s.time_ms = p_time_ms
  ) then
    return;
  end if;
  insert into public.ghosts as g (level, difficulty, nick, time_ms, skin, data)
  values (p_level, p_difficulty, v_nick, p_time_ms, p_skin, p_data)
  on conflict (level, difficulty) do update
  set nick = excluded.nick, time_ms = excluded.time_ms, skin = excluded.skin, data = excluded.data, updated_at = now()
  where excluded.time_ms < g.time_ms;
end;
$$;

create or replace function public.get_ghost(p_level text, p_difficulty text)
returns table (nick text, time_ms integer, skin text, data text)
language sql
stable
security definer
set search_path = public
as $$
  select g.nick, g.time_ms, g.skin, g.data from public.ghosts g
  where g.level = p_level and g.difficulty = p_difficulty;
$$;

revoke all on function public.submit_ghost(text, text, text, integer, text, text) from public;
revoke all on function public.get_ghost(text, text) from public;
grant execute on function public.submit_ghost(text, text, text, integer, text, text) to anon, authenticated;
grant execute on function public.get_ghost(text, text) to anon, authenticated;
