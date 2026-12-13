-- ============================================================================
-- M22.4 — delete_my_account(): a signed-in learner deletes their own account
-- (m22_student_accounts_scope.md D10; m22_implementation_scope.md §6.7).
--
-- Apply after schema.sql and sync.sql, as migration `m22_4_delete_my_account`.
--
-- It deletes the caller's row from auth.users. Every learner table references
-- auth.users (id) with `on delete cascade` (profiles, enrollments,
-- lesson_attempts, exercise_responses, subscriptions, and the four sync
-- tables), so that one delete removes all of the learner's data. Auth's own
-- tables (sessions, refresh tokens, identities) cascade the same way.
--
-- Why `security definer`: a learner can't delete from auth.users directly, and
-- shouldn't be able to. The function runs as its owner, but it only ever
-- deletes the row whose id is auth.uid(), the caller's own. It raises 42501
-- when there is no signed-in user. `search_path` is empty, so every name in
-- it is schema-qualified.
--
-- The Supabase advisor flags a security-definer function that signed-in users
-- can call (lint 0029, authenticated_security_definer_function_executable).
-- Here that is the intent: execute is granted to `authenticated` only, and
-- revoked from `public` and `anon`.
--
-- Tested by testing/delete_my_account_test.sql (rolls back).
-- ============================================================================

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    uid uuid := auth.uid();
begin
    if uid is null then
        raise exception 'delete_my_account requires an authenticated user' using errcode = '42501';
    end if;
    delete from auth.users where id = uid;
end;
$$;

comment on function public.delete_my_account() is
    'D10: deletes the calling learner''s auth.users row; every learner table cascades. Security definer by design (advisor lint 0029): it only ever deletes auth.uid().';

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
