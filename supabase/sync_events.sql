-- ============================================================================
-- M22.5 — event cursor, snapshot coverage, one sync at a time per learner
-- (m22_implementation_scope.md §7.0).
--
-- Apply after sync.sql, as migration `m22_5_event_cursor`. Additive: a client
-- that sends no `since_seq` (M22.4) gets exactly sync.sql's behaviour.
--
-- What it changes:
--   - sync_push() takes a per-learner transaction lock first, so one learner's
--     calls run one at a time. Without it, two calls at once could both read a
--     field's old row, and the second update would overwrite the first merge.
--   - progress_events.seq: an identity column. Under the lock, a learner's
--     events get their seq in commit order, so `seq > since_seq` reaches every
--     event a device hasn't had, however old its HLC. (`hlc > since_hlc`
--     can't: an event's HLC is set when the learner answers, not when it
--     arrives, so a late event falls below cursors that already passed it.)
--   - progress_snapshots.covers_seq: every event with seq <= covers_seq is
--     folded into the snapshot. When the latest snapshot has it, trimming
--     uses it instead of the HLC. sync_push runs as the caller, so the RLS
--     delete policy on progress_events is replaced to allow exactly that.
--   - A snapshot sent with `base_hlc` is stored only if it builds on the latest
--     stored snapshot (compare-and-set), so two devices can't overwrite each
--     other's snapshot.
--
-- sync_push(p), with `since_seq` (a number) in p:
--   in:  fields, set_items, events (as before); snapshot {as_of_hlc, body,
--        covers_seq, base_hlc}; since_seq; events_limit (1..5000, default
--        1000); snapshot_hlc (the as_of_hlc of the snapshot the client has).
--   out: fields, set_items (as before);
--        events: seq > since_seq, in seq order, at most events_limit, each
--          {seq, event_id, hlc, device_id, ts, payload};
--        events_more: true when more events are waiting;
--        snapshot: the latest {as_of_hlc, covers_seq, body}, with body only
--          when as_of_hlc is later than snapshot_hlc; null when there is none;
--        snapshot_stored: whether a snapshot sent in this call was stored
--          (null when none was sent).
--
-- Tested by testing/sync_push_test.sql, checks 10–14 (rolls back).
-- ============================================================================

alter table public.progress_events
    add column seq bigint generated always as identity;

create index progress_events_user_seq_idx on public.progress_events (user_id, seq);

alter table public.progress_snapshots
    add column covers_seq bigint check (covers_seq is null or covers_seq >= 0);

comment on column public.progress_events.seq is
    'Arrival order (M22.5). Per learner, commit order, because sync_push holds a per-learner lock.';
comment on column public.progress_snapshots.covers_seq is
    'Every event of this learner with seq <= covers_seq is folded into the snapshot (M22.5).';

