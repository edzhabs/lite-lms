-- Disposable local fixtures only. Never load these accounts into a hosted project.
begin;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated',
  email, extensions.crypt(password, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('10000000-0000-4000-8000-000000000001'::uuid, 'student1@example.com', 'LocalDemo-123!'),
  ('10000000-0000-4000-8000-000000000002'::uuid, 'student2@example.com', 'LocalDemo-123!'),
  ('10000000-0000-4000-8000-000000000003'::uuid, 'admin@example.com', '12345678')
) as accounts(id, email, password);

insert into auth.identities (user_id, provider_id, provider, identity_data, created_at, updated_at)
select id, id::text, 'email',
       jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now()
from auth.users
where email in ('student1@example.com', 'student2@example.com', 'admin@example.com');

update public.profiles set role = 'admin' where id = '10000000-0000-4000-8000-000000000003';

insert into public.teachers (id, first_name, last_name) values
  ('20000000-0000-4000-8000-000000000001', 'Sarah', 'Mitchell'),
  ('20000000-0000-4000-8000-000000000002', 'James', 'Wilson'),
  ('20000000-0000-4000-8000-000000000003', 'Emily', 'Chen'),
  ('20000000-0000-4000-8000-000000000004', 'Daniel', 'Roberts');

-- Allow historical fixtures inside this transaction only. Keep all constraints active.
alter table public.consultations disable trigger enforce_consultation_rules;

with fixtures(student, teacher, reason, start_offset, status) as (
  values
    (1, 1, 'Review my essay outline',       interval '1 day',    'scheduled'),
    (1, 2, 'Discuss the practice exam',     interval '3 days',   'scheduled'),
    (1, 3, 'Review assignment feedback',    interval '-1 day',   'scheduled'),
    (1, 4, 'Plan next semester',            interval '-3 days',  'completed'),
    (1, 1, 'Check my project proposal',     interval '-2 days',  'cancelled'),
    (2, 2, 'Discuss research methods',      interval '1 day',    'scheduled'),
    (2, 3, 'Review the assessment rubric',  interval '-2 days',  'scheduled'),
    (2, 1, 'Go over the reading list',      interval '-4 days',  'completed')
), bookings as (
  select *, date_bin('30 minutes', now(), timestamptz 'epoch') + start_offset as starts_at
  from fixtures
)
insert into public.consultations (
  student_id, teacher_id, first_name, last_name, reason, scheduled_at, status,
  created_at, updated_at, completed_at, cancelled_at
)
select
  ('10000000-0000-4000-8000-00000000000' || student)::uuid,
  ('20000000-0000-4000-8000-00000000000' || teacher)::uuid,
  case student when 1 then 'Alex' else 'Sam' end,
  case student when 1 then 'Taylor' else 'Lee' end,
  reason, starts_at, status::public.consultation_status,
  now() - interval '7 days',
  case status
    when 'completed' then starts_at + interval '30 minutes'
    when 'cancelled' then starts_at - interval '1 hour'
    else now() - interval '7 days'
  end,
  case when status = 'completed' then starts_at + interval '30 minutes' end,
  case when status = 'cancelled' then starts_at - interval '1 hour' end
from bookings;

alter table public.consultations enable trigger enforce_consultation_rules;
commit;
