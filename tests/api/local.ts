import { expect } from 'vitest';
import { app, demoPassword } from '../local';

export async function login(email: string) {
  const response = await fetch(app + '/api/auth/login', {
    method: 'POST',
    redirect: 'manual',
    headers: { origin: app, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: demoPassword(email) }),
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
