import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export const app = `http://127.0.0.1:${Number(process.env.TEST_APP_PORT ?? 3000)}`;
export const reason = `Test ${randomUUID()}`;
export const signupEmail = `test-${randomUUID()}@example.com`;
export const sarah = '20000000-0000-4000-8000-000000000001';
export const james = '20000000-0000-4000-8000-000000000002';
export const studentDemoPassword = 'LocalDemo-123!';

export function demoPassword(email: string) {
  return email === 'admin@example.com' ? '12345678' : studentDemoPassword;
}

function runFixtureSql(sql: string) {
  const env = parseEnv(readFileSync('.env.local', 'utf8'));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:\d+$/.test(url)) {
    throw new Error('Tests require local Supabase.');
  }

  return execFileSync(
    'docker',
    [
      'exec',
      '-i',
      `supabase_db_${process.env.TEST_SUPABASE_PROJECT ?? 'lite-lms'}`,
      'psql',
      '-X',
      '-qAt',
      '-U',
      'postgres',
      '-d',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      '-v',
      `reason=${reason}`,
      '-v',
      `email=${signupEmail}`,
    ],
    { input: sql, encoding: 'utf8', windowsHide: true },
  ).trim();
}

export function createElapsedFixture() {
  // As in seed.sql, bypass the future-start check only while inserting historical data.
  return runFixtureSql(`
    begin;
    set local lock_timeout = '5s';
    alter table public.consultations disable trigger enforce_consultation_rules;
    insert into public.consultations (student_id, teacher_id, first_name, last_name, reason, scheduled_at)
    values ('10000000-0000-4000-8000-000000000001', '${sarah}', 'Alex', 'Taylor', :'reason',
            date_bin('30 minutes', now(), timestamptz 'epoch') - interval '14 days')
    returning id;
    alter table public.consultations enable trigger enforce_consultation_rules;
    commit;
  `);
}

export function removeFixtures() {
  runFixtureSql(`
    delete from public.consultations
    where reason in (:'reason', 'Booking ' || :'reason')
      and student_id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
    delete from auth.users where email = :'email';
  `);
}
