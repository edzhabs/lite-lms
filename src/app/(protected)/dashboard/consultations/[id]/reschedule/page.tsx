import { notFound } from 'next/navigation';
import { ConsultationForm } from '@/features/consultations/components/consultation-form';
import { getStudentConsultation } from '@/features/consultations/queries';
import { idSchema } from '@/features/consultations/schemas';
import { requireRole } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export const metadata = { title: 'Reschedule consultation' };

export default async function RescheduleConsultation({
  params,
}: PageProps<'/dashboard/consultations/[id]/reschedule'>) {
  const client = await createClient();
  const user = await requireRole('student', client);
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const booking = await getStudentConsultation(client, user.id, id.data);
  if (!booking || booking.status !== 'scheduled') notFound();
  return <ConsultationForm studentId={user.id} booking={booking} />;
}
