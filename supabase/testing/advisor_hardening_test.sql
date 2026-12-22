-- ============================================================================
-- advisor_hardening.sql test: 6 checks.
--
--   1. handle_new_user() is still security definer (search_path=public), and
--      no one but its owner and service_role may execute it: not PUBLIC,
--      not anon, not authenticated
--   2. anon calling it is refused (42501)
--   3. a signed-in user calling it is refused (42501)
--   4. sign-up still works: inserting an auth.users row creates the learner's
--      profiles row, even when the inserting role can't execute
--      handle_new_user() (the test also revokes it from postgres and
--      service_role, so this proves Postgres doesn't check EXECUTE when
--      firing a trigger)
--   5. set_updated_at() runs as the caller with an empty search_path
--   6. ... and still stamps updated_at on update
--
-- Run it as `postgres` on a database with schema.sql and advisor_hardening.sql
-- applied. Like the other live tests, it is one DO block that ALWAYS ends by
-- raising an exception, so everything it wrote, including its auth.users
-- row and its grant changes, is rolled back. Read the result from the error
-- message:
--     ADVISOR_HARDENING_TEST PASS 6/6 (all changes rolled back)
-- ============================================================================
do $test$
declare
    learner uuid := gen_random_uuid();
    ok boolean;
    stamped timestamptz;
    passed int := 0;
    total int := 0;
    report text := '';
begin
    -- (advisor_hardening.sql is inserted here for a dry run; see README)

    -- 1. handle_new_user(): definition and grants -----------------------------
    total := total + 1;
    select p.prosecdef
           and coalesce(p.proconfig, '{}') @> array['search_path=public']
           and not exists (select 1 from unnest(coalesce(p.proacl, '{}')) a where a::text like '=%')
           and not has_function_privilege('anon', p.oid, 'execute')
           and not has_function_privilege('authenticated', p.oid, 'execute')
      into ok
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'handle_new_user';
    if ok then passed := passed + 1;
    else report := report || E'\nFAIL 1: handle_new_user() is not security definer with search_path=public, or PUBLIC, anon or authenticated may still execute it'; end if;

    -- 2. anon is refused ------------------------------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', '{"role":"anon"}', true);
        set local role anon;
        perform public.handle_new_user();
        report := report || E'\nFAIL 2: anon could call handle_new_user()';
    exception
        when insufficient_privilege then passed := passed + 1;
        when others then report := report || E'\nFAIL 2: anon was refused, but not for lack of permission: ' || sqlerrm;
    end;

    -- 3. a signed-in user is refused -------------------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
        set local role authenticated;
        perform public.handle_new_user();
        report := report || E'\nFAIL 3: a signed-in user could call handle_new_user()';
    exception
        when insufficient_privilege then passed := passed + 1;
        when others then report := report || E'\nFAIL 3: a signed-in user was refused, but not for lack of permission: ' || sqlerrm;
    end;

    -- 4. Sign-up still creates the profile --------------------------------------
    -- postgres is a member of service_role on Supabase, so it can execute the
    -- function through either grant: revoke both (rolled back with the rest).
    reset role;
    total := total + 1;
    revoke execute on function public.handle_new_user() from postgres, service_role;
    ok := not has_function_privilege('postgres', 'public.handle_new_user()', 'execute');
    begin
        insert into auth.users (id, email) values (learner, 'advisor-hardening-test@example.invalid');
        if not exists (select 1 from public.profiles where id = learner) then
            report := report || E'\nFAIL 4: a new auth.users row got no profiles row';
        elsif not ok then
            report := report || E'\nFAIL 4: inconclusive, postgres could still execute handle_new_user() when it inserted the row';
        else passed := passed + 1; end if;
    exception when others then
        report := report || E'\nFAIL 4: inserting an auth.users row raised: ' || sqlerrm;
    end;

    -- 5. set_updated_at(): definition ------------------------------------------
    total := total + 1;
    select not p.prosecdef and coalesce(p.proconfig, '{}') @> array['search_path=""']
      into ok
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'set_updated_at';
    if ok then passed := passed + 1;
    else report := report || E'\nFAIL 5: set_updated_at() is security definer, or its search_path is not empty'; end if;

    -- 6. ... and it still stamps updated_at ------------------------------------
    total := total + 1;
    begin
        update public.profiles set updated_at = '2000-01-01T00:00:00Z' where id = learner
            returning updated_at into stamped;
        if stamped = now() then passed := passed + 1;
        else report := report || E'\nFAIL 6: updated_at was ' || coalesce(stamped::text, 'no row') || ', not now()'; end if;
    exception when others then
        report := report || E'\nFAIL 6: updating a profile raised: ' || sqlerrm;
    end;

    raise exception 'ADVISOR_HARDENING_TEST % %/% (all changes rolled back)%',
        case when passed = total then 'PASS' else 'FAIL' end, passed, total, report;
end;
$test$;
