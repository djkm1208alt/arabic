-- ============================================================================
-- Security advisor clean-up for schema.sql's two trigger functions
-- (fix_supabase_advisor_warnings_scope.md).
--
-- Apply after schema.sql, as migration `m22_advisor_hardening`. It changes
-- only these two functions' settings. It doesn't touch their code, their
-- triggers or any table.
--
-- 1. handle_new_user(): lints 0028 and 0029, "security definer function
--    executable by anon / authenticated". It is the sign-up trigger on
--    auth.users that creates a learner's profiles row, and is only meant to
--    run as a trigger. Postgres grants EXECUTE on a new function to PUBLIC,
--    and Supabase grants it to anon and authenticated, so on paper anyone
--    could call it through /rest/v1/rpc/handle_new_user. Postgres refuses
--    the call today ("trigger functions can only be called as triggers").
--    Revoking makes that a permission error, and keeps the function closed
--    if it ever changes. Firing a trigger doesn't check EXECUTE (Postgres
--    checks it only at CREATE TRIGGER), so sign-up still creates the profile.
--
-- 2. set_updated_at(): lint 0011, "function search_path mutable". It stamps
--    updated_at = now() on profiles, enrollments and subscriptions. With an
--    empty search_path, now() is still found: pg_catalog is always searched.
--
-- Not changed: delete_my_account(). The advisor flags it too (lint 0029),
-- and that is intended: signed-in learners call it to delete their own
-- account (delete_my_account.sql).
--
-- Tested by testing/advisor_hardening_test.sql (rolls back).
-- ============================================================================

revoke execute on function public.handle_new_user() from public, anon, authenticated;

alter function public.set_updated_at() set search_path = '';
