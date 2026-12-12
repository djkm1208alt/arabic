-- ============================================================================
-- Local RLS smoke test — proves user isolation on schema.sql's and
-- sync.sql's policies. Run after mock_auth.sql + schema.sql + sync.sql, as a
-- superuser (so SET ROLE works regardless of the mock roles' NOLOGIN
-- attribute). Every assertion RAISEs an exception on failure, so a clean run
-- to the final NOTICEs is the pass signal.
-- ============================================================================
do $$
declare
    user_a uuid;
    user_b uuid;
    attempt_a uuid;
    n int;
begin
    -- Two learners signing up (bypasses RLS as postgres superuser, same as
    -- the on_auth_user_created trigger firing for a real Supabase signup).
    -- on_auth_user_created fires automatically and creates the matching
    -- profiles row (see handle_new_user() in schema.sql) — no explicit
    -- profiles insert needed here.
    insert into auth.users (email) values ('learner-a@example.com') returning id into user_a;
    insert into auth.users (email) values ('learner-b@example.com') returning id into user_b;

    -- --- Learner A writes their own rows -------------------------------
    set role authenticated;
    perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);

    insert into public.enrollments (user_id, skill_levels)
        values (user_a, '{"reading": "A1"}'::jsonb);

    insert into public.lesson_attempts (user_id, lesson_id, steps_total, steps_correct)
        values (user_a, 'a1-colours', 5, 4)
        returning id into attempt_a;

    insert into public.exercise_responses (user_id, attempt_id, object_id, skill, exercise_type, correct)
        values (user_a, attempt_a, 'lex:colour-red', 'vocabulary', 'choice', true);

    -- Learner A cannot write a row claiming to be learner B.
    begin
        insert into public.lesson_attempts (user_id, lesson_id, steps_total)
            values (user_b, 'a1-colours', 3);
        raise exception 'FAIL: learner A was able to insert a lesson_attempts row for learner B';
    exception when others then
        if sqlerrm not like '%row-level security%' then
            raise;
        end if;
    end;

    -- --- Learner B writes their own row, distinct from A's -------------
    perform set_config('request.jwt.claims', json_build_object('sub', user_b)::text, true);
    insert into public.lesson_attempts (user_id, lesson_id, steps_total, steps_correct)
        values (user_b, 'a1-family', 3, 3);

    -- Learner B's SELECT sees only their own attempt.
    select count(*) into n from public.lesson_attempts;
    if n <> 1 then
        raise exception 'FAIL: learner B saw % lesson_attempts rows, expected 1 (isolation broken)', n;
    end if;

    select count(*) into n from public.enrollments;
    if n <> 0 then
        raise exception 'FAIL: learner B saw % enrollments rows, expected 0 (A''s row leaked)', n;
    end if;

    select count(*) into n from public.profiles where id = user_a;
    if n <> 0 then
        raise exception 'FAIL: learner B could read learner A''s profile row';
    end if;

    -- --- Learner A's SELECT sees only their own rows --------------------
    perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
    select count(*) into n from public.lesson_attempts;
    if n <> 1 then
        raise exception 'FAIL: learner A saw % lesson_attempts rows, expected 1', n;
    end if;

    select count(*) into n from public.exercise_responses;
    if n <> 1 then
        raise exception 'FAIL: learner A saw % exercise_responses rows, expected 1', n;
    end if;

    -- --- case_error seed row (assertions on the derived column run in the
    -- second DO block below, outside RLS context, to keep types simple).
    perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
    insert into public.exercise_responses (user_id, attempt_id, object_id, skill, exercise_type, correct, expected_case)
        values (user_a, attempt_a, 'gr:present-tense', 'grammar', 'choice', false, 'accusative');

    reset role;

    -- No client write policy on subscriptions: even as the authenticated
    -- owner, a direct insert must fail.
    set role authenticated;
    perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
    begin
        insert into public.subscriptions (user_id, stripe_customer_id) values (user_a, 'cus_test123');
        raise exception 'FAIL: authenticated learner was able to insert a subscriptions row directly';
    exception when others then
        if sqlerrm not like '%row-level security%' and sqlerrm not like '%permission denied%' then
            raise;
        end if;
    end;
    reset role;

    -- service_role (the Edge Function identity) bypasses RLS entirely.
    set role service_role;
    insert into public.subscriptions (user_id, stripe_customer_id, status)
        values (user_a, 'cus_test123', 'active');
    select count(*) into n from public.subscriptions;
    if n <> 1 then
        raise exception 'FAIL: service_role insert into subscriptions did not land';
    end if;
    reset role;

    -- Owner can read their own subscription row via RLS select policy.
    set role authenticated;
    perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
    select count(*) into n from public.subscriptions where user_id = user_a;
    if n <> 1 then
        raise exception 'FAIL: learner A could not read their own subscriptions row';
    end if;
    reset role;

    raise notice 'ALL RLS SMOKE TEST ASSERTIONS PASSED';
