-- Remove table-wide privileges before granting individual writable columns.
revoke all on public.profiles, public.teachers, public.consultations
  from public, anon, authenticated;

grant select on public.profiles, public.teachers, public.consultations to authenticated;
grant insert (teacher_id, first_name, last_name, reason, scheduled_at),
      update (scheduled_at, status)
  on public.consultations to authenticated;

create policy read_own_profile on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy read_teachers on public.teachers
  for select to authenticated using (true);

-- The caller can only see their own profile. A missing profile grants no access.
create policy read_consultations on public.consultations
  for select to authenticated
  using (
    student_id = (select auth.uid())
    or (select role from public.profiles where id = auth.uid()) = 'admin'
  );

create policy book_consultations on public.consultations
  for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and (select role from public.profiles where id = auth.uid()) = 'student'
  );

create policy manage_own_consultations on public.consultations
  for update to authenticated
  using (
    student_id = (select auth.uid())
    and (select role from public.profiles where id = auth.uid()) = 'student'
  );
