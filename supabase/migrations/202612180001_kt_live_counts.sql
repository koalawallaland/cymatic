-- KT Live visit counter (KT, 17 Dec 2026). Daily totals only: no visitor rows, IDs, IPs, devices or words.
-- Anyone's browser may add one to a total. Reading needs KT's code, whose hash is set by hand, never in this repo.
create table public.kt_live_counts (
  day date not null,
  event text not null check (event in ('open','talk','busy','offline','watch')),
  n integer not null default 0 check (n between 0 and 5000),
  primary key (day, event)
);
create table public.kt_live_key (
  one boolean primary key default true check (one),
  code_hash bytea not null
);
alter table public.kt_live_counts enable row level security;
alter table public.kt_live_key enable row level security;
revoke all on public.kt_live_counts, public.kt_live_key from public, anon, authenticated;
grant all on public.kt_live_counts, public.kt_live_key to service_role;

-- Unknown events are ignored, and a day's total stops at 5000 so nobody can fill the table.
create function public.kt_live_hit(p_event text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_event is null or p_event not in ('open','talk','busy','offline','watch') then return; end if;
  insert into public.kt_live_counts as c (day, event, n)
  values ((now() at time zone 'America/Los_Angeles')::date, p_event, 1)
  on conflict (day, event) do update set n = c.n + 1 where c.n < 5000;
end $$;

-- A wrong code answers null, after a short wait.
create function public.kt_live_totals(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_code is null or char_length(p_code) > 100 or not exists (
    select 1 from public.kt_live_key where code_hash = sha256(convert_to(p_code, 'UTF8'))) then
    perform pg_sleep(.5); return null;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'event', event, 'n', n) order by day desc, event), '[]'::jsonb)
          from public.kt_live_counts where day > (now() at time zone 'America/Los_Angeles')::date - 90);
end $$;
revoke all on function public.kt_live_hit(text), public.kt_live_totals(text) from public, anon, authenticated;
grant execute on function public.kt_live_hit(text), public.kt_live_totals(text) to anon, authenticated;
