import 'server-only';
import { getCurrentUser, getDashboardPath } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { loginSchema, signupSchema } from './schemas';

const headers = { 'Cache-Control': 'private, no-store' };

function failure(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}

function unavailable() {
  return failure(
    500,
    'AUTH_UNAVAILABLE',
    'We couldn’t reach the sign-in service. Please try again.',
  );
}

function sameOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get('host') ?? url.host;
  return request.headers.get('origin') === `${url.protocol}//${host}`;
}

export async function handleAuth(request: Request, action: 'login' | 'signup' | 'logout') {
  if (!sameOrigin(request)) return failure(403, 'INVALID_ORIGIN', 'Request origin rejected.');

  try {
    const supabase = await createClient();
    if (action === 'logout') {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) return failure(500, 'LOGOUT_FAILED', 'Unable to sign out. Please try again.');
      return Response.json({ data: { redirectTo: '/login' } }, { headers });
    }

    const schema = action === 'login' ? loginSchema : signupSchema;
    const body =
      request.headers.get('content-type')?.split(';')[0] === 'application/json'
        ? await request.json().catch(() => null)
        : null;
    const credentials = schema.safeParse(body);
    if (!credentials.success) {
      return failure(400, 'INVALID_INPUT', 'Check your email and password.');
    }

    const { data, error } =
      action === 'login'
        ? await supabase.auth.signInWithPassword(credentials.data)
        : await supabase.auth.signUp(credentials.data);

    if (error) {
      if (error.status === 429) {
        return failure(429, 'RATE_LIMITED', 'Too many attempts. Please try again later.');
      }
      if (!error.status || error.status >= 500) return unavailable();
      if (action === 'login') {
        return failure(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
      }
      return failure(
        400,
        'SIGNUP_FAILED',
        'Unable to create an account. Check your details or try signing in.',
      );
    }

    if (action === 'signup' && !data.session) {
      return Response.json({ data: { confirmationRequired: true } }, { status: 201, headers });
    }

    const identity = await getCurrentUser(supabase);
    if (identity.status === 'unavailable') return unavailable();
    if (identity.status === 'missing-profile') {
      return failure(
        403,
        'PROFILE_UNAVAILABLE',
        'Your account has no active profile. Please sign out and contact support.',
      );
    }
    if (identity.status !== 'authenticated') {
      return failure(401, 'INVALID_SESSION', 'Your session expired. Please sign in again.');
    }

    return Response.json(
      { data: { redirectTo: getDashboardPath(identity.user.role) } },
      { status: action === 'signup' ? 201 : 200, headers },
    );
  } catch {
    return unavailable();
  }
}
