-- ============================================================================
-- delete_my_account() test (M22.4, D10): 5 checks against ../delete_my_account.sql.
--
--   1. the function is security definer with an empty search_path, and only
--      `authenticated` may execute it (not anon, not PUBLIC)
--   2. anon is refused (42501)
--   3. a request with no signed-in user is refused (42501), and deletes nothing
--   4. learner A deleting their account removes A's rows from every learner
--      table (and A's auth.users row)
--   5. ... and leaves learner B's rows untouched
--
-- Run it as `postgres` on a database with schema.sql, sync.sql and
-- delete_my_account.sql applied. Like sync_push_test.sql it is one DO block
-- that ALWAYS ends by raising an exception, so everything it wrote,
-- including its two auth.users rows, is rolled back. Read the result from
-- the error message:
--     DELETE_MY_ACCOUNT_TEST PASS 5/5 (all changes rolled back)
-- ============================================================================
do $$
declare
    user_a uuid := gen_random_uuid();
    user_b uuid := gen_random_uuid();
    u uuid;
    att uuid;
    before_b jsonb;
    after_a jsonb;
    after_b jsonb;
    ok boolean;
    passed int := 0;
    total int := 0;
    report text := '';
begin
    -- (delete_my_account.sql is inserted here for a dry run; see README)

    insert into auth.users (id, email) values
        (user_a, 'delete-test-a@example.invalid'),
        (user_b, 'delete-test-b@example.invalid');

    -- One row per learner in every learner table, written as postgres.
    foreach u in array array[user_a, user_b] loop
        insert into public.profiles (id) values (u) on conflict (id) do nothing;
        insert into public.enrollments (user_id) values (u);
        insert into public.lesson_attempts (user_id, lesson_id, steps_total)
            values (u, 'a1-u1-l1', 5) returning id into att;
        insert into public.exercise_responses (user_id, attempt_id, object_id, skill, exercise_type, correct)
            values (u, att, 'lex_kitab', 'vocabulary', 'choice', true);
        insert into public.subscriptions (user_id, stripe_customer_id) values (u, 'cus_delete_test_' || u);
        insert into public.progress_fields (user_id, field, value, hlc, device_id)
            values (u, 'emphasis', '"both"', '001765500000000.000001', 'dev-test');
        insert into public.progress_set_items (user_id, set_name, item_id, present, hlc, device_id)
            values (u, 'lessonsCompleted', 'a1-u1-l1', true, '001765500000000.000001', 'dev-test');
        insert into public.progress_events (user_id, event_id, hlc, device_id, ts, payload)
            values (u, 'dev-test:001765500000000.000001', '001765500000000.000001', 'dev-test', now(), '{}');
        insert into public.progress_snapshots (user_id, as_of_hlc, body)
            values (u, '001765500000000.000001', '{}');
    end loop;

    -- 1. Definition and grants ---------------------------------------------
    total := total + 1;
    select p.prosecdef
           and coalesce(p.proconfig, '{}') @> array['search_path=""']
           and not exists (select 1 from unnest(coalesce(p.proacl, '{}')) a where a::text like '=%')
           and has_function_privilege('authenticated', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')
      into ok
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'delete_my_account';
    if ok then passed := passed + 1;
    else report := report || E'\nFAIL 1: not security definer with search_path='''', or execute not limited to authenticated'; end if;

    -- 2. anon is refused -----------------------------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', '{"role":"anon"}', true);
        set local role anon;
        perform public.delete_my_account();
        report := report || E'\nFAIL 2: anon could call delete_my_account()';
    exception when insufficient_privilege then
        passed := passed + 1;
    end;

    -- 3. No signed-in user: refused, nothing deleted ---------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', '{"role":"authenticated"}', true);
        set local role authenticated;
        perform public.delete_my_account();
        report := report || E'\nFAIL 3: a call without a user id was not refused';
    exception when insufficient_privilege then
        reset role;
        if (select count(*) from auth.users where id in (user_a, user_b)) = 2 then passed := passed + 1;
        else report := report || E'\nFAIL 3: a refused call deleted a user'; end if;
    end;

    -- 4 and 5. A deletes their own account -------------------------------------
    reset role;
    select jsonb_build_object(
        'users', (select count(*) from auth.users where id = user_b),
        'profiles', (select count(*) from public.profiles where id = user_b),
        'enrollments', (select count(*) from public.enrollments where user_id = user_b),
        'lesson_attempts', (select count(*) from public.lesson_attempts where user_id = user_b),
        'exercise_responses', (select count(*) from public.exercise_responses where user_id = user_b),
        'subscriptions', (select count(*) from public.subscriptions where user_id = user_b),
        'progress_fields', (select count(*) from public.progress_fields where user_id = user_b),
        'progress_set_items', (select count(*) from public.progress_set_items where user_id = user_b),
        'progress_events', (select count(*) from public.progress_events where user_id = user_b),
        'progress_snapshots', (select count(*) from public.progress_snapshots where user_id = user_b)
    ) into before_b;

    begin
        perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
        set local role authenticated;
        perform public.delete_my_account();
        reset role;
    exception when others then
        reset role;
        report := report || E'\nFAIL 4: delete_my_account() raised for learner A: ' || sqlerrm;
    end;

    total := total + 1;
    select jsonb_build_object(
        'users', (select count(*) from auth.users where id = user_a),
        'profiles', (select count(*) from public.profiles where id = user_a),
        'enrollments', (select count(*) from public.enrollments where user_id = user_a),
        'lesson_attempts', (select count(*) from public.lesson_attempts where user_id = user_a),
        'exercise_responses', (select count(*) from public.exercise_responses where user_id = user_a),
        'subscriptions', (select count(*) from public.subscriptions where user_id = user_a),
        'progress_fields', (select count(*) from public.progress_fields where user_id = user_a),
        'progress_set_items', (select count(*) from public.progress_set_items where user_id = user_a),
        'progress_events', (select count(*) from public.progress_events where user_id = user_a),
        'progress_snapshots', (select count(*) from public.progress_snapshots where user_id = user_a)
    ) into after_a;
    if not exists (select 1 from jsonb_each(after_a) e where e.value <> '0'::jsonb) then passed := passed + 1;
    else report := report || E'\nFAIL 4: learner A still has rows: ' || after_a::text; end if;

    total := total + 1;
    select jsonb_build_object(
        'users', (select count(*) from auth.users where id = user_b),
        'profiles', (select count(*) from public.profiles where id = user_b),
        'enrollments', (select count(*) from public.enrollments where user_id = user_b),
        'lesson_attempts', (select count(*) from public.lesson_attempts where user_id = user_b),
        'exercise_responses', (select count(*) from public.exercise_responses where user_id = user_b),
        'subscriptions', (select count(*) from public.subscriptions where user_id = user_b),
        'progress_fields', (select count(*) from public.progress_fields where user_id = user_b),
        'progress_set_items', (select count(*) from public.progress_set_items where user_id = user_b),
        'progress_events', (select count(*) from public.progress_events where user_id = user_b),
        'progress_snapshots', (select count(*) from public.progress_snapshots where user_id = user_b)
    ) into after_b;
    if after_b = before_b and not exists (select 1 from jsonb_each(after_b) e where e.value <> '1'::jsonb) then passed := passed + 1;
    else report := report || E'\nFAIL 5: learner B changed: ' || before_b::text || ' -> ' || after_b::text; end if;

    raise exception 'DELETE_MY_ACCOUNT_TEST % %/% (all changes rolled back)%',
        case when passed = total then 'PASS' else 'FAIL' end, passed, total, report;
end;
$$;
