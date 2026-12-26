-- The Tritone Torus's shared tally (Bentov lab, KT 25 Dec 2026). Totals only: no visitor rows, IDs, IPs or devices.
-- One run is twelve letters, u or d, one for each starting note from C up to B.
create table public.tritone_votes (
  day date not null,
  start smallint not null check (start between 0 and 11),
  up integer not null default 0 check (up >= 0),
  down integer not null default 0 check (down >= 0),
  primary key (day, start),
  check (up + down <= 2000)
);
alter table public.tritone_votes enable row level security;
revoke all on public.tritone_votes from public, anon, authenticated;
grant all on public.tritone_votes to service_role;

create function public.tritone_totals() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'runs', coalesce((select sum(v.up + v.down) from public.tritone_votes v where v.start = 0), 0),
    'up', (select jsonb_agg(coalesce(t.n, 0) order by s.i)
           from generate_series(0, 11) as s(i)
           left join (select v.start, sum(v.up) as n from public.tritone_votes v group by v.start) t on t.start = s.i));
$$;

-- Adds one run and answers with the totals. A day stops at 2,000 runs, and anything that isn't twelve u's and d's is ignored.
create function public.tritone_add(p_votes text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'America/Los_Angeles')::date; n integer := 0;
begin
  if p_votes is not null and p_votes ~ '^[ud]{12}$' then
    insert into public.tritone_votes as v (day, start, up, down)
    select today, i, (substr(p_votes, i + 1, 1) = 'u')::int, (substr(p_votes, i + 1, 1) = 'd')::int from generate_series(0, 11) as g(i) order by i
    on conflict (day, start) do update set up = v.up + excluded.up, down = v.down + excluded.down where v.up + v.down < 2000;
    get diagnostics n = row_count;
  end if;
  return public.tritone_totals() || jsonb_build_object('added', n = 12);
end $$;
revoke all on function public.tritone_totals(), public.tritone_add(text) from public, anon, authenticated;
grant execute on function public.tritone_totals(), public.tritone_add(text) to anon, authenticated;
