import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Enums } from '@/types/database.types';

type Role = Enums<'user_role'>;
export type User = { id: string; email: string; role: Role };
type Identity =
  | { status: 'authenticated'; user: User }
  | { status: 'signed-out' | 'missing-profile' | 'unavailable' };

export function getDashboardPath(role: Role) {
  return role === 'admin' ? '/admin' : '/dashboard';
}

export async function getCurrentUser(
  client?: Awaited<ReturnType<typeof createClient>>,
): Promise<Identity> {
  const supabase = client ?? (await createClient());

  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error?.status && error.status >= 500) return { status: 'unavailable' };
    const claims = data?.claims;
    if (error || !claims?.sub || !claims.email) return { status: 'signed-out' };

    // The protected profile is authoritative even if the user edits their metadata.
    const profile = await supabase
      .from('profiles')
      .select('role')
      .eq('id', claims.sub)
      .maybeSingle();

    if (profile.status === 401) return { status: 'signed-out' };
    if (profile.error) return { status: 'unavailable' };
    const role = profile.data?.role;
    if (role !== 'student' && role !== 'admin') return { status: 'missing-profile' };

    return { status: 'authenticated', user: { id: claims.sub, email: claims.email, role } };
  } catch {
    return { status: 'unavailable' };
  }
}

export async function requireRole(
  requiredRole: Role,
  client?: Awaited<ReturnType<typeof createClient>>,
) {
  const identity = await getCurrentUser(client);
  if (identity.status !== 'authenticated') redirect('/login');
  if (identity.user.role !== requiredRole) redirect(getDashboardPath(identity.user.role));
  return identity.user;
}
