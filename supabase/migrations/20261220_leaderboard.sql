-- Ranking (Supabase project "ucieczka-z-glebin"). Applied through the Supabase connector as migration "leaderboard".
-- The game calls only the two functions below with the publishable key; the table is closed by RLS.

create table public.scores (
  id bigint generated always as identity primary key,
  nick text not null,
  nick_key text not null,
  level text not null,
  time_ms integer not null,
  created_at timestamptz not null default now(),
  constraint scores_nick_len check (char_length(nick) between 2 and 16),
  constraint scores_level_fmt check (level ~ '^level[0-9]+-[a-z0-9-]{1,40}$'),
  constraint scores_time_range check (time_ms between 5000 and 3600000),
  constraint scores_unique unique (nick_key, level)
);
create index scores_level_time_idx on public.scores (level, time_ms, created_at);

alter table public.scores enable row level security;

create or replace function public.submit_score(p_nick text, p_level text, p_time_ms integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
begin
  if char_length(v_nick) < 2 or char_length(v_nick) > 16 then raise exception 'bad nick'; end if;
  if p_level is null or p_level !~ '^level[0-9]+-[a-z0-9-]{1,40}$' then raise exception 'bad level'; end if;
  if p_time_ms is null or p_time_ms < 5000 or p_time_ms > 3600000 then raise exception 'bad time'; end if;
  insert into public.scores (nick, nick_key, level, time_ms)
  values (v_nick, lower(v_nick), p_level, p_time_ms)
  on conflict (nick_key, level) do update
    set time_ms = excluded.time_ms, nick = excluded.nick, created_at = now()
    where excluded.time_ms < public.scores.time_ms;
end;
$$;

-- Top N for a level, plus the asking player's own row when it is outside the top N.
create or replace function public.get_leaderboard(p_level text, p_limit integer default 10, p_nick text default null)
returns table (rank bigint, nick text, time_ms integer, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with ranked as (
    select row_number() over (order by s.time_ms, s.created_at, s.id) as rnk, s.nick, s.time_ms, s.nick_key
    from public.scores s
    where s.level = p_level
  ), me as (select lower(btrim(coalesce(p_nick, ''))) as k)
  select r.rnk, r.nick, r.time_ms, (r.nick_key = me.k) as is_me
  from ranked r, me
  where r.rnk <= least(greatest(coalesce(p_limit, 10), 1), 50) or r.nick_key = me.k
  order by r.rnk;
$$;

revoke all on function public.submit_score(text, text, integer) from public;
revoke all on function public.get_leaderboard(text, integer, text) from public;
grant execute on function public.submit_score(text, text, integer) to anon, authenticated;
grant execute on function public.get_leaderboard(text, integer, text) to anon, authenticated;
