-- All slots share one grid. Unique starts prevent overlaps even for concurrent writes.
create unique index unique_student_scheduled_slot
  on public.consultations (student_id, scheduled_at) where status = 'scheduled';

create unique index unique_teacher_scheduled_slot
  on public.consultations (teacher_id, scheduled_at) where status = 'scheduled';

create index consultations_student_schedule
  on public.consultations (student_id, scheduled_at, id);

create index consultations_schedule on public.consultations (scheduled_at, id);

create function private.create_student_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Signup metadata is user-editable. The profile's default role is authoritative.
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function private.create_student_profile() from public, anon, authenticated;

create trigger create_student_profile
after insert on auth.users
for each row execute function private.create_student_profile();

create function private.enforce_consultation_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  action_time timestamptz := statement_timestamp();
begin
  if tg_op = 'INSERT' then
    new.first_name := btrim(new.first_name);
    new.last_name := btrim(new.last_name);
    new.reason := btrim(new.reason);
    if new.status <> 'scheduled' then
      raise exception 'New consultations must be scheduled' using errcode = '23514';
    end if;
  elsif new.scheduled_at <> old.scheduled_at then
    if old.status <> 'scheduled' or new.status <> old.status then
      raise exception 'Rescheduling requires an unchanged scheduled status';
    end if;
  elsif old.status = 'scheduled' and new.status = 'completed' then
    if action_time < old.scheduled_at + interval '30 minutes' then
      raise exception 'The consultation has not ended';
    end if;
    new.completed_at := action_time;
  elsif old.status = 'completed' and new.status = 'scheduled' then
    new.completed_at := null;
  elsif old.status = 'scheduled' and new.status = 'cancelled' then
    new.cancelled_at := action_time;
  else
    raise exception 'Invalid consultation transition';
  end if;

  -- Reopening keeps the original elapsed time. Only a new start must be in the future.
  if (tg_op = 'INSERT' or new.scheduled_at <> old.scheduled_at)
      and new.scheduled_at <= action_time then
    raise exception 'Choose a future slot' using errcode = '23514';
  end if;

  new.updated_at := action_time;
  return new;
end;
$$;

revoke execute on function private.enforce_consultation_rules() from public, anon, authenticated;

create trigger enforce_consultation_rules
before insert or update on public.consultations
for each row execute function private.enforce_consultation_rules();
