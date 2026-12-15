import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { POST as logout } from '@/app/api/auth/logout/route';

const { auth, identity } = vi.hoisted(() => ({
  auth: { signInWithPassword: vi.fn(), signUp: vi.fn(), signOut: vi.fn() },
  identity: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({ createClient: () => ({ auth }) }));
vi.mock('@/lib/auth/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/session')>()),
  getCurrentUser: identity,
}));

const origin = 'http://localhost:3000';
const credentials = JSON.stringify({ email: 'alex@example.com', password: 'test-password' });
function request(body = credentials, source = origin) {
  return new Request(origin + '/api/auth/login', {
    method: 'POST',
    headers: { origin: source, 'content-type': 'application/json' },
    body,
  });
}

describe('authentication endpoints', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    identity.mockResolvedValue({ status: 'authenticated', user: { role: 'student' } });
    auth.signInWithPassword.mockResolvedValue({ data: { session: { access_token: 'private' } } });
    auth.signUp.mockResolvedValue({ data: { session: { access_token: 'private' } } });
  });

  it('rejects missing and cross-origin requests before performing any action', async () => {
    for (const post of [login, signup, logout]) {
      const missing = request();
      missing.headers.delete('origin');
      expect((await post(missing)).status).toBe(403);
      expect((await post(request(credentials, 'https://another.example'))).status).toBe(403);
    }
    for (const method of Object.values(auth)) expect(method).not.toHaveBeenCalled();
  });

  it('rejects malformed and unexpected input before signup', async () => {
    for (const body of [
      '{',
      'null',
      '{"email":"a@example.com","password":"abcdefgh","role":"admin"}',
    ]) {
      expect((await signup(request(body))).status).toBe(400);
    }
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('only returns a server-selected path after signup', async () => {
    const response = await signup(request());
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toEqual({ data: { redirectTo: '/dashboard' } });
  });

  it('requests confirmation when signup creates no session', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null } });
    expect(await (await signup(request())).json()).toEqual({
      data: { confirmationRequired: true },
    });
    expect(identity).not.toHaveBeenCalled();
  });

  it('uses the admin destination for verified admins', async () => {
    identity.mockResolvedValue({ status: 'authenticated', user: { role: 'admin' } });
    expect(await (await login(request())).json()).toEqual({ data: { redirectTo: '/admin' } });
  });

  it('returns a recoverable error when the profile is unavailable', async () => {
    identity.mockResolvedValue({ status: 'missing-profile' });
    const response = await login(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: { code: 'PROFILE_UNAVAILABLE' } });
  });

  it.each([
    [400, 401],
    [429, 429],
    [503, 500],
  ])('sanitises provider errors with status %i', async (status, expected) => {
    auth.signInWithPassword.mockResolvedValue({ error: { status, message: 'sensitive detail' } });
    const response = await login(request());
    expect(response.status).toBe(expected);
    expect(await response.text()).not.toContain('sensitive detail');
  });

  it('only signs out the current session', async () => {
    auth.signOut.mockResolvedValue({ error: null });
    const response = await logout(request('{}'));
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await response.json()).toEqual({ data: { redirectTo: '/login' } });
  });
});
