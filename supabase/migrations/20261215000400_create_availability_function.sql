-- Only this helper needs to see other students' slots. Never return reservation details.
create function private.get_available_slots(p_teacher_id uuid, p_date date, p_timezone text)
returns table (scheduled_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  student uuid := auth.uid();
begin
  if not exists (select from public.profiles where id = student and role = 'student') then
    raise exception 'Student access required' using errcode = '42501';
  end if;

  if not exists (select from public.teachers where id = p_teacher_id) then
    raise exception 'Teacher not found' using errcode = 'P0002';
  end if;

  if p_date is null or not isfinite(p_date)
     or not exists (select from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Invalid date or time zone' using errcode = '22023';
  end if;

  -- Local midnight can repeat or disappear. Filter a fixed UTC window by local
  -- date so each valid instant appears once, even with quarter-hour offsets.
  return query
    select slot
    from generate_series(
      (p_date - 1)::timestamp at time zone 'UTC',
      (p_date + 2)::timestamp at time zone 'UTC',
      interval '30 minutes'
    ) as slots(slot)
    where (slot at time zone p_timezone)::date = p_date
      and slot > statement_timestamp()
      and not exists (
        select from public.consultations c
        where c.status = 'scheduled' and c.scheduled_at = slot
          and (c.teacher_id = p_teacher_id or c.student_id = student)
      )
    order by slot;
end;
$$;

create function public.get_available_slots(p_teacher_id uuid, p_date date, p_timezone text)
returns table (scheduled_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.get_available_slots(p_teacher_id, p_date, p_timezone);
$$;

revoke execute on function private.get_available_slots(uuid, date, text),
                           public.get_available_slots(uuid, date, text)
  from public, anon, authenticated;

grant usage on schema private to authenticated;
grant execute on function private.get_available_slots(uuid, date, text),
                          public.get_available_slots(uuid, date, text)
  to authenticated;
