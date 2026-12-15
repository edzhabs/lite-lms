import { readQuery, withConsultationAccess } from '@/features/consultations/http';
import { updateConsultation } from '@/features/consultations/queries';
import { emptyQuerySchema, idSchema, updateSchema } from '@/features/consultations/schemas';
import { failure, json, readJson } from '@/lib/api';

export function PATCH(request: Request, context: RouteContext<'/api/consultations/[id]'>) {
  return withConsultationAccess(request, 'student', async (client, user) => {
    emptyQuerySchema.parse(readQuery(request));
    const id = idSchema.parse((await context.params).id);
    const update = updateSchema.parse(await readJson(request));
    const data = await updateConsultation(client, user.id, id, update);
    if (!data) return failure(404, 'CONSULTATION_NOT_FOUND', 'Consultation not found.');
    return json({ data });
  });
}
