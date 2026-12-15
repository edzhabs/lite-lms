import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { expect } from 'vitest';

const app = 'http://127.0.0.1:3000';
export const reason = `API test ${randomUUID()}`;
export const sarah = '20000000-0000-4000-8000-000000000001';
export const james = '20000000-0000-4000-8000-000000000002';

function runFixtureSql(sql: string) {
  return execFileSync(
    'docker',
    [
      'exec',
      '-i',
      'supabase_db_lite-lms',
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
    ],
    { input: sql, encoding: 'utf8', windowsHide: true },
  ).trim();
}

export function createElapsedFixture() {
  const env = parseEnv(readFileSync('.env.local', 'utf8'));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  if (url !== 'http://127.0.0.1:54321') throw new Error('API tests require local Supabase.');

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
    where reason = :'reason'
      and student_id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
  `);
}

export async function login(email: string) {
  const response = await fetch(app + '/api/auth/login', {
    method: 'POST',
    redirect: 'manual',
    headers: { origin: app, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'LocalDemo-123!' }),
  });
  expect(response.status).toBe(200);
  const cookies = response.headers.getSetCookie();
  expect(cookies.length).toBeGreaterThan(0);
  return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: object | string;
  origin?: string;
};

export async function request(cookie: string, path: string, options: Options = {}) {
  const { method = 'GET', body, origin = app } = options;
  const response = await fetch(app + '/api' + path, {
    method,
    redirect: 'manual',
    headers: { cookie, origin, 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  expect(response.headers.get('content-type')).toContain('application/json');
  expect(response.headers.get('cache-control')).toContain('no-store');
  return { status: response.status, body: await response.json() };
}
