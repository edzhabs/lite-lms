import { requireRole } from '@/lib/auth/session';

export const metadata = { title: 'Admin dashboard' };

export default async function AdminDashboard() {
  const user = await requireRole('admin');

  return (
    <>
      <h1 className="page-title">Admin dashboard</h1>
      <p className="mt-3 wrap-anywhere text-muted">Signed in as {user.email}</p>
    </>
  );
}
