import { readQuery, withConsultationAccess } from '@/features/consultations/http';
import { getAvailableSlots } from '@/features/consultations/queries';
import { availabilitySchema, idSchema } from '@/features/consultations/schemas';
import { json } from '@/lib/api';

export function GET(request: Request, context: RouteContext<'/api/teachers/[id]/availability'>) {
  return withConsultationAccess(request, 'student', async (client) => {
    const teacherId = idSchema.parse((await context.params).id);
    const filters = availabilitySchema.parse(readQuery(request));
    return json({ data: await getAvailableSlots(client, teacherId, filters) });
  });
}
