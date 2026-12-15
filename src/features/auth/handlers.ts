import 'server-only';
import { failure, isSameOrigin, json, readJson } from '@/lib/api';
import { getCurrentUser, getDashboardPath } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { loginSchema, signupSchema } from './schemas';

function unavailable() {
  return failure(
    500,
    'AUTH_UNAVAILABLE',
    'We couldn’t reach the sign-in service. Please try again.',
  );
}

export async function handleAuth(request: Request, action: 'login' | 'signup' | 'logout') {
  if (!isSameOrigin(request)) return failure(403, 'INVALID_ORIGIN', 'Request origin rejected.');

  try {
    const supabase = await createClient();
    if (action === 'logout') {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) return failure(500, 'LOGOUT_FAILED', 'Unable to sign out. Please try again.');
      return json({ data: { redirectTo: '/login' } });
    }

    const schema = action === 'login' ? loginSchema : signupSchema;
    const credentials = schema.safeParse(await readJson(request));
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
      return json({ data: { confirmationRequired: true } }, 201);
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

    return json(
      { data: { redirectTo: getDashboardPath(identity.user.role) } },
      action === 'signup' ? 201 : 200,
    );
  } catch {
    return unavailable();
  }
}
