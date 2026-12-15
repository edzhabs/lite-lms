begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

set local time zone 'UTC';
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';

select throws_ok(
  $$select * from public.get_available_slots(null, current_date, 'UTC')$$,
  'P0002', null, 'Unknown teacher rejected'
);
select throws_ok(
  $$select * from public.get_available_slots('20000000-0000-4000-8000-000000000001', current_date, 'Unknown/Zone')$$,
  '22023', null, 'Unknown timezone rejected'
);
select throws_ok(
  $$select * from public.get_available_slots('20000000-0000-4000-8000-000000000001', null, 'UTC')$$,
  '22023', null, 'Date is required'
);
select is_empty(
  $$select * from public.get_available_slots('20000000-0000-4000-8000-000000000001', current_date - 1, 'UTC')$$,
  'No past slots are offered'
);

-- Choose an upcoming Sunday well beyond the seeded bookings.
create temp view sunday_slots with (security_invoker = true) as
  select * from public.get_available_slots(
    '20000000-0000-4000-8000-000000000001', date_trunc('week', now())::date + 41, 'UTC'
  );

select is((select count(*) from sunday_slots), 48::bigint, 'Every half hour on Sunday is bookable');
select is((select max(scheduled_at)::time from sunday_slots), time '23:30', 'Late slots are included');
select is(
  (select array_agg(key) from (select * from sunday_slots limit 1) s, jsonb_object_keys(to_jsonb(s)) key),
  array['scheduled_at'], 'Only the start instant is returned'
);

insert into public.consultations (teacher_id, first_name, last_name, reason, scheduled_at)
values ('20000000-0000-4000-8000-000000000001', 'Alex', 'Taylor', 'Review',
        date_trunc('week', now()) + interval '41 days 10 hours');

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
insert into public.consultations (teacher_id, first_name, last_name, reason, scheduled_at)
values ('20000000-0000-4000-8000-000000000002', 'Sam', 'Lee', 'Review',
        date_trunc('week', now()) + interval '41 days 11 hours');

select is_empty(
  $$select from sunday_slots where scheduled_at::time in ('10:00', '11:00')$$,
  'Exclude both the teacher reservation and the student reservation with a different teacher'
);
select is((select count(*) from sunday_slots), 46::bigint, 'Other slots are still available');

create function pg_temp.first_sunday(month_number integer)
returns date language sql security invoker as $$
  with month_start as (
    select make_date(extract(year from current_date)::int + 1, month_number, 1) as first_day
  )
  select first_day + (7 - extract(dow from first_day)::int) % 7 from month_start;
$$;

create function pg_temp.slot_count(day date, zone text)
returns bigint language sql security invoker as $$
  select count(*) from public.get_available_slots('20000000-0000-4000-8000-000000000001', day, zone);
$$;
select is(pg_temp.slot_count(pg_temp.first_sunday(4), 'Australia/Sydney'), 50::bigint,
          'Fall back yields 25 hours');
select is(pg_temp.slot_count(pg_temp.first_sunday(10), 'Australia/Sydney'), 46::bigint,
          'Spring forward yields 23 hours');
select is(pg_temp.slot_count(pg_temp.first_sunday(11), 'America/Havana'), 50::bigint,
          'Both occurrences of a repeated local midnight are included');
select is(pg_temp.slot_count(pg_temp.first_sunday(11) - 1, 'America/Havana'), 48::bigint,
          'A repeated midnight does not leak into the previous day');

select ok(
  (select count(*) = 48 and bool_and(
    (scheduled_at at time zone 'Asia/Kathmandu')::date = current_date + 50
    and extract(minute from scheduled_at) in (0, 30)
  ) from public.get_available_slots('20000000-0000-4000-8000-000000000001',
                                    current_date + 50, 'Asia/Kathmandu')),
  'Quarter-hour timezone offsets preserve both the requested local date and UTC grid'
);

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000003';
select throws_ok(
  $$select * from public.get_available_slots('20000000-0000-4000-8000-000000000001', current_date, 'UTC')$$,
  '42501', null, 'Only students can request available slots'
);

select * from finish();
rollback;
