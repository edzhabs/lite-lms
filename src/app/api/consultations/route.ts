import { readQuery, withConsultationAccess } from '@/features/consultations/http';
import { bookConsultation, listConsultations } from '@/features/consultations/queries';
import { bookingSchema, emptyQuerySchema, listSchema } from '@/features/consultations/schemas';
import { json, readJson } from '@/lib/api';

export function GET(request: Request) {
  return withConsultationAccess(request, 'student', async (client, user) => {
    const filters = listSchema.parse(readQuery(request));
    return json(await listConsultations(client, user, filters));
  });
}

export function POST(request: Request) {
  return withConsultationAccess(request, 'student', async (client) => {
    emptyQuerySchema.parse(readQuery(request));
    const booking = bookingSchema.parse(await readJson(request));
    return json({ data: await bookConsultation(client, booking) }, 201);
  });
}
