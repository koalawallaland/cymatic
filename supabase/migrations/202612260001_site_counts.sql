-- Hidden daily totals for the desk and Mall World (KT, 26 Dec 2026). The same rules as kt_live_counts: totals only,
-- no visitor rows, IDs, IPs, devices or words. Anyone's browser may add one; reading needs KT's code (kt_live_key).
create table public.site_counts (
  day date not null,
  event text not null check (event in ('desk','mall','start','daycare','stop1','stop2','stop3','stop4','stop5','stop6','stop7','stop8','end')),
  n integer not null default 0 check (n between 0 and 5000),
  primary key (day, event)
);
alter table public.site_counts enable row level security;
revoke all on public.site_counts from public, anon, authenticated;
grant all on public.site_counts to service_role;

-- Unknown events are ignored, and a day's total stops at 5000 so nobody can fill the table.
create function public.site_hit(p_event text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_event is null or p_event not in ('desk','mall','start','daycare','stop1','stop2','stop3','stop4','stop5','stop6','stop7','stop8','end') then return; end if;
  insert into public.site_counts as c (day, event, n)
  values ((now() at time zone 'America/Los_Angeles')::date, p_event, 1)
  on conflict (day, event) do update set n = c.n + 1 where c.n < 5000;
end $$;

-- A wrong code answers null, after a short wait.
create function public.site_totals(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_code is null or char_length(p_code) > 100 or not exists (
    select 1 from public.kt_live_key where code_hash = sha256(convert_to(p_code, 'UTF8'))) then
    perform pg_sleep(.5); return null;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'event', event, 'n', n) order by day desc, event), '[]'::jsonb)
          from public.site_counts where day > (now() at time zone 'America/Los_Angeles')::date - 90);
end $$;
revoke all on function public.site_hit(text), public.site_totals(text) from public, anon, authenticated;
grant execute on function public.site_hit(text), public.site_totals(text) to anon, authenticated;
