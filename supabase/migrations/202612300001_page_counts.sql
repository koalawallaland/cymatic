-- Hidden daily totals for every page (KT, 30 Dec 2026). The same rules as site_counts: totals only, no visitor rows,
-- IDs, IPs, devices or words. Anyone's browser may add one; reading needs KT's code (kt_live_key).
create table public.page_counts (
  day date not null,
  page text not null check (page ~ '^[a-z0-9][a-z0-9/_-]{0,79}$'),
  n integer not null default 0 check (n between 0 and 5000),
  primary key (day, page)
);
alter table public.page_counts enable row level security;
revoke all on public.page_counts from public, anon, authenticated;
grant all on public.page_counts to service_role;

-- A page is named by its address under the site ("blog/oreo"). Other shapes are ignored, a page's day stops at 5000,
-- and a day holds 400 pages at most, so nobody can fill the table.
create function public.page_hit(p_page text) returns void
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'America/Los_Angeles')::date;
begin
  if p_page is null or p_page !~ '^[a-z0-9][a-z0-9/_-]{0,79}$' then return; end if;
  if not exists (select 1 from public.page_counts where day = d and page = p_page)
     and (select count(*) from public.page_counts where day = d) >= 400 then return; end if;
  insert into public.page_counts as c (day, page, n) values (d, p_page, 1)
  on conflict (day, page) do update set n = c.n + 1 where c.n < 5000;
end $$;

-- A wrong code answers null, after a short wait.
create function public.page_totals(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_code is null or char_length(p_code) > 100 or not exists (
    select 1 from public.kt_live_key where code_hash = sha256(convert_to(p_code, 'UTF8'))) then
    perform pg_sleep(.5); return null;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'page', page, 'n', n) order by day desc, page), '[]'::jsonb)
          from public.page_counts where day > (now() at time zone 'America/Los_Angeles')::date - 90);
end $$;
revoke all on function public.page_hit(text), public.page_totals(text) from public, anon, authenticated;
grant execute on function public.page_hit(text), public.page_totals(text) to anon, authenticated;
