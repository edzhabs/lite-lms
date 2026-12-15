import { StudentConsultations } from '@/features/consultations/components/student-consultations';
import { requireRole } from '@/lib/auth/session';

export const metadata = { title: 'Student dashboard' };

export default async function StudentDashboard() {
  const user = await requireRole('student');

  return <StudentConsultations studentId={user.id} email={user.email} />;
}