end
$$;

-- Fix the case_error checkpoint above with a real assertion, run separately
-- so the boolean-into-int mismatch never actually executes.
do $$
declare
    r record;
begin
    select expected_case, produced_case, case_error into r
        from public.exercise_responses where object_id = 'gr:present-tense';
    if r.case_error is not false and r.case_error is not null then
        raise exception 'FAIL: case_error should be false/null with produced_case still unset, got %', r.case_error;
    end if;

    update public.exercise_responses set produced_case = 'nominative' where object_id = 'gr:present-tense';
    select case_error into r.case_error from public.exercise_responses where object_id = 'gr:present-tense';
    if r.case_error is distinct from true then
        raise exception 'FAIL: case_error should be true once expected/produced differ, got %', r.case_error;
    end if;

    update public.exercise_responses set produced_case = 'accusative' where object_id = 'gr:present-tense';
    select case_error into r.case_error from public.exercise_responses where object_id = 'gr:present-tense';
    if r.case_error is distinct from false then
        raise exception 'FAIL: case_error should be false once expected == produced, got %', r.case_error;
    end if;

    raise notice 'CASE_ERROR DERIVATION ASSERTIONS PASSED';
end
$$;

-- ============================================================================
-- M22 sync tables (sync.sql): progress_fields, progress_set_items,
-- progress_events, progress_snapshots. Needs sync.sql applied after
-- schema.sql. Same pattern as above: each learner reads and writes only
-- their own rows, events and snapshots are append-only, and anon (no
-- session) sees nothing and cannot call sync_push. The live-project
-- counterpart is sync_push_test.sql checks 7 and 8.
-- ============================================================================
do $$
declare
    user_a uuid;
    user_b uuid;
    r jsonb;
    n int;
    t text;
