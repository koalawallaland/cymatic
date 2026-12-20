-- The RLS helper is for the database itself, not for visitors: take it out of the public API.
-- Applied to the live project on 7 Dec 2026.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
