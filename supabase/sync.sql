-- ============================================================================
-- M22.1 — sync storage and the sync_push() merge function.
--
-- Applied to the live project as migration
-- `m22_1_sync_storage_and_sync_push` (version 20261212195950). Apply after
-- schema.sql. The merge rules are m22_student_accounts_scope.md §4.1:
--   - single values: higher HLC wins, ties by the larger device_id;
--     quizBest / onboarded / nudgeLastShown / streak have their own rules;
--   - lessonsCompleted, mastered: per-item clock, removes kept as tombstones;
--   - practiceLessonsCompleted, objectsIntroduced, nudgesDismissed: add-only;
--   - events: union by event_id;
--   - events older than 30 days are trimmed once a snapshot covers them.
--
-- What the client must match:
--   - HLCs are text, `<15-digit ms>.<6-digit counter>` (fixed width, so
--     string order is clock order).
--   - `streak` is stored as {streak, lastStudied}, with lastStudied an ISO
--     date (YYYY-MM-DD) so it sorts as text.
--   - dailyProgress is stored per device as the field `dailyProgress/<deviceId>`.
--
-- Tested by testing/sync_push_test.sql.
--
-- M22.5's sync_events.sql, applied after this file, replaces sync_push() with
-- a version that adds an event cursor (seq), paging, compare-and-set
-- snapshots and trimming by covers_seq. A call without since_seq gets the
-- response described here.
-- ============================================================================

create table public.progress_fields (
    user_id uuid not null references auth.users (id) on delete cascade,
    field text not null check (length(field) between 1 and 200),
    value jsonb not null,
    hlc text not null check (hlc ~ '^[0-9]{15}\.[0-9]{6}$'),
    device_id text not null check (length(device_id) between 1 and 200),
    updated_at timestamptz not null default now(),
    primary key (user_id, field)
);

create table public.progress_set_items (
    user_id uuid not null references auth.users (id) on delete cascade,
    set_name text not null check (set_name in (
        'lessonsCompleted', 'mastered',
        'practiceLessonsCompleted', 'objectsIntroduced', 'nudgesDismissed'
    )),
    item_id text not null check (length(item_id) between 1 and 300),
    present boolean not null,
    hlc text not null check (hlc ~ '^[0-9]{15}\.[0-9]{6}$'),
    device_id text not null check (length(device_id) between 1 and 200),
    primary key (user_id, set_name, item_id)
);

create table public.progress_events (
    user_id uuid not null references auth.users (id) on delete cascade,
    event_id text not null check (length(event_id) between 1 and 400),
    hlc text not null check (hlc ~ '^[0-9]{15}\.[0-9]{6}$'),
    device_id text not null check (length(device_id) between 1 and 200),
    ts timestamptz not null,
    payload jsonb not null,
    created_at timestamptz not null default now(),
    primary key (user_id, event_id)
);

create index progress_events_user_hlc_idx on public.progress_events (user_id, hlc);

create table public.progress_snapshots (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    as_of_hlc text not null check (as_of_hlc ~ '^[0-9]{15}\.[0-9]{6}$'),
    body jsonb not null,
    created_at timestamptz not null default now()
);

create index progress_snapshots_user_hlc_idx on public.progress_snapshots (user_id, as_of_hlc desc);

comment on table public.progress_events is
    'Append-only. Trimmed only when older than 30 days AND covered by a snapshot (RLS delete policy below).';

alter table public.progress_fields enable row level security;
alter table public.progress_set_items enable row level security;
alter table public.progress_events enable row level security;
alter table public.progress_snapshots enable row level security;

create policy "progress_fields_select_own" on public.progress_fields
    for select using (auth.uid() = user_id);
create policy "progress_fields_insert_own" on public.progress_fields
    for insert with check (auth.uid() = user_id);
create policy "progress_fields_update_own" on public.progress_fields
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "progress_set_items_select_own" on public.progress_set_items
    for select using (auth.uid() = user_id);
create policy "progress_set_items_insert_own" on public.progress_set_items
    for insert with check (auth.uid() = user_id);
create policy "progress_set_items_update_own" on public.progress_set_items
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "progress_events_select_own" on public.progress_events
    for select using (auth.uid() = user_id);
create policy "progress_events_insert_own" on public.progress_events
    for insert with check (auth.uid() = user_id);
create policy "progress_events_trim_covered" on public.progress_events
    for delete using (
        auth.uid() = user_id
        and ts < now() - interval '30 days'
        and hlc <= (
            select max(s.as_of_hlc) from public.progress_snapshots s
            where s.user_id = auth.uid()
        )
    );

create policy "progress_snapshots_select_own" on public.progress_snapshots
    for select using (auth.uid() = user_id);
create policy "progress_snapshots_insert_own" on public.progress_snapshots
    for insert with check (auth.uid() = user_id);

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
    since text := coalesce(p->>'since_hlc', '');
    cutoff text;
begin
    if uid is null then
        raise exception 'sync_push requires an authenticated user' using errcode = '42501';
    end if;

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
    on conflict (user_id, event_id) do nothing;

    if jsonb_typeof(p->'snapshot') = 'object' then
        insert into public.progress_snapshots (user_id, as_of_hlc, body)
        values (uid, p->'snapshot'->>'as_of_hlc', p->'snapshot'->'body');
    end if;

    select max(as_of_hlc) into latest_snap_hlc
        from public.progress_snapshots where user_id = uid;
    if latest_snap_hlc is not null then
        delete from public.progress_events
            where user_id = uid
              and ts < now() - interval '30 days'
              and hlc <= latest_snap_hlc;
    end if;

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
end;
$$;
