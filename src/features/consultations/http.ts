import 'server-only';
import { PostgrestError } from '@supabase/supabase-js';
import { ZodError } from 'zod';
import { failure, isSameOrigin } from '@/lib/api';
import { getCurrentUser, type User } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

type Handler = (client: Awaited<ReturnType<typeof createClient>>, user: User) => Promise<Response>;

export function readQuery(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = Object.fromEntries(params);
  // Each supported query parameter is a single value.
  return params.size === Object.keys(query).length ? query : null;
}

function consultationFailure(error: unknown) {
  if (error instanceof ZodError) {
    return failure(400, 'INVALID_INPUT', 'Check the request fields and try again.');
  }

  if (error instanceof PostgrestError) {
    switch (error.code) {
      case '23505':
        return failure(409, 'SLOT_UNAVAILABLE', 'This time slot is no longer available.');
      case 'P0001':
        return failure(
          409,
          'INVALID_TRANSITION',
          'This consultation cannot be changed as requested.',
        );
      case '23503':
      case 'P0002':
        return failure(404, 'TEACHER_NOT_FOUND', 'Teacher not found.');
      case '23514':
        return failure(400, 'INVALID_INPUT', 'Choose a future time on the UTC half-hour.');
      case '22023':
      case '22008':
        return failure(400, 'INVALID_INPUT', 'Check the date and time zone.');
      case '42501':
        return failure(403, 'FORBIDDEN', 'Access denied.');
      case 'PGRST301':
      case 'PGRST303':
        return failure(401, 'UNAUTHENTICATED', 'Please sign in again.');
    }
  }

  return failure(500, 'INTERNAL_ERROR', 'Unable to process this request. Please try again.');
}

export async function withConsultationAccess(
  request: Request,
  role: User['role'],
  handle: Handler,
) {
  try {
    const client = await createClient();
    const identity = await getCurrentUser(client);
    if (identity.status === 'unavailable') {
      return failure(500, 'AUTH_UNAVAILABLE', 'Unable to verify your account. Please try again.');
    }
    if (identity.status === 'signed-out') {
      return failure(401, 'UNAUTHENTICATED', 'Please sign in again.');
    }
    if (identity.status !== 'authenticated' || identity.user.role !== role) {
      return failure(403, 'FORBIDDEN', 'Access denied.');
    }
    if (request.method !== 'GET' && request.method !== 'HEAD' && !isSameOrigin(request)) {
      return failure(403, 'INVALID_ORIGIN', 'Request origin rejected.');
    }

    return await handle(client, identity.user);
  } catch (error) {
    return consultationFailure(error);
  }
}
