import { z } from 'zod';
import { Constants } from '@/types/database.types';

export const idSchema = z.uuid();
export const emptyQuerySchema = z.strictObject({});

const status = z.enum(Constants.public.Enums.consultation_status);
const text = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !value.includes('\0'));
const positiveInteger = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int32());
export const slotLengthMs = 30 * 60 * 1000;

const scheduledAt = z.iso
  .datetime({ offset: true })
  .refine((value) => {
    // Date.parse drops sub-millisecond precision, so check the fraction separately.
    return !/\.\d*[1-9]/.test(value) && Date.parse(value) % slotLengthMs === 0;
  }, 'Choose a time on the UTC half-hour.')
  .transform((value) => new Date(value).toISOString())
  .refine((value) => /^[0-9]{4}-/.test(value) && !value.startsWith('0000'));

function isTimeZone(value: string) {
  if (!/^[A-Za-z]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const availabilitySchema = z.strictObject({
  date: z.iso.date().refine((date) => !date.startsWith('0000')),
  timeZone: z.string().refine(isTimeZone, 'Choose a valid time zone.'),
});

export const listSchema = z.strictObject({
  page: positiveInteger.default(1),
  pageSize: positiveInteger.pipe(z.number().max(50)).default(10),
  status: status.optional(),
});

export const bookingSchema = z.strictObject({
  firstName: text,
  lastName: text,
  reason: text,
  teacherId: idSchema,
  scheduledAt,
});

export const updateSchema = z.union([z.strictObject({ scheduledAt }), z.strictObject({ status })]);

export type Booking = z.infer<typeof bookingSchema>;
export type ConsultationUpdate = z.infer<typeof updateSchema>;
export type ListFilters = z.infer<typeof listSchema>;
export type Availability = z.infer<typeof availabilitySchema>;
