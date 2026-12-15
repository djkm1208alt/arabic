-- ============================================================================
-- sync_push() test: 14 checks against the M22.1 merge rules in ../sync.sql
-- (m22_student_accounts_scope.md §4.1) and M22.5's event cursor in
-- ../sync_events.sql (m22_implementation_scope.md §7.0).
--
--   1. single value: higher HLC wins
--   2. single value: equal HLCs, larger device_id wins
--   3. lessonsCompleted / mastered: per-item clock, removes kept as tombstones
--   4. add-only sets: union, a remove never removes
--   5. events: union by event_id, re-sends and duplicates are no-ops
--   6. trimming: only events older than 30 days AND covered by a snapshot go
--   7. RLS: learner B cannot read or write learner A's rows
--   8. RLS: learner A cannot read or write learner B's rows; anon is refused
--   9. quizBest / onboarded / nudgeLastShown / streak / per-device dailyProgress
--  10. since_seq: an event with an old HLC still reaches a device whose
--      cursor has passed it; each event carries its seq; the M22.4 call
--      (no since_seq) answers as before
--  11. since_seq paging: events_limit and events_more
--  12. snapshots: compare-and-set on base_hlc; the body only when newer
--  13. trimming by covers_seq: old AND covered by seq, whatever the HLC, in
--      sync_push and in the RLS delete policy
--  14. sync_push holds the per-learner advisory lock
--
-- Run it as `postgres` on a database with schema.sql, sync.sql and
-- sync_events.sql applied (checks 1-9 also pass without sync_events.sql):
-- the live project (SQL editor or `psql`), or a local Postgres with
-- mock_auth.sql applied first.
--
-- The script is one DO block that ALWAYS ends by raising an exception, so
-- everything it wrote is rolled back, including its five auth.users rows. It
-- is safe to run against the live project. Read the result from the error
-- message:
--     SYNC_PUSH_TEST PASS 14/14 (all changes rolled back)
--     SYNC_PUSH_TEST FAIL 12/14 ... with a FAIL line for each failed check
--
-- HLCs used (fixed width, so string order is clock order):
--     H1 = 001765500000000.000001   H2 = 001765500000000.000002
--     H3 = 001765600000000.000000   snapshot = 001765550000000.000000
-- ============================================================================
do $$
declare
    user_a uuid := gen_random_uuid();
    user_b uuid := gen_random_uuid();
    user_c uuid := gen_random_uuid();
    user_d uuid := gen_random_uuid();
    user_e uuid := gen_random_uuid();
    r jsonb;
    seq_a1 bigint;
    seq_b1 bigint;
    s1 bigint;
    v jsonb;
    n int;
    passed int := 0;
    total int := 0;
    report text := '';
