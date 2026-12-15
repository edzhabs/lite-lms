begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Use a real signup trigger, including malicious user-editable metadata.
insert into auth.users (id, raw_user_meta_data)
values ('30000000-0000-4000-8000-000000000001', '{"role":"admin"}');

select is(
  (select role::text from public.profiles where id = '30000000-0000-4000-8000-000000000001'),
  'student', 'A new profile ignores signup role metadata'
);

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'Anonymous profile read denied');
select throws_ok('select * from public.teachers', '42501', null, 'Anonymous teacher read denied');
select throws_ok('select * from public.consultations', '42501', null, 'Anonymous booking read denied');
select throws_ok(
  $$select * from public.get_available_slots(null, current_date, 'UTC')$$,
  '42501', null, 'Anonymous availability denied'
);

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';

select is((select count(*) from public.profiles), 1::bigint, 'Only one profile is visible');
select is((select id from public.profiles), auth.uid(), 'The visible profile belongs to the caller');
select throws_ok(
  $$update public.profiles set role = 'admin'$$,
  '42501', null, 'Students cannot assign roles'
);
select ok(exists(select from public.teachers), 'Students can select a teacher');
select throws_ok(
  $$update public.teachers set first_name = 'Other'$$,
  '42501', null, 'Teacher records are read-only'
);
select ok(
  (select bool_and(student_id = auth.uid()) from public.consultations),
  'Student one can only read their own bookings'
);
select throws_ok(
  $$insert into public.consultations (student_id, teacher_id, first_name, last_name, reason, scheduled_at)
    values ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001',
            'Test', 'Student', 'Review', current_date + 20)$$,
  '42501', null, 'Cannot book on behalf of another student'
);
select throws_ok(
  $$update public.consultations set student_id = '10000000-0000-4000-8000-000000000002'$$,
  '42501', null, 'Ownership is immutable'
);
select throws_ok(
  $$update public.consultations set teacher_id = '20000000-0000-4000-8000-000000000002'$$,
  '42501', null, 'Changing the teacher is denied'
);
select throws_ok(
  $$update public.consultations set reason = 'Changed'$$,
  '42501', null, 'Changing the reason is denied'
);
select throws_ok('delete from public.consultations', '42501', null, 'Deletion is denied');

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
select ok(
  (select bool_and(student_id = auth.uid()) from public.consultations),
  'Student two can only read their own bookings'
);
with changed as (
  update public.consultations set status = 'cancelled'
  where student_id = '10000000-0000-4000-8000-000000000001' returning id
)
select is((select count(*) from changed), 0::bigint, 'Cross-student update affects no rows');

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000003';
select is(
  (select count(distinct student_id) from public.consultations
   where student_id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002')),
  2::bigint, 'Admin sees both students'
);
with changed as (
  update public.consultations set status = 'cancelled' where status = 'scheduled' returning id
)
select is((select count(*) from changed), 0::bigint, 'Admin cannot update bookings');
select throws_ok(
  $$insert into public.consultations (teacher_id, first_name, last_name, reason, scheduled_at)
    values ('20000000-0000-4000-8000-000000000001', 'Test', 'Admin', 'Review', current_date + 20)$$,
  '42501', null, 'Admin cannot create a booking'
);

select * from finish();
rollback;