begin
    -- Explicit ids, so this block also runs on a real project (whose
    -- auth.users.id has no default) inside a transaction that is rolled back.
    user_a := gen_random_uuid();
    user_b := gen_random_uuid();
    insert into auth.users (id, email) values (user_a, 'sync-learner-a@example.com');
    insert into auth.users (id, email) values (user_b, 'sync-learner-b@example.com');

    -- --- Learner A writes one row in each table, directly and via sync_push.
    set role authenticated;
    perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
    insert into public.progress_fields (user_id, field, value, hlc, device_id)
        values (user_a, 'emphasis', '"general"', '001765500000000.000001', 'dev-a');
    insert into public.progress_set_items (user_id, set_name, item_id, present, hlc, device_id)
        values (user_a, 'lessonsCompleted', 'a1-u1-l1', true, '001765500000000.000001', 'dev-a');
    insert into public.progress_events (user_id, event_id, hlc, device_id, ts, payload)
        values (user_a, 'dev-a:001765500000000.000001', '001765500000000.000001', 'dev-a', now(), '{}');
    insert into public.progress_snapshots (user_id, as_of_hlc, body)
        values (user_a, '001765500000000.000001', '{}');
    r := public.sync_push('{"fields":[{"field":"dailyGoal","value":20,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
    if jsonb_array_length(r->'fields') <> 2 then
        raise exception 'FAIL: learner A''s sync_push response should hold A''s 2 fields, got %', r->'fields';
    end if;

    -- Learner A cannot write a row claiming to be learner B, in any table.
    foreach t in array array['progress_fields', 'progress_set_items', 'progress_events', 'progress_snapshots'] loop
        begin
            if t = 'progress_fields' then
                insert into public.progress_fields (user_id, field, value, hlc, device_id)
                    values (user_b, 'emphasis', '"forged"', '001769999999999.000000', 'dev-x');
            elsif t = 'progress_set_items' then
                insert into public.progress_set_items (user_id, set_name, item_id, present, hlc, device_id)
                    values (user_b, 'mastered', 'forged', true, '001769999999999.000000', 'dev-x');
            elsif t = 'progress_events' then
                insert into public.progress_events (user_id, event_id, hlc, device_id, ts, payload)
                    values (user_b, 'forged', '001769999999999.000000', 'dev-x', now(), '{}');
            else
                insert into public.progress_snapshots (user_id, as_of_hlc, body)
                    values (user_b, '001769999999999.000000', '{}');
            end if;
            raise exception 'FAIL: learner A inserted a % row for learner B', t;
        exception when others then
            if sqlerrm not like '%row-level security%' then
                raise;
            end if;
        end;
    end loop;

    -- Append-only: no update or delete policy on events and snapshots, and
    -- no delete policy on fields or set items; a recent event can't be
    -- trimmed even by its owner.
    update public.progress_events set payload = '{"edited":true}' where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner A updated % of their own events (append-only)', n; end if;
    update public.progress_snapshots set body = '{"edited":true}' where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner A updated % of their own snapshots (append-only)', n; end if;
    delete from public.progress_snapshots where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner A deleted % of their own snapshots', n; end if;
    delete from public.progress_fields where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner A deleted % of their own fields', n; end if;
    delete from public.progress_set_items where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner A deleted % of their own set items', n; end if;
    delete from public.progress_events where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner A deleted % recent, uncovered event(s)', n; end if;

    -- --- Learner B sees and changes none of A's rows. ----------------------
    perform set_config('request.jwt.claims', json_build_object('sub', user_b)::text, true);
    select (select count(*) from public.progress_fields)
         + (select count(*) from public.progress_set_items)
         + (select count(*) from public.progress_events)
         + (select count(*) from public.progress_snapshots)
      into n;
    if n <> 0 then
        raise exception 'FAIL: learner B saw % of learner A''s sync rows (isolation broken)', n;
    end if;
    update public.progress_fields set value = '"hijacked"' where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner B updated % of learner A''s fields', n; end if;
    update public.progress_set_items set present = false where user_id = user_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: learner B updated % of learner A''s set items', n; end if;

    r := public.sync_push('{"set_items":[{"set":"mastered","item":"lex:bayt","present":true,"hlc":"001765500000000.000003","device_id":"dev-b"}]}');
    if jsonb_array_length(r->'fields') <> 0 or jsonb_array_length(r->'set_items') <> 1
       or jsonb_array_length(r->'events') <> 0 or jsonb_typeof(r->'snapshot') <> 'null' then
        raise exception 'FAIL: learner B''s sync_push response holds other data: %', r;
    end if;

    -- --- No session (anon): nothing visible, sync_push refused. ------------
    reset role;
    set role anon;
    -- PostgREST's claims for a request with no session: a role, no "sub".
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    select (select count(*) from public.progress_fields)
         + (select count(*) from public.progress_set_items)
         + (select count(*) from public.progress_events)
         + (select count(*) from public.progress_snapshots)
      into n;
    if n <> 0 then raise exception 'FAIL: anon saw % sync rows', n; end if;
    begin
        perform public.sync_push('{}');
        raise exception 'FAIL: sync_push accepted a call with no signed-in user';
    exception when others then
        if sqlstate <> '42501' then raise; end if;
    end;
    reset role;

    -- Each learner's rows really are stored under their own id.
    select count(*) into n from public.progress_fields where user_id = user_a;
    if n <> 2 then raise exception 'FAIL: expected 2 progress_fields rows for learner A, found %', n; end if;
    select count(*) into n from public.progress_set_items where user_id = user_b;
    if n <> 1 then raise exception 'FAIL: expected 1 progress_set_items row for learner B, found %', n; end if;

    raise notice 'SYNC TABLES RLS ASSERTIONS PASSED';
end
$$;
