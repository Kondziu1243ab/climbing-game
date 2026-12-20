-- Rankings are per level AND per difficulty (applied via the Supabase connector as "leaderboard_difficulty").
delete from public.scores;
alter table public.scores add column difficulty text not null default 'normal';
alter table public.scores add constraint scores_difficulty_fmt check (difficulty in ('easy', 'normal', 'hard'));
alter table public.scores drop constraint scores_unique;
alter table public.scores add constraint scores_unique unique (nick_key, level, difficulty);
drop index if exists public.scores_level_time_idx;
create index scores_level_time_idx on public.scores (level, difficulty, time_ms, created_at);

drop function if exists public.submit_score(text, text, integer);
drop function if exists public.get_leaderboard(text, integer, text);

create or replace function public.submit_score(p_nick text, p_level text, p_difficulty text, p_time_ms integer)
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
  if p_difficulty is null or p_difficulty not in ('easy', 'normal', 'hard') then raise exception 'bad difficulty'; end if;
  if p_time_ms is null or p_time_ms < 5000 or p_time_ms > 3600000 then raise exception 'bad time'; end if;
  insert into public.scores (nick, nick_key, level, difficulty, time_ms)
  values (v_nick, lower(v_nick), p_level, p_difficulty, p_time_ms)
  on conflict (nick_key, level, difficulty) do update
    set time_ms = excluded.time_ms, nick = excluded.nick, created_at = now()
    where excluded.time_ms < public.scores.time_ms;
end;
$$;

create or replace function public.get_leaderboard(p_level text, p_difficulty text, p_limit integer default 10, p_nick text default null)
returns table (rank bigint, nick text, time_ms integer, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with ranked as (
    select row_number() over (order by s.time_ms, s.created_at, s.id) as rnk, s.nick, s.time_ms, s.nick_key
    from public.scores s
    where s.level = p_level and s.difficulty = p_difficulty
  ), me as (select lower(btrim(coalesce(p_nick, ''))) as k)
  select r.rnk, r.nick, r.time_ms, (r.nick_key = me.k) as is_me
  from ranked r, me
  where r.rnk <= least(greatest(coalesce(p_limit, 10), 1), 50) or r.nick_key = me.k
  order by r.rnk;
$$;

revoke all on function public.submit_score(text, text, text, integer) from public;
revoke all on function public.get_leaderboard(text, text, integer, text) from public;
grant execute on function public.submit_score(text, text, text, integer) to anon, authenticated;
grant execute on function public.get_leaderboard(text, text, integer, text) to anon, authenticated;
