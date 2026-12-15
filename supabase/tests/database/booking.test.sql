begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

set local time zone 'UTC';
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';

-- Run the same insert as the current caller for each scenario.
create function pg_temp.book(teacher uuid, starts_at timestamptz, reason text default 'Study plan')
returns void language sql security invoker as $$
  insert into public.consultations (teacher_id, scheduled_at, first_name, last_name, reason)
  values (teacher, starts_at, 'Alex', 'Taylor', reason);
$$;

select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date - 1)$$,
  '23514', null, 'A new booking must be in the future'
);
select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20 + time '10:15')$$,
  '23514', null, 'Quarter-hour start rejected'
);
select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20 + time '10:00:00.001')$$,
  '23514', null, 'Fractional seconds cannot bypass alignment'
);
select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20, E' \t')$$,
  '23514', null, 'Whitespace-only reasons rejected'
);
select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000099', current_date + 20)$$,
  '23503', null, 'Teacher must exist'
);

select lives_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20)$$,
  'A student can book an open slot'
);
select ok(
  (select status = 'scheduled' and student_id = auth.uid() from public.consultations
   where scheduled_at = current_date + 20),
  'The database supplies status and ownership'
);
select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000002', current_date + 20)$$,
  '23505', null, 'One student cannot book two teachers at once'
);
select lives_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20 + time '00:30')$$,
  'The next half-hour is available'
);

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
select throws_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20)$$,
  '23505', null, 'Two students cannot reserve the same teacher at once'
);
select lives_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000002', current_date + 20)$$,
  'Two students can reserve different teachers at once'
);

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
select throws_ok(
  $$update public.consultations set scheduled_at = current_date + 20
    where scheduled_at = current_date + 20 + time '00:30'$$,
  '23505', null, 'Conflicting reschedule rejected'
);
select ok(
  exists(select from public.consultations where scheduled_at = current_date + 20 + time '00:30'),
  'A failed reschedule keeps the original slot'
);
update public.consultations set status = 'cancelled' where scheduled_at = current_date + 20;
select lives_ok(
  $$select pg_temp.book('20000000-0000-4000-8000-000000000001', current_date + 20)$$,
  'Cancellation frees the slot for both student and teacher'
);

select * from finish();
rollback;
