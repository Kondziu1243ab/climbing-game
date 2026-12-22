-- What a player earned beyond finishing levels: a stage finished on hard, secrets found (applied
-- via the Supabase connector as "achievements"). Skins follow from it. Additive: changes nothing.
create table public.achievements (
  nick_key text not null,
  nick text not null,
  key text not null,
  earned_at timestamptz not null default now(),
  primary key (nick_key, key),
  constraint achievements_nick_len check (char_length(nick) between 2 and 16),
  constraint achievements_key_fmt check (key ~ '^(hard:level[0-9]+-[a-z0-9-]{1,40}|secret:level[0-9]+-[a-z0-9-]{1,40}:[a-z0-9-]{1,40})$')
);
alter table public.achievements enable row level security;

create or replace function public.add_achievements(p_nick text, p_keys text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
begin
  if char_length(v_nick) < 2 or char_length(v_nick) > 16 then raise exception 'bad nick'; end if;
  if p_keys is null or cardinality(p_keys) > 32 then raise exception 'bad keys'; end if;
  if (select count(*) from public.achievements a where a.nick_key = lower(v_nick)) + cardinality(p_keys) > 96 then
    raise exception 'too many keys';
  end if;
  insert into public.achievements (nick_key, nick, key)
  select lower(v_nick), v_nick, k from unnest(p_keys) as k
  on conflict (nick_key, key) do nothing;
end;
$$;

create or replace function public.get_achievements(p_nick text)
returns table (key text)
language sql
stable
security definer
set search_path = public
as $$
  select a.key from public.achievements a
  where a.nick_key = lower(btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g')))
  order by a.key;
$$;

revoke all on function public.add_achievements(text, text[]) from public;
revoke all on function public.get_achievements(text) from public;
grant execute on function public.add_achievements(text, text[]) to anon, authenticated;
grant execute on function public.get_achievements(text) to anon, authenticated;

-- Stages already finished on hard, as the current rankings show.
insert into public.achievements (nick_key, nick, key)
select s.nick_key, s.nick, 'hard:' || regexp_replace(s.level, '-v[0-9]+$', '')
from public.scores s
where s.difficulty = 'hard' and s.level in ('level1-laboratorium-v2', 'level2-row-oceaniczny-v3', 'level3-rafa')
on conflict (nick_key, key) do nothing;
