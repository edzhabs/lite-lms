import type { bookConsultation, listConsultations, listTeachers } from './queries';
import { listSchema, slotLengthMs, type ListFilters } from './schemas';

export type Consultation = Awaited<ReturnType<typeof bookConsultation>>;
export type ConsultationPage = Awaited<ReturnType<typeof listConsultations>>;
export type Teacher = Awaited<ReturnType<typeof listTeachers>>[number];
export type Status = Consultation['status'];

export const statusLabels = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
} satisfies Record<Status, string>;

export function readFilters(params: Pick<URLSearchParams, 'get'>) {
  const result = listSchema.safeParse({
    page: params.get('page') ?? undefined,
    status: params.get('status') ?? undefined,
  });
  return result.success ? result.data : listSchema.parse({});
}

export function listSearch({ page, status }: Pick<ListFilters, 'page' | 'status'>) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (page > 1) params.set('page', String(page));
  return params.size ? '?' + params.toString() : '';
}

export function actionsFor(
  { status, scheduledAt }: Pick<Consultation, 'status' | 'scheduledAt'>,
  now: number,
) {
  return {
    canManage: status === 'scheduled',
    canComplete: status === 'scheduled' && now >= Date.parse(scheduledAt) + slotLengthMs,
    canReopen: status === 'completed',
  };
}

export function localDate(instant: number, timeZone: string) {
  // Use calendar parts in the selected zone, including when the UTC date differs.
  return new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short' }).format(instant);
}

export function displayDate(start: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-AU', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(Date.parse(start));
}

export function timeRange(value: string, timeZone: string, showOffset = false) {
  const start = Date.parse(value);
  const end = start + slotLengthMs;
  const time = new Intl.DateTimeFormat('en-AU', { timeZone, hour: 'numeric', minute: '2-digit' });
  const zone = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'shortOffset' });
  const offset = (instant: number) =>
    zone.formatToParts(instant).find((part) => part.type === 'timeZoneName')?.value;
  const from = offset(start);
  const to = offset(end);
  const nextDay = localDate(start, timeZone) !== localDate(end, timeZone) ? ' (+1 day)' : '';
  const first = time.format(start) + (from !== to ? ' ' + from : '');
  // On a clock-change day the same wall time may refer to two distinct slots.
  const hour = 60 * 60 * 1000;
  const nearChange = offset(start - hour) !== offset(end + hour);
  const last = time.format(end) + (showOffset || nearChange ? ' ' + to : '');
  return `${first} – ${last}${nextDay}`;
}

export function groupSlots(slots: string[], timeZone: string) {
  const hour = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });
  const groups: Record<string, string[]> = {
    Overnight: [],
    Morning: [],
    Afternoon: [],
    Evening: [],
  };
  for (const slot of slots) {
    const h = Number(hour.format(Date.parse(slot)));
    const label = h < 6 ? 'Overnight' : h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
    groups[label].push(slot);
  }
  return Object.entries(groups).filter(([, times]) => times.length > 0);
}
