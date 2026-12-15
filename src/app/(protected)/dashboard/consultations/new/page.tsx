import { ConsultationForm } from '@/features/consultations/components/consultation-form';
import { requireRole } from '@/lib/auth/session';

export const metadata = { title: 'Book consultation' };

export default async function NewConsultation() {
  const user = await requireRole('student');
  return <ConsultationForm studentId={user.id} />;
}
