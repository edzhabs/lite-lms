import { readQuery, withConsultationAccess } from '@/features/consultations/http';
import { listTeachers } from '@/features/consultations/queries';
import { emptyQuerySchema } from '@/features/consultations/schemas';
import { json } from '@/lib/api';

export function GET(request: Request) {
  return withConsultationAccess(request, 'student', async (client) => {
    emptyQuerySchema.parse(readQuery(request));
    return json({ data: await listTeachers(client) });
  });
}
