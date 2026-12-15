begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

set local time zone 'UTC';

-- Isolate the real update trigger from the UTC grid. Each test creates and
-- completes a row within one statement, so both use the same statement clock.
create temp table boundary_booking as select * from public.consultations with no data;
create trigger check_completion_time
before update on boundary_booking
for each row execute function private.enforce_consultation_rules();

create function pg_temp.complete_after(elapsed interval)
returns boolean language plpgsql as $$
begin
  insert into boundary_booking (status, scheduled_at)
  values ('scheduled', statement_timestamp() - elapsed);
  update boundary_booking set status = 'completed';
  return (select completed_at = scheduled_at + interval '30 minutes' from boundary_booking);
end;
$$;

select throws_ok(
  $$select pg_temp.complete_after(interval '29 minutes 59.999999 seconds')$$,
  'P0001', 'The consultation has not ended', 'Reject completion just before the end'
);
select ok(pg_temp.complete_after(interval '30 minutes'), 'Allow completion at the exact end');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';

insert into public.consultations (teacher_id, first_name, last_name, reason, scheduled_at)
values ('20000000-0000-4000-8000-000000000004', 'Alex', 'Taylor', 'Lifecycle test', current_date + 30);

select throws_ok(
  $$update public.consultations set status = 'completed' where reason = 'Lifecycle test'$$,
  'P0001', null, 'Cannot complete before the end of the slot'
);
select throws_ok(
  $$update public.consultations set scheduled_at = current_date - 1 where reason = 'Lifecycle test'$$,
  '23514', null, 'Cannot reschedule into the past'
);
select throws_ok(
  $$update public.consultations set scheduled_at = current_date + 31, status = 'cancelled'
    where reason = 'Lifecycle test'$$,
  'P0001', null, 'A single update cannot reschedule and cancel'
);
select throws_ok(
  $$update public.consultations set completed_at = now() where reason = 'Lifecycle test'$$,
  '42501', null, 'Clients cannot set lifecycle timestamps'
);

update public.consultations set scheduled_at = current_date + 31 where reason = 'Lifecycle test';
select is(
  (select scheduled_at from public.consultations where reason = 'Lifecycle test'),
  (current_date + 31)::timestamptz, 'A valid reschedule changes the start'
);

update public.consultations set status = 'cancelled' where reason = 'Lifecycle test';
select ok(
  (select status = 'cancelled' and cancelled_at = updated_at and completed_at is null
   from public.consultations where reason = 'Lifecycle test'),
  'Cancelled entries remain visible with a cancellation time'
);
select throws_ok(
  $$update public.consultations set status = 'scheduled' where reason = 'Lifecycle test'$$,
  'P0001', null, 'Cancellation is final'
);
select throws_ok(
  $$update public.consultations set scheduled_at = current_date + 32 where reason = 'Lifecycle test'$$,
  'P0001', null, 'Cancelled bookings cannot be moved'
);

-- The local seed includes an elapsed booking that is still incomplete.
select is(
  (select status::text from public.consultations where reason = 'Review assignment feedback'),
  'scheduled', 'Passing the end time does not automatically complete a booking'
);
update public.consultations set status = 'completed' where reason = 'Review assignment feedback';
select ok(
  (select status = 'completed' and completed_at = updated_at and cancelled_at is null
   from public.consultations where reason = 'Review assignment feedback'),
  'Completion is timestamped by the database'
);
select throws_ok(
  $$update public.consultations set scheduled_at = current_date + 33
    where reason = 'Review assignment feedback'$$,
  'P0001', null, 'Completed entries must be reopened before moving'
);
select throws_ok(
  $$update public.consultations set status = 'cancelled' where reason = 'Review assignment feedback'$$,
  'P0001', null, 'Completed entries must be reopened before cancellation'
);
update public.consultations set status = 'scheduled' where reason = 'Review assignment feedback';
select ok(
  (select status = 'scheduled' and completed_at is null and scheduled_at < now()
   from public.consultations where reason = 'Review assignment feedback'),
  'Reopening an elapsed booking clears completion and keeps its past start'
);
select lives_ok(
  $$update public.consultations set scheduled_at = current_date + 33
    where reason = 'Review assignment feedback'$$,
  'A reopened booking can be rescheduled'
);

select * from finish();
rollback;
