import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCurrentUser, requireRole } from './session';

const { claims, profile } = vi.hoisted(() => ({ claims: vi.fn(), profile: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getClaims: claims },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: profile }) }) }),
  }),
}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error('Redirect to ' + path);
  },
}));

describe('verified page access', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    claims.mockResolvedValue({
      data: { claims: { sub: '123', email: 'alex@example.com', user_metadata: { role: 'admin' } } },
    });
    profile.mockResolvedValue({ data: { role: 'student' } });
  });

  it('takes the role from the profile even when metadata says admin', async () => {
    await expect(requireRole('student')).resolves.toEqual({
      id: '123',
      email: 'alex@example.com',
      role: 'student',
    });
    await expect(requireRole('admin')).rejects.toThrow('Redirect to /dashboard');
  });

  it('redirects an admin away from student pages', async () => {
    profile.mockResolvedValue({ data: { role: 'admin' } });
    await expect(requireRole('student')).rejects.toThrow('Redirect to /admin');
  });

  it.each([null, { status: 401 }, { status: 400 }])(
    'stops before the role lookup for missing, expired or invalid sessions (%j)',
    async (error) => {
      claims.mockResolvedValue({ data: null, error });
      await expect(requireRole('student')).rejects.toThrow('Redirect to /login');
      expect(profile).not.toHaveBeenCalled();
    },
  );

  it.each([null, { role: 'unknown' }])('denies an unusable profile (%j)', async (data) => {
    profile.mockResolvedValue({ data });
    await expect(getCurrentUser()).resolves.toEqual({ status: 'missing-profile' });
    await expect(requireRole('student')).rejects.toThrow('Redirect to /login');
  });

  it('handles a session expiring during profile lookup', async () => {
    profile.mockResolvedValue({ error: {}, status: 401 });
    await expect(getCurrentUser()).resolves.toEqual({ status: 'signed-out' });
  });

  it('keeps the dashboard private on database failure', async () => {
    profile.mockRejectedValue(new Error('Connection failed'));
    await expect(getCurrentUser()).resolves.toEqual({ status: 'unavailable' });
  });
});
