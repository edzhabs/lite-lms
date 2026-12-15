import { readQuery, withConsultationAccess } from '@/features/consultations/http';
import { listConsultations } from '@/features/consultations/queries';
import { listSchema } from '@/features/consultations/schemas';
import { json } from '@/lib/api';

export function GET(request: Request) {
  return withConsultationAccess(request, 'admin', async (client, user) => {
    const filters = listSchema.parse(readQuery(request));
    return json(await listConsultations(client, user, filters));
  });
}
