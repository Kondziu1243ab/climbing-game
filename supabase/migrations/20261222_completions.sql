-- Who finished which level, per player name (no password, like the ranking). Skins follow from it.
create table public.completions (
  nick_key text not null,
  nick text not null,
  level text not null,
  completed_at timestamptz not null default now(),
  primary key (nick_key, level),
  constraint completions_nick_len check (char_length(nick) between 2 and 16),
  constraint completions_level_fmt check (level ~ '^level[0-9]+-[a-z0-9-]{1,40}$')
);
alter table public.completions enable row level security;

create or replace function public.complete_level(p_nick text, p_level text)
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
  insert into public.completions (nick_key, nick, level)
  values (lower(v_nick), v_nick, p_level)
  on conflict (nick_key, level) do nothing;
end;
$$;

create or replace function public.get_completions(p_nick text)
returns table (level text)
language sql
stable
security definer
set search_path = public
as $$
  select c.level from public.completions c
  where c.nick_key = lower(btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g')))
  order by c.level;
$$;

revoke all on function public.complete_level(text, text) from public;
revoke all on function public.get_completions(text) from public;
grant execute on function public.complete_level(text, text) to anon, authenticated;
grant execute on function public.get_completions(text) to anon, authenticated;
