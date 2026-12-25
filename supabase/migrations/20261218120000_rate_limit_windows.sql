-- Rate-limit counters, shared by every copy of the API. On AWS Lambda many copies can run at
-- once and any of them can be discarded, so counts kept in memory would each start from zero.
--
-- Unlogged: much cheaper to write, and losing the counts in a database crash only resets a few
-- minutes of limits. Keys are hashed by the API, so no address or account is stored.

create unlogged table public.rate_limit_windows (
  key text primary key check (char_length(key) <= 128),
  hits integer not null check (hits > 0),
  reset_at timestamptz not null
);

alter table public.rate_limit_windows enable row level security;
revoke all on public.rate_limit_windows from public, anon, authenticated;
-- Only the API's secret key reaches it, and only through the functions below.
grant select, insert, update, delete on public.rate_limit_windows to service_role;

-- Counts one hit in a fixed window, in one statement, so two copies of the API counting at
-- the same moment can't lose a hit.
create function public.rate_limit_hit(p_key text, p_limit integer, p_window_ms integer)
returns table (allowed boolean, retry_after_seconds integer)
language sql
security invoker
set search_path = ''
as $$
  insert into public.rate_limit_windows as w (key, hits, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_ms / 1000.0))
  on conflict (key) do update set
    hits = case when w.reset_at <= now() then 1 else w.hits + 1 end,
    reset_at = case when w.reset_at <= now() then excluded.reset_at else w.reset_at end
  returning
    w.hits <= p_limit,
    case
      when w.hits <= p_limit then 0
      else greatest(1, ceil(extract(epoch from w.reset_at - now()))::integer)
    end;
$$;

-- Removes windows that have ended. Run once a minute by the scheduled tasks.
create function public.rate_limit_prune()
returns integer
language sql
security invoker
set search_path = ''
as $$
  with removed as (
    delete from public.rate_limit_windows where reset_at <= now() returning 1
  )
  select count(*)::integer from removed;
$$;

revoke execute on function public.rate_limit_hit(text, integer, integer),
  public.rate_limit_prune() from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer),
  public.rate_limit_prune() to service_role;
