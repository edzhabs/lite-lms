create schema private;
revoke all on schema private from public, anon, authenticated;

create type public.user_role as enum ('student', 'admin');
create type public.consultation_status as enum ('scheduled', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (first_name ~ '[^[:space:]]'),
  last_name text not null check (last_name ~ '[^[:space:]]'),
  created_at timestamptz not null default now()
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  teacher_id uuid not null references public.teachers (id) on delete restrict,
  first_name text not null check (first_name ~ '[^[:space:]]'),
  last_name text not null check (last_name ~ '[^[:space:]]'),
  reason text not null check (reason ~ '[^[:space:]]'),
  scheduled_at timestamptz not null,
  status public.consultation_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  cancelled_at timestamptz,

  constraint consultation_slot_aligned check (
    isfinite(scheduled_at)
    and scheduled_at = date_bin('30 minutes', scheduled_at, timestamptz 'epoch')
  ),
  constraint consultation_completion_time check (
    (status = 'completed') = (completed_at is not null)
    and completed_at >= scheduled_at + interval '30 minutes'
  ),
  constraint consultation_cancellation_time check (
    (status = 'cancelled') = (cancelled_at is not null)
  )
);

alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.consultations enable row level security;
