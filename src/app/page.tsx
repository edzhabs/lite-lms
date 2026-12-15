import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardPath } from '@/lib/auth/session';

export default async function Home() {
  const identity = await getCurrentUser();
  redirect(identity.status === 'authenticated' ? getDashboardPath(identity.user.role) : '/login');
}