begin
    insert into auth.users (id, email) values
        (user_a, 'sync-push-test-a@example.invalid'),
        (user_b, 'sync-push-test-b@example.invalid'),
        (user_c, 'sync-push-test-c@example.invalid'),
        (user_d, 'sync-push-test-d@example.invalid'),
        (user_e, 'sync-push-test-e@example.invalid');

    -- 1. Single value: higher HLC wins -----------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push('{"fields":[{"field":"emphasis","value":"msa","hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        perform public.sync_push('{"fields":[{"field":"emphasis","value":"quran","hlc":"001765500000000.000001","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'emphasis';
        if v is distinct from '"msa"'::jsonb then
            raise exception 'an older HLC replaced a newer one: emphasis = %', v;
        end if;

        r := public.sync_push('{"fields":[{"field":"emphasis","value":"both","hlc":"001765600000000.000000","device_id":"dev-b"}]}');
        select f into v from jsonb_array_elements(r->'fields') f where f->>'field' = 'emphasis';
        if v->'value' is distinct from '"both"'::jsonb
           or v->>'hlc' is distinct from '001765600000000.000000'
           or v->>'device_id' is distinct from 'dev-b' then
            raise exception 'a newer HLC did not win, or the response is wrong: %', v;
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 1 single value: higher HLC wins';
    exception when others then
        report := report || E'\n  FAIL 1 single value: higher HLC wins: ' || sqlerrm;
    end;

    -- 2. Single value: equal HLCs, larger device_id wins ------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push('{"fields":[{"field":"dailyGoal","value":10,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        perform public.sync_push('{"fields":[{"field":"dailyGoal","value":20,"hlc":"001765500000000.000002","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'dailyGoal';
        if v is distinct from '20'::jsonb then
            raise exception 'on an HLC tie, dev-b did not beat dev-a: dailyGoal = %', v;
        end if;

        perform public.sync_push('{"fields":[{"field":"dailyGoal","value":30,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'dailyGoal';
        if v is distinct from '20'::jsonb then
            raise exception 'on an HLC tie, dev-a beat dev-b: dailyGoal = %', v;
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 2 single value: HLC tie, larger device_id wins';
    exception when others then
        report := report || E'\n  FAIL 2 single value: HLC tie, larger device_id wins: ' || sqlerrm;
    end;

    -- 3. lessonsCompleted / mastered: tombstones ---------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push('{"set_items":[{"set":"lessonsCompleted","item":"a1-u1-l1","present":true,"hlc":"001765500000000.000001","device_id":"dev-a"}]}');
        perform public.sync_push('{"set_items":[{"set":"lessonsCompleted","item":"a1-u1-l1","present":false,"hlc":"001765500000000.000002","device_id":"dev-b"}]}');
        r := public.sync_push('{"set_items":[{"set":"lessonsCompleted","item":"a1-u1-l1","present":true,"hlc":"001765500000000.000001","device_id":"dev-c"}]}');
        select present into strict n from (
            select (s->>'present')::boolean::int as present
            from jsonb_array_elements(r->'set_items') s
            where s->>'set' = 'lessonsCompleted' and s->>'item' = 'a1-u1-l1'
        ) x;
        if n <> 0 then
            raise exception 'an older add beat a newer remove, or the tombstone is missing from the response';
        end if;

        perform public.sync_push('{"set_items":[{"set":"lessonsCompleted","item":"a1-u1-l1","present":true,"hlc":"001765600000000.000000","device_id":"dev-a"}]}');
        select count(*) into n from public.progress_set_items
            where user_id = user_a and set_name = 'lessonsCompleted' and item_id = 'a1-u1-l1' and present;
        if n <> 1 then
            raise exception 'a newer add did not beat the tombstone';
        end if;

        -- Same HLC: the larger device_id wins, for a remove as for an add.
        perform public.sync_push('{"set_items":[{"set":"mastered","item":"lex:bayt","present":false,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        perform public.sync_push('{"set_items":[{"set":"mastered","item":"lex:bayt","present":true,"hlc":"001765500000000.000002","device_id":"dev-b"}]}');
        perform public.sync_push('{"set_items":[{"set":"mastered","item":"lex:bayt","present":false,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        select count(*) into n from public.progress_set_items
            where user_id = user_a and set_name = 'mastered' and item_id = 'lex:bayt' and present;
        if n <> 1 then
            raise exception 'mastered: on an HLC tie, dev-a beat dev-b';
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 3 tombstones: per-item clock, removes beat older adds';
    exception when others then
        report := report || E'\n  FAIL 3 tombstones: ' || sqlerrm;
    end;

    -- 4. Add-only sets: union, no removes ---------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push('{"set_items":[{"set":"objectsIntroduced","item":"lex:kitab","present":true,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        perform public.sync_push('{"set_items":[{"set":"objectsIntroduced","item":"lex:qalam","present":true,"hlc":"001765500000000.000001","device_id":"dev-b"}]}');
        perform public.sync_push('{"set_items":[{"set":"objectsIntroduced","item":"lex:kitab","present":false,"hlc":"001765600000000.000000","device_id":"dev-b"}]}');
        select count(*) into n from public.progress_set_items
            where user_id = user_a and set_name = 'objectsIntroduced' and present;
        if n <> 2 then
            raise exception 'expected both items present (union, no removes), found % present', n;
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 4 add-only sets: union, a remove never removes';
    exception when others then
        report := report || E'\n  FAIL 4 add-only sets: ' || sqlerrm;
    end;

    -- 5. Events: idempotent by event_id -----------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push(jsonb_build_object('events', jsonb_build_array(
            jsonb_build_object('event_id', 'dev-a:001765800000000.000001', 'hlc', '001765800000000.000001', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":1}'::jsonb),
            jsonb_build_object('event_id', 'dev-a:001765800000000.000002', 'hlc', '001765800000000.000002', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":2}'::jsonb))));
        -- Re-send both (one with a changed payload) plus a new one.
        perform public.sync_push(jsonb_build_object('events', jsonb_build_array(
            jsonb_build_object('event_id', 'dev-a:001765800000000.000001', 'hlc', '001765800000000.000001', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":99}'::jsonb),
            jsonb_build_object('event_id', 'dev-a:001765800000000.000002', 'hlc', '001765800000000.000002', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":2}'::jsonb),
            jsonb_build_object('event_id', 'dev-a:001765800000000.000003', 'hlc', '001765800000000.000003', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":3}'::jsonb))));
        -- The same event twice in one push.
        r := public.sync_push(jsonb_build_object('events', jsonb_build_array(
            jsonb_build_object('event_id', 'dev-a:001765800000000.000004', 'hlc', '001765800000000.000004', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":4}'::jsonb),
            jsonb_build_object('event_id', 'dev-a:001765800000000.000004', 'hlc', '001765800000000.000004', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":4}'::jsonb))));

        select count(*) into n from public.progress_events
            where user_id = user_a and event_id like 'dev-a:0017658%';
        if n <> 4 then
            raise exception 'expected 4 distinct events, found %', n;
        end if;
        select payload into v from public.progress_events
            where user_id = user_a and event_id = 'dev-a:001765800000000.000001';
        if v is distinct from '{"n":1}'::jsonb then
            raise exception 'a re-sent event overwrote the stored one: payload = %', v;
        end if;
        if jsonb_array_length(r->'events') is distinct from 4
           or r->'events'->0->>'event_id' is distinct from 'dev-a:001765800000000.000001'
           or r->'events'->3->>'event_id' is distinct from 'dev-a:001765800000000.000004' then
            raise exception 'response events are wrong or not in HLC order: %', r->'events';
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 5 events: union by event_id, re-sends are no-ops';
    exception when others then
        report := report || E'\n  FAIL 5 events: ' || sqlerrm;
    end;

    -- 6. Trimming ----------------------------------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push(jsonb_build_object('events', jsonb_build_array(
            jsonb_build_object('event_id', 'old-covered',    'hlc', '001765400000000.000000', 'device_id', 'dev-a', 'ts', now() - interval '40 days', 'payload', '{}'::jsonb),
            jsonb_build_object('event_id', 'recent-covered', 'hlc', '001765450000000.000000', 'device_id', 'dev-a', 'ts', now() - interval '5 days',  'payload', '{}'::jsonb),
            jsonb_build_object('event_id', 'old-uncovered',  'hlc', '001765700000000.000000', 'device_id', 'dev-a', 'ts', now() - interval '40 days', 'payload', '{}'::jsonb))));
        select count(*) into n from public.progress_events
            where user_id = user_a and event_id in ('old-covered', 'recent-covered', 'old-uncovered');
        if n <> 3 then
            raise exception 'events were trimmed with no snapshot stored (% of 3 left)', n;
        end if;

        r := public.sync_push('{"snapshot":{"as_of_hlc":"001765550000000.000000","body":{"reviewState":{}}}}');
        if exists (select 1 from public.progress_events where user_id = user_a and event_id = 'old-covered') then
            raise exception 'an old event covered by the snapshot was not trimmed';
        end if;
        select count(*) into n from public.progress_events
            where user_id = user_a and event_id in ('recent-covered', 'old-uncovered');
        if n <> 2 then
            raise exception 'a recent or uncovered event was trimmed (% of 2 left)', n;
        end if;

        if r->'snapshot'->>'as_of_hlc' is distinct from '001765550000000.000000' then
            raise exception 'response snapshot is wrong: %', r->'snapshot';
        end if;
        if not exists (select 1 from jsonb_array_elements(r->'events') e where e->>'event_id' = 'old-uncovered')
           or exists (select 1 from jsonb_array_elements(r->'events') e where e->>'event_id' = 'recent-covered') then
            raise exception 'response events should start after the snapshot: %', r->'events';
        end if;

        r := public.sync_push('{"since_hlc":"001765750000000.000000"}');
        if exists (select 1 from jsonb_array_elements(r->'events') e where e->>'hlc' <= '001765750000000.000000') then
            raise exception 'since_hlc did not limit the response events: %', r->'events';
        end if;

        -- The delete policy, used directly: only old AND covered events.
        insert into public.progress_events (user_id, event_id, hlc, device_id, ts, payload)
            values (user_a, 'old-covered-2', '001765410000000.000000', 'dev-a', now() - interval '40 days', '{}');
        delete from public.progress_events where user_id = user_a and event_id = 'old-covered-2';
        get diagnostics n = row_count;
        if n <> 1 then
            raise exception 'the delete policy refused an old, covered event';
        end if;
        delete from public.progress_events where user_id = user_a and event_id in ('recent-covered', 'old-uncovered');
        get diagnostics n = row_count;
        if n <> 0 then
            raise exception 'the delete policy allowed deleting % recent or uncovered event(s)', n;
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 6 trimming: only old events covered by a snapshot';
    exception when others then
        report := report || E'\n  FAIL 6 trimming: ' || sqlerrm;
    end;

    -- 7. RLS: B cannot reach A ---------------------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_b)::text, true);
        set local role authenticated;

        select (select count(*) from public.progress_fields)
             + (select count(*) from public.progress_set_items)
             + (select count(*) from public.progress_events)
             + (select count(*) from public.progress_snapshots)
          into n;
        if n <> 0 then
            raise exception 'learner B can see % of learner A''s rows', n;
        end if;

        r := public.sync_push('{}');
        if jsonb_array_length(r->'fields') is distinct from 0
           or jsonb_array_length(r->'set_items') is distinct from 0
           or jsonb_array_length(r->'events') is distinct from 0
           or jsonb_typeof(r->'snapshot') is distinct from 'null' then
            raise exception 'learner B''s sync_push response contains other data: %', r;
        end if;

        begin
            insert into public.progress_fields (user_id, field, value, hlc, device_id)
                values (user_a, 'emphasis', '"hijacked"', '001769999999999.000000', 'dev-x');
            raise exception 'learner B inserted a progress_fields row for learner A';
        exception when others then
            if sqlerrm not like '%row-level security%' then raise; end if;
        end;
        begin
            insert into public.progress_snapshots (user_id, as_of_hlc, body)
                values (user_a, '001769999999999.000000', '{}');
            raise exception 'learner B inserted a snapshot for learner A';
        exception when others then
            if sqlerrm not like '%row-level security%' then raise; end if;
        end;

        update public.progress_fields set value = '"hijacked"' where user_id = user_a;
        get diagnostics n = row_count;
        if n <> 0 then raise exception 'learner B updated % of learner A''s fields', n; end if;
        update public.progress_set_items set present = false where user_id = user_a;
        get diagnostics n = row_count;
        if n <> 0 then raise exception 'learner B updated % of learner A''s set items', n; end if;
        delete from public.progress_events where user_id = user_a;
        get diagnostics n = row_count;
        if n <> 0 then raise exception 'learner B deleted % of learner A''s events', n; end if;

        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;
        select value into v from public.progress_fields where user_id = user_a and field = 'emphasis';
        if v is distinct from '"both"'::jsonb then
            raise exception 'learner A''s emphasis changed after learner B''s attempts: %', v;
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 7 RLS: learner B cannot read or write learner A''s rows';
    exception when others then
        report := report || E'\n  FAIL 7 RLS B->A: ' || sqlerrm;
    end;

    -- 8. RLS: A cannot reach B; anon is refused -----------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_b)::text, true);
        set local role authenticated;
        perform public.sync_push(jsonb_build_object(
            'fields', '[{"field":"placementResult","value":{"reading":"A2"},"hlc":"001765900000000.000000","device_id":"b-phone"}]'::jsonb,
            'set_items', '[{"set":"lessonsCompleted","item":"b-only-lesson","present":true,"hlc":"001765900000000.000000","device_id":"b-phone"}]'::jsonb,
            'events', jsonb_build_array(jsonb_build_object('event_id', 'b-phone:001765900000000.000000', 'hlc', '001765900000000.000000', 'device_id', 'b-phone', 'ts', now(), 'payload', '{}'::jsonb))));
        select count(*) into n from public.progress_fields where user_id = user_b;
        if n <> 1 then raise exception 'learner B''s own push was not stored'; end if;

        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;
        select (select count(*) from public.progress_fields where user_id = user_b)
             + (select count(*) from public.progress_set_items where user_id = user_b)
             + (select count(*) from public.progress_events where user_id = user_b)
          into n;
        if n <> 0 then
            raise exception 'learner A can see % of learner B''s rows', n;
        end if;
        r := public.sync_push('{}');
        if r::text like '%b-phone%' or r::text like '%placementResult%' or r::text like '%b-only-lesson%' then
            raise exception 'learner A''s sync_push response contains learner B''s data';
        end if;
        begin
            insert into public.progress_events (user_id, event_id, hlc, device_id, ts, payload)
                values (user_b, 'forged', '001769999999999.000000', 'dev-x', now(), '{}');
            raise exception 'learner A inserted an event for learner B';
        exception when others then
            if sqlerrm not like '%row-level security%' then raise; end if;
        end;
        update public.progress_fields set value = '"hijacked"' where user_id = user_b;
        get diagnostics n = row_count;
        if n <> 0 then raise exception 'learner A updated % of learner B''s fields', n; end if;

        -- No session at all: sync_push must refuse, and anon sees nothing.
        reset role;
        perform set_config('request.jwt.claims', '', true);
        set local role anon;
        select count(*) into n from public.progress_fields;
        if n <> 0 then raise exception 'anon can see % progress_fields rows', n; end if;
        begin
            perform public.sync_push('{"fields":[{"field":"emphasis","value":"msa","hlc":"001765500000000.000001","device_id":"dev-x"}]}');
            raise exception 'sync_push accepted a call with no signed-in user';
        exception when others then
            if sqlstate <> '42501' then raise; end if;
        end;

        passed := passed + 1;
        report := report || E'\n  ok 8 RLS: learner A cannot read or write learner B''s rows; anon refused';
    exception when others then
        report := report || E'\n  FAIL 8 RLS A->B / anon: ' || sqlerrm;
    end;

    -- 9. quizBest / onboarded / nudgeLastShown / streak / dailyProgress -----
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);
        set local role authenticated;

        perform public.sync_push('{"fields":[{"field":"quizBest","value":80,"hlc":"001765500000000.000002","device_id":"dev-a"}]}');
        perform public.sync_push('{"fields":[{"field":"quizBest","value":70,"hlc":"001765600000000.000000","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'quizBest';
        if v is distinct from '80'::jsonb then raise exception 'quizBest: a newer lower score replaced 80: %', v; end if;
        perform public.sync_push('{"fields":[{"field":"quizBest","value":90,"hlc":"001765500000000.000001","device_id":"dev-c"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'quizBest';
        if v is distinct from '90'::jsonb then raise exception 'quizBest: an older higher score did not win: %', v; end if;

        perform public.sync_push('{"fields":[{"field":"onboarded","value":true,"hlc":"001765500000000.000001","device_id":"dev-a"}]}');
        perform public.sync_push('{"fields":[{"field":"onboarded","value":false,"hlc":"001765600000000.000000","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'onboarded';
        if v is distinct from 'true'::jsonb then raise exception 'onboarded: true did not win: %', v; end if;

        perform public.sync_push('{"fields":[{"field":"nudgeLastShown","value":"2026-12-10","hlc":"001765500000000.000001","device_id":"dev-a"}]}');
        perform public.sync_push('{"fields":[{"field":"nudgeLastShown","value":"2026-12-01","hlc":"001765600000000.000000","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'nudgeLastShown';
        if v is distinct from '"2026-12-10"'::jsonb then raise exception 'nudgeLastShown: the later date did not win: %', v; end if;

        perform public.sync_push('{"fields":[{"field":"streak","value":{"streak":5,"lastStudied":"2026-12-10"},"hlc":"001765500000000.000001","device_id":"dev-a"}]}');
        perform public.sync_push('{"fields":[{"field":"streak","value":{"streak":9,"lastStudied":"2026-12-09"},"hlc":"001765600000000.000000","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'streak';
        if v->>'streak' is distinct from '5' then raise exception 'streak: an earlier lastStudied won: %', v; end if;
        perform public.sync_push('{"fields":[{"field":"streak","value":{"streak":6,"lastStudied":"2026-12-10"},"hlc":"001765500000000.000002","device_id":"dev-b"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'streak';
        if v->>'streak' is distinct from '6' then raise exception 'streak: on the same day the larger streak did not win: %', v; end if;
        perform public.sync_push('{"fields":[{"field":"streak","value":{"streak":1,"lastStudied":"2026-12-11"},"hlc":"001765500000000.000001","device_id":"dev-c"}]}');
        select value into v from public.progress_fields where user_id = user_a and field = 'streak';
        if v->>'streak' is distinct from '1' or v->>'lastStudied' is distinct from '2026-12-11' then
            raise exception 'streak: the later lastStudied did not win: %', v;
        end if;

        perform public.sync_push('{"fields":[
            {"field":"dailyProgress/dev-a","value":{"date":"2026-12-12","count":3},"hlc":"001765500000000.000001","device_id":"dev-a"},
            {"field":"dailyProgress/dev-b","value":{"date":"2026-12-12","count":4},"hlc":"001765500000000.000001","device_id":"dev-b"}]}');
        select coalesce(sum((value->>'count')::int), 0) into n from public.progress_fields
            where user_id = user_a and field like 'dailyProgress/%' and value->>'date' = '2026-12-12';
        if n <> 7 then raise exception 'dailyProgress: per-device counts should sum to 7, got %', n; end if;

        passed := passed + 1;
        report := report || E'\n  ok 9 quizBest / onboarded / nudgeLastShown / streak / dailyProgress';
    exception when others then
        report := report || E'\n  FAIL 9 special single values: ' || sqlerrm;
    end;

    -- 10. since_seq: a late event still arrives ------------------------------
    -- Device A answers at H 0017658..., device B later at 0017659...; B's
    -- event reaches the server first. Then A pushes an answer with an HLC
    -- between the two. B's cursor (a seq) has passed only what it received,
    -- so the late event still reaches it. (A since_hlc cursor at B's HLC
    -- would skip it for ever.)
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_c)::text, true);
        set local role authenticated;

        r := public.sync_push(jsonb_build_object('since_seq', 0, 'events', jsonb_build_array(
            jsonb_build_object('event_id', 'dev-a:001765800000000.000000', 'hlc', '001765800000000.000000', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":1}'::jsonb))));
        seq_a1 := (r->'events'->0->>'seq')::bigint;
        if jsonb_array_length(r->'events') <> 1 or seq_a1 is null then
            raise exception 'the pushed event did not come back with a seq: %', r->'events';
        end if;
        r := public.sync_push(jsonb_build_object('since_seq', 0, 'events', jsonb_build_array(
            jsonb_build_object('event_id', 'dev-b:001765900000000.000000', 'hlc', '001765900000000.000000', 'device_id', 'dev-b', 'ts', now(), 'payload', '{"n":2}'::jsonb))));
        seq_b1 := (select max((e->>'seq')::bigint) from jsonb_array_elements(r->'events') e);
        if jsonb_array_length(r->'events') <> 2 or seq_b1 <= seq_a1 then
            raise exception 'device B should get both events, in seq order: %', r->'events';
        end if;
        r := public.sync_push(jsonb_build_object('since_seq', seq_a1, 'events', jsonb_build_array(
            jsonb_build_object('event_id', 'dev-a:001765850000000.000000', 'hlc', '001765850000000.000000', 'device_id', 'dev-a', 'ts', now(), 'payload', '{"n":3}'::jsonb))));
        if jsonb_array_length(r->'events') <> 2 then
            raise exception 'device A should get B''s event and its own late one: %', r->'events';
        end if;
        r := public.sync_push(jsonb_build_object('since_seq', seq_b1));
        if jsonb_array_length(r->'events') <> 1
           or r->'events'->0->>'event_id' is distinct from 'dev-a:001765850000000.000000'
           or (r->'events'->0->>'seq')::bigint <= seq_b1 then
            raise exception 'the late event did not reach device B: %', r->'events';
        end if;
        if r->'events_more' is distinct from 'false'::jsonb or not (r ? 'snapshot') or r->'snapshot_stored' is distinct from 'null'::jsonb then
            raise exception 'the since_seq response is missing events_more, snapshot or snapshot_stored: %', r - 'fields' - 'set_items';
        end if;

        -- The M22.4 call: no since_seq, so no seq, events_more or snapshot_stored.
        r := public.sync_push('{"since_hlc":"001765850000000.000000"}');
        if (r ? 'events_more') or (r ? 'snapshot_stored')
           or exists (select 1 from jsonb_array_elements(r->'events') e where e ? 'seq')
           or jsonb_array_length(r->'events') <> 1
           or r->'events'->0->>'event_id' is distinct from 'dev-b:001765900000000.000000' then
            raise exception 'a call without since_seq no longer answers as before: %', r - 'fields' - 'set_items';
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 10 since_seq: a late event still arrives; the M22.4 call is unchanged';
    exception when others then
        report := report || E'\n  FAIL 10 since_seq: ' || sqlerrm;
    end;

    -- 11. since_seq paging --------------------------------------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_c)::text, true);
        set local role authenticated;

        r := public.sync_push('{"since_seq":0,"events_limit":2}');
        if jsonb_array_length(r->'events') <> 2 or r->'events_more' is distinct from 'true'::jsonb then
            raise exception 'expected 2 events and events_more = true, got % and %', jsonb_array_length(r->'events'), r->'events_more';
        end if;
        s1 := (r->'events'->1->>'seq')::bigint;
        r := public.sync_push(jsonb_build_object('since_seq', s1, 'events_limit', 2));
        if jsonb_array_length(r->'events') <> 1 or r->'events_more' is distinct from 'false'::jsonb
           or (r->'events'->0->>'seq')::bigint <= s1 then
            raise exception 'the second page is wrong: % (events_more %)', r->'events', r->'events_more';
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 11 since_seq paging: events_limit and events_more';
    exception when others then
        report := report || E'\n  FAIL 11 paging: ' || sqlerrm;
    end;

    -- 12. Snapshots: compare-and-set, body only when newer ------------------
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_d)::text, true);
        set local role authenticated;

        r := public.sync_push('{"since_seq":0,"snapshot":{"as_of_hlc":"001765500000000.000000","base_hlc":"001765400000000.000000","covers_seq":0,"body":{"n":0}}}');
        if r->'snapshot_stored' is distinct from 'false'::jsonb or r->'snapshot' is distinct from 'null'::jsonb then
            raise exception 'a snapshot built on one that doesn''t exist was stored: %', r - 'fields' - 'set_items';
        end if;
        r := public.sync_push('{"since_seq":0,"snapshot":{"as_of_hlc":"001765500000000.000000","base_hlc":null,"covers_seq":0,"body":{"n":1}}}');
        if r->'snapshot_stored' is distinct from 'true'::jsonb or r->'snapshot'->'body' is distinct from '{"n":1}'::jsonb
           or r->'snapshot'->'covers_seq' is distinct from '0'::jsonb then
            raise exception 'the first snapshot was not stored: %', r - 'fields' - 'set_items';
        end if;
        r := public.sync_push('{"since_seq":0,"snapshot":{"as_of_hlc":"001765600000000.000000","base_hlc":null,"covers_seq":0,"body":{"n":2}}}');
        if r->'snapshot_stored' is distinct from 'false'::jsonb then
            raise exception 'a snapshot built on no snapshot replaced the stored one';
        end if;
        r := public.sync_push('{"since_seq":0,"snapshot":{"as_of_hlc":"001765400000000.000000","base_hlc":"001765500000000.000000","covers_seq":0,"body":{"n":3}}}');
        if r->'snapshot_stored' is distinct from 'false'::jsonb then
            raise exception 'a snapshot older than its base was stored';
        end if;
        r := public.sync_push('{"since_seq":0,"snapshot":{"as_of_hlc":"001765700000000.000000","base_hlc":"001765500000000.000000","covers_seq":0,"body":{"n":4}}}');
        if r->'snapshot_stored' is distinct from 'true'::jsonb or r->'snapshot'->>'as_of_hlc' is distinct from '001765700000000.000000' then
            raise exception 'a snapshot built on the latest was refused: %', r - 'fields' - 'set_items';
        end if;
        r := public.sync_push('{"since_seq":0,"snapshot_hlc":"001765700000000.000000"}');
        if r->'snapshot' ? 'body' or r->'snapshot'->>'as_of_hlc' is distinct from '001765700000000.000000' or not (r->'snapshot' ? 'covers_seq') then
            raise exception 'an unchanged snapshot was sent again, or its header is wrong: %', r->'snapshot';
        end if;
        r := public.sync_push('{"since_seq":0,"snapshot_hlc":"001765500000000.000000"}');
        if r->'snapshot'->'body' is distinct from '{"n":4}'::jsonb then
            raise exception 'a newer snapshot came without its body: %', r->'snapshot';
        end if;
        select count(*) into n from public.progress_snapshots where user_id = user_d;
        if n <> 2 then raise exception 'expected 2 stored snapshots, found %', n; end if;

        passed := passed + 1;
        report := report || E'\n  ok 12 snapshots: compare-and-set on base_hlc; body only when newer';
    exception when others then
        report := report || E'\n  FAIL 12 snapshots: ' || sqlerrm;
    end;

    -- 13. Trimming by covers_seq --------------------------------------------
    -- O1 has a high HLC and the lowest seq; O2 a low HLC and a higher seq.
    -- A snapshot covering only O1's seq trims O1 (old, covered by seq) and
    -- keeps O2 (old, not covered), the opposite of what the HLC would say.
    total := total + 1;
    begin
        reset role;
        perform set_config('request.jwt.claims', json_build_object('sub', user_e)::text, true);
        set local role authenticated;

        r := public.sync_push(jsonb_build_object('since_seq', 0, 'events', jsonb_build_array(
            jsonb_build_object('event_id', 'o1', 'hlc', '001765990000000.000000', 'device_id', 'dev-a', 'ts', now() - interval '40 days', 'payload', '{}'::jsonb))));
        s1 := (r->'events'->0->>'seq')::bigint;
        perform public.sync_push(jsonb_build_object('since_seq', 0, 'events', jsonb_build_array(
            jsonb_build_object('event_id', 'o2', 'hlc', '001764000000000.000000', 'device_id', 'dev-b', 'ts', now() - interval '40 days', 'payload', '{}'::jsonb),
            jsonb_build_object('event_id', 'r1', 'hlc', '001765000000001.000000', 'device_id', 'dev-b', 'ts', now() - interval '5 days', 'payload', '{}'::jsonb))));
        r := public.sync_push(jsonb_build_object('since_seq', 0, 'snapshot', jsonb_build_object(
            'as_of_hlc', '001765000000000.000000', 'base_hlc', null, 'covers_seq', s1, 'body', '{}'::jsonb)));
        if r->'snapshot_stored' is distinct from 'true'::jsonb then raise exception 'the snapshot was not stored'; end if;
        if exists (select 1 from public.progress_events where user_id = user_e and event_id = 'o1') then
            raise exception 'an old event covered by covers_seq was not trimmed';
        end if;
        select count(*) into n from public.progress_events where user_id = user_e and event_id in ('o2', 'r1');
        if n <> 2 then
            raise exception 'an event not covered by covers_seq was trimmed (% of 2 left)', n;
        end if;
        -- The delete policy agrees: o2 is old and below the snapshot's HLC,
        -- but its seq isn't covered.
        delete from public.progress_events where user_id = user_e and event_id = 'o2';
        get diagnostics n = row_count;
        if n <> 0 then
            raise exception 'the delete policy allowed deleting an event covers_seq doesn''t cover';
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 13 trimming by covers_seq: old AND covered by seq';
    exception when others then
        report := report || E'\n  FAIL 13 trimming by covers_seq: ' || sqlerrm;
    end;

    -- 14. The per-learner lock ------------------------------------------------
    -- Checks 10 and 11 called sync_push as learner C in this transaction, so
    -- its transaction-level advisory lock is still held.
    total := total + 1;
    begin
        reset role;
        if not exists (
            select 1 from pg_locks
            where locktype = 'advisory' and pid = pg_backend_pid() and granted and objsubid = 2
              and classid::bigint = (hashtext('sync_push')::bigint + 4294967296) % 4294967296
              and objid::bigint = (hashtext(user_c::text)::bigint + 4294967296) % 4294967296) then
            raise exception 'sync_push did not take the per-learner advisory lock';
        end if;

        passed := passed + 1;
        report := report || E'\n  ok 14 sync_push holds the per-learner advisory lock';
    exception when others then
        report := report || E'\n  FAIL 14 per-learner lock: ' || sqlerrm;
    end;

    reset role;
    raise exception 'SYNC_PUSH_TEST % %/% (all changes rolled back)%',
        case when passed = total then 'PASS' else 'FAIL' end, passed, total, report;
end
$$;