-- Trimming as sync_push does it: older than 30 days and covered by the latest
-- snapshot, by covers_seq when it has one, else by HLC (sync.sql's rule).
drop policy "progress_events_trim_covered" on public.progress_events;
create policy "progress_events_trim_covered" on public.progress_events
    for delete using (
        auth.uid() = user_id
        and ts < now() - interval '30 days'
        and exists (
            select 1 from (
                select s.as_of_hlc, s.covers_seq from public.progress_snapshots s
                where s.user_id = auth.uid()
                order by s.as_of_hlc desc
                limit 1
            ) latest
            where case when latest.covers_seq is not null
                       then progress_events.seq <= latest.covers_seq
                       else progress_events.hlc <= latest.as_of_hlc end
        )
    );

create or replace function public.sync_push(p jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
    uid uuid := auth.uid();
    inc jsonb;
    cur public.progress_fields%rowtype;
    fname text;
    ival jsonb;
    ihlc text;
    idev text;
    nv jsonb;
    nhlc text;
    ndev text;
    incoming_wins boolean;
    latest_snap_hlc text;
    latest_covers bigint;
    since text := coalesce(p->>'since_hlc', '');
    cutoff text;
    -- coalesce: with no since_seq, jsonb_typeof() is null, and so would the
    -- comparison be, which `if not seq_mode` treats as seq mode.
    seq_mode boolean := coalesce(jsonb_typeof(p->'since_seq') = 'number', false);
    since_s bigint;
    lim int;
    snap jsonb := p->'snapshot';
    stored boolean := null;
    known_snap text := coalesce(p->>'snapshot_hlc', '');
    page jsonb;
    last_seq bigint;
begin
    if uid is null then
        raise exception 'sync_push requires an authenticated user' using errcode = '42501';
    end if;

    -- One learner's calls run one at a time (released at commit).
    perform pg_advisory_xact_lock(hashtext('sync_push'), hashtext(uid::text));

    for inc in select value from jsonb_array_elements(coalesce(p->'fields', '[]'::jsonb)) loop
        fname := inc->>'field';
        ival := inc->'value';
        ihlc := inc->>'hlc';
        idev := inc->>'device_id';

        select * into cur from public.progress_fields
            where user_id = uid and field = fname;

        if not found then
            insert into public.progress_fields (user_id, field, value, hlc, device_id)
            values (uid, fname, ival, ihlc, idev);
            continue;
        end if;

        if fname = 'quizBest' then
            nv := case when (ival #>> '{}')::numeric > (cur.value #>> '{}')::numeric
                       then ival else cur.value end;
            nhlc := greatest(ihlc, cur.hlc);
            ndev := case when ihlc >= cur.hlc then idev else cur.device_id end;

        elsif fname = 'onboarded' then
            nv := to_jsonb(((cur.value #>> '{}')::boolean) or ((ival #>> '{}')::boolean));
            nhlc := greatest(ihlc, cur.hlc);
            ndev := case when ihlc >= cur.hlc then idev else cur.device_id end;

        elsif fname = 'nudgeLastShown' then
            nv := case when (ival #>> '{}') > (cur.value #>> '{}') then ival else cur.value end;
            nhlc := greatest(ihlc, cur.hlc);
            ndev := case when ihlc >= cur.hlc then idev else cur.device_id end;

        elsif fname = 'streak' then
            incoming_wins := (ival->>'lastStudied') > (cur.value->>'lastStudied')
                or ((ival->>'lastStudied') = (cur.value->>'lastStudied')
                    and (ival->>'streak')::int > (cur.value->>'streak')::int);
            nv := case when incoming_wins then ival else cur.value end;
            nhlc := greatest(ihlc, cur.hlc);
            ndev := case when incoming_wins then idev else cur.device_id end;

        else
            incoming_wins := ihlc > cur.hlc or (ihlc = cur.hlc and idev > cur.device_id);
            nv := case when incoming_wins then ival else cur.value end;
            nhlc := case when incoming_wins then ihlc else cur.hlc end;
            ndev := case when incoming_wins then idev else cur.device_id end;
        end if;

        update public.progress_fields
            set value = nv, hlc = nhlc, device_id = ndev, updated_at = now()
            where user_id = uid and field = fname;
    end loop;

    for inc in select value from jsonb_array_elements(coalesce(p->'set_items', '[]'::jsonb)) loop
        if inc->>'set' in ('practiceLessonsCompleted', 'objectsIntroduced', 'nudgesDismissed') then
            insert into public.progress_set_items (user_id, set_name, item_id, present, hlc, device_id)
            values (uid, inc->>'set', inc->>'item', true, inc->>'hlc', inc->>'device_id')
            on conflict (user_id, set_name, item_id) do nothing;
        else
            insert into public.progress_set_items (user_id, set_name, item_id, present, hlc, device_id)
            values (uid, inc->>'set', inc->>'item', (inc->>'present')::boolean, inc->>'hlc', inc->>'device_id')
            on conflict (user_id, set_name, item_id) do update
                set present = excluded.present,
                    hlc = excluded.hlc,
                    device_id = excluded.device_id
                where excluded.hlc > progress_set_items.hlc
                   or (excluded.hlc = progress_set_items.hlc
                       and excluded.device_id > progress_set_items.device_id);
        end if;
    end loop;

    insert into public.progress_events (user_id, event_id, hlc, device_id, ts, payload)
    select uid, e->>'event_id', e->>'hlc', e->>'device_id', (e->>'ts')::timestamptz, e->'payload'
    from jsonb_array_elements(coalesce(p->'events', '[]'::jsonb)) as e
    order by e->>'hlc', e->>'event_id'
    on conflict (user_id, event_id) do nothing;

    if jsonb_typeof(snap) = 'object' then
        select as_of_hlc into latest_snap_hlc
            from public.progress_snapshots where user_id = uid
            order by as_of_hlc desc limit 1;
        -- With base_hlc, store only on top of the latest stored snapshot.
        if snap ? 'base_hlc' and (
               latest_snap_hlc is distinct from (snap->>'base_hlc')
               or (latest_snap_hlc is not null and (snap->>'as_of_hlc') <= latest_snap_hlc)) then
            stored := false;
        else
            insert into public.progress_snapshots (user_id, as_of_hlc, body, covers_seq)
            values (uid, snap->>'as_of_hlc', snap->'body',
                    case when jsonb_typeof(snap->'covers_seq') = 'number'
                         then (snap->>'covers_seq')::bigint end);
            stored := true;
        end if;
    end if;

    select as_of_hlc, covers_seq into latest_snap_hlc, latest_covers
        from public.progress_snapshots where user_id = uid
        order by as_of_hlc desc limit 1;
    if latest_covers is not null then
        delete from public.progress_events
            where user_id = uid
              and ts < now() - interval '30 days'
              and seq <= latest_covers;
    elsif latest_snap_hlc is not null then
        delete from public.progress_events
            where user_id = uid
              and ts < now() - interval '30 days'
              and hlc <= latest_snap_hlc;
    end if;

    if not seq_mode then
        -- sync.sql's response, unchanged (M22.4 clients).
        cutoff := greatest(since, coalesce(latest_snap_hlc, ''));
        return jsonb_build_object(
            'fields', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'field', field, 'value', value, 'hlc', hlc, 'device_id', device_id))
                from public.progress_fields where user_id = uid
            ), '[]'::jsonb),
            'set_items', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'set', set_name, 'item', item_id, 'present', present,
                    'hlc', hlc, 'device_id', device_id))
                from public.progress_set_items where user_id = uid
            ), '[]'::jsonb),
            'events', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'event_id', event_id, 'hlc', hlc, 'device_id', device_id,
                    'ts', ts, 'payload', payload) order by hlc)
                from public.progress_events
                where user_id = uid and hlc > cutoff
            ), '[]'::jsonb),
            'snapshot', (
                select jsonb_build_object('as_of_hlc', as_of_hlc, 'body', body)
                from public.progress_snapshots where user_id = uid
                order by as_of_hlc desc limit 1
            )
        );
    end if;

    since_s := greatest((p->>'since_seq')::numeric, 0)::bigint;
    lim := least(greatest(coalesce(case when jsonb_typeof(p->'events_limit') = 'number'
                                        then (p->>'events_limit')::numeric end, 1000), 1), 5000)::int;

    select coalesce(jsonb_agg(jsonb_build_object(
               'seq', seq, 'event_id', event_id, 'hlc', hlc, 'device_id', device_id,
               'ts', ts, 'payload', payload) order by seq), '[]'::jsonb),
           max(seq)
        into page, last_seq
        from (
            select seq, event_id, hlc, device_id, ts, payload
            from public.progress_events
            where user_id = uid and seq > since_s
            order by seq
            limit lim
        ) e;

    return jsonb_build_object(
        'fields', coalesce((
            select jsonb_agg(jsonb_build_object(
                'field', field, 'value', value, 'hlc', hlc, 'device_id', device_id))
            from public.progress_fields where user_id = uid
        ), '[]'::jsonb),
        'set_items', coalesce((
            select jsonb_agg(jsonb_build_object(
                'set', set_name, 'item', item_id, 'present', present,
                'hlc', hlc, 'device_id', device_id))
            from public.progress_set_items where user_id = uid
        ), '[]'::jsonb),
        'events', page,
        'events_more', last_seq is not null and exists (
            select 1 from public.progress_events where user_id = uid and seq > last_seq),
        'snapshot', (
            select case when as_of_hlc > known_snap
                        then jsonb_build_object('as_of_hlc', as_of_hlc, 'covers_seq', covers_seq, 'body', body)
                        else jsonb_build_object('as_of_hlc', as_of_hlc, 'covers_seq', covers_seq) end
            from public.progress_snapshots where user_id = uid
            order by as_of_hlc desc limit 1
        ),
        'snapshot_stored', stored
    );
end;
$$;
