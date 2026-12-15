'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Consultation, ConsultationPage, Teacher } from './display';
import type { Booking, ConsultationUpdate, ListFilters } from './schemas';

export class ConsultationError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/' + path, options);
  if (response.status === 401 || response.status === 403) {
    window.location.replace(response.status === 401 ? '/login' : '/');
    throw new Error('Please sign in again.');
  }
  const result = await response.json();
  if (!response.ok) throw new ConsultationError(result.error.code, result.error.message);
  return result;
}

export function useConsultations(
  role: 'student' | 'admin',
  userId: string,
  { page, status }: ListFilters,
) {
  const endpoint = role === 'admin' ? 'admin/consultations' : 'consultations';
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set('status', status);
  return useQuery({
    queryKey: [role, userId, 'consultations', page, status],
    queryFn: ({ signal }) => request<ConsultationPage>(endpoint + '?' + params, { signal }),
  });
}

export function useTeachers(studentId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['student', studentId, 'teachers'],
    queryFn: ({ signal }) => request<{ data: Teacher[] }>('teachers', { signal }),
    select: (result) => result.data,
    enabled,
  });
}

export function useAvailableSlots(
  studentId: string,
  teacherId: string,
  date: string,
  timeZone: string,
) {
  const params = new URLSearchParams({ date, timeZone });
  return useQuery({
    queryKey: ['student', studentId, 'slots', teacherId, date, timeZone],
    queryFn: ({ signal }) =>
      request<{ data: string[] }>(`teachers/${teacherId}/availability?${params}`, { signal }),
    select: (result) => result.data,
    enabled: Boolean(teacherId && date),
  });
}

type Write = { id: string; body: ConsultationUpdate } | { id?: never; body: Booking };

export function useSaveConsultation(studentId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: Write) =>
      request<{ data: Consultation }>(id ? 'consultations/' + id : 'consultations', {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    onSettled: async (_, error) => {
      if (error && !(error instanceof ConsultationError)) return;
      // One booking affects the student's availability with every teacher.
      await Promise.all([
        client.invalidateQueries({ queryKey: ['student', studentId, 'consultations'] }),
        client.invalidateQueries({ queryKey: ['student', studentId, 'slots'] }),
      ]);
    },
  });
}
