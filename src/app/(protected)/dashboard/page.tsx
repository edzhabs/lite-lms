import { requireRole } from '@/lib/auth/session';

export const metadata = { title: 'Student dashboard' };

export default async function StudentDashboard() {
  const user = await requireRole('student');

  return (
    <>
      <h1 className="page-title">Student dashboard</h1>
      <p className="mt-3 wrap-anywhere text-muted">Signed in as {user.email}</p>
    </>
  );
}
