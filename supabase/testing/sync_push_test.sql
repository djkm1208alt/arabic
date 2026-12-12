-- ============================================================================
-- sync_push() test: 9 checks against the M22.1 merge rules in ../sync.sql
-- (m22_student_accounts_scope.md §4.1).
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
--
-- Run it as `postgres` on a database with schema.sql and sync.sql applied:
-- the live project (SQL editor or `psql`), or a local Postgres with
-- mock_auth.sql applied first.
--
-- The script is one DO block that ALWAYS ends by raising an exception, so
-- everything it wrote is rolled back, including its two auth.users rows. It
-- is safe to run against the live project. Read the result from the error
-- message:
--     SYNC_PUSH_TEST PASS 9/9 (all changes rolled back)
--     SYNC_PUSH_TEST FAIL 7/9 ... with a FAIL line for each failed check
--
-- HLCs used (fixed width, so string order is clock order):
--     H1 = 001765500000000.000001   H2 = 001765500000000.000002
--     H3 = 001765600000000.000000   snapshot = 001765550000000.000000
-- ============================================================================
do $$
declare
    user_a uuid := gen_random_uuid();
    user_b uuid := gen_random_uuid();
    r jsonb;
    v jsonb;
    n int;
    passed int := 0;
    total int := 0;
    report text := '';
begin
    insert into auth.users (id, email) values
        (user_a, 'sync-push-test-a@example.invalid'),
        (user_b, 'sync-push-test-b@example.invalid');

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

    reset role;
    raise exception 'SYNC_PUSH_TEST % %/% (all changes rolled back)%',
        case when passed = total then 'PASS' else 'FAIL' end, passed, total, report;
end
$$;
