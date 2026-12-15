import 'server-only';
import { PostgrestError, type SupabaseClient } from '@supabase/supabase-js';
import type { User } from '@/lib/auth/session';
import type { Database, Tables } from '@/types/database.types';
import type { Availability, Booking, ConsultationUpdate, ListFilters } from './schemas';

type Client = SupabaseClient<Database>;
type Teacher = Pick<Tables<'teachers'>, 'id' | 'first_name' | 'last_name'>;
type Consultation = Omit<Tables<'consultations'>, 'student_id' | 'teacher_id'> & {
  teacher: Teacher;
};

const columns = `
  id, first_name, last_name, reason, scheduled_at, status,
  created_at, updated_at, completed_at, cancelled_at,
  teacher:teachers(id, first_name, last_name)
`;

function toTeacher(teacher: Teacher) {
  return { id: teacher.id, name: `${teacher.first_name} ${teacher.last_name}` };
}

function toConsultation(row: Consultation) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    reason: row.reason,
    teacher: toTeacher(row.teacher),
    scheduledAt: new Date(row.scheduled_at).toISOString(),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
  };
}

export async function listTeachers(client: Client) {
  const { data } = await client
    .from('teachers')
    .select('id, first_name, last_name')
    .order('first_name')
    .order('last_name')
    .order('id')
    .throwOnError();

  return data.map(toTeacher);
}

export async function getAvailableSlots(
  client: Client,
  teacherId: string,
  { date, timeZone }: Availability,
) {
  const { data } = await client
    .rpc('get_available_slots', { p_teacher_id: teacherId, p_date: date, p_timezone: timeZone })
    .order('scheduled_at')
    .throwOnError();

  return data.map((slot) => new Date(slot.scheduled_at).toISOString());
}

export async function listConsultations(
  client: Client,
  user: User,
  { page, pageSize, status }: ListFilters,
) {
  const from = (page - 1) * pageSize;

  function filteredQuery(head = false) {
    const query = client.from('consultations').select(columns, { count: 'exact', head });
    if (user.role === 'student') query.eq('student_id', user.id);
    if (status) query.eq('status', status);
    return query;
  }

  const { data, count, error } = await filteredQuery()
    .order('scheduled_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + pageSize - 1);

  // PostgREST omits the count when the requested page starts beyond the last row.
  if (error?.code === 'PGRST103') {
    const { count: total } = await filteredQuery(true).throwOnError();
    return { data: [], pagination: { page, pageSize, total: total ?? 0 } };
  }
  if (error) throw new PostgrestError(error);
  return {
    data: data.map(toConsultation),
    pagination: { page, pageSize, total: count ?? 0 },
  };
}

export async function getStudentConsultation(client: Client, studentId: string, id: string) {
  const { data } = await client
    .from('consultations')
    .select(columns)
    .eq('id', id)
    .eq('student_id', studentId)
    .maybeSingle()
    .throwOnError();

  return data ? toConsultation(data) : null;
}

export async function bookConsultation(client: Client, booking: Booking) {
  const { data } = await client
    .from('consultations')
    .insert({
      first_name: booking.firstName,
      last_name: booking.lastName,
      reason: booking.reason,
      teacher_id: booking.teacherId,
      scheduled_at: booking.scheduledAt,
    })
    .select(columns)
    .single()
    .throwOnError();

  return toConsultation(data);
}

export async function updateConsultation(
  client: Client,
  studentId: string,
  id: string,
  update: ConsultationUpdate,
) {
  const changes =
    'scheduledAt' in update ? { scheduled_at: update.scheduledAt } : { status: update.status };

  const { data } = await client
    .from('consultations')
    .update(changes)
    .eq('id', id)
    .eq('student_id', studentId)
    .select(columns)
    .maybeSingle()
    .throwOnError();

  return data ? toConsultation(data) : null;
}
