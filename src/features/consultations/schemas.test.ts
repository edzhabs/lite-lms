import { describe, expect, it } from 'vitest';
import { availabilitySchema, bookingSchema, listSchema, updateSchema } from './schemas';

const booking = {
  teacherId: '20000000-0000-4000-8000-000000000001',
  firstName: 'Alex',
  lastName: 'Taylor',
  reason: 'Review',
  scheduledAt: '2030-01-01T10:00:00Z',
};

describe('booking input', () => {
  it('trims the form and checks the slot grid in UTC', () => {
    expect(
      bookingSchema.parse({
        ...booking,
        firstName: ' Alex ',
        lastName: ' Taylor ',
        reason: ' Review\n',
        scheduledAt: '2030-01-01T15:45:00+05:45',
      }),
    ).toEqual({ ...booking, scheduledAt: '2030-01-01T10:00:00.000Z' });
  });

  it.each([
    '2030-01-01T10:00:00',
    '2030-01-01T10:15:00Z',
    '2030-01-01T10:00:00+05:45',
    '2030-01-01T10:00:01Z',
    '2030-01-01T10:00:00.000001Z',
    '2030-02-29T10:00:00Z',
    '2030-01-01T10:00:00+25:00',
    '0000-01-01T00:00:00Z',
    '9999-12-31T23:30:00-01:00',
  ])('rejects an invalid or misaligned start %s on both writes', (scheduledAt) => {
    expect(bookingSchema.safeParse({ ...booking, scheduledAt }).success).toBe(false);
    expect(updateSchema.safeParse({ scheduledAt }).success).toBe(false);
  });

  it.each([
    { firstName: ' ' },
    { lastName: '\n' },
    { reason: '\t' },
    { reason: 'a\0b' },
    { teacherId: 'invalid' },
    { role: 'admin' },
    { studentId: booking.teacherId },
    { status: 'scheduled' },
    { completedAt: null },
    { cancelledAt: null },
  ])('rejects invalid or protected fields %j', (fields) => {
    expect(bookingSchema.safeParse({ ...booking, ...fields }).success).toBe(false);
  });

  it.each(['scheduled', 'completed', 'cancelled'])('allows a single %s action', (status) => {
    expect(updateSchema.parse({ status })).toEqual({ status });
  });

  it.each([
    {},
    { status: 'pending' },
    { status: 'cancelled', scheduledAt: booking.scheduledAt },
    { teacherId: booking.teacherId },
    { status: 'completed', completedAt: booking.scheduledAt },
  ])('rejects an invalid update %j', (fields) => {
    expect(updateSchema.safeParse(fields).success).toBe(false);
  });
});

describe('consultation filters', () => {
  it('defaults to ten results and allows up to fifty per page', () => {
    expect(listSchema.parse({})).toEqual({ page: 1, pageSize: 10 });
    expect(listSchema.parse({ page: '2', pageSize: '50', status: 'scheduled' })).toEqual({
      page: 2,
      pageSize: 50,
      status: 'scheduled',
    });
  });

  it.each([
    { page: '0' },
    { page: '-1' },
    { pageSize: '2.5' },
    { pageSize: '51' },
    { pageSize: '1e1' },
    { page: '99999999999999999' },
    { status: 'all' },
    { studentId: 'other' },
  ])('rejects invalid filters %j', (params) => {
    expect(listSchema.safeParse(params).success).toBe(false);
  });

  it('requires a real date and a named time zone', () => {
    const filters = { date: '2028-02-29', timeZone: 'Australia/Sydney' };
    expect(availabilitySchema.parse(filters)).toEqual(filters);
    for (const invalid of [
      { date: '2027-02-29' },
      { timeZone: 'Unknown/Zone' },
      { timeZone: '+10:00' },
      { role: 'admin' },
    ]) {
      expect(availabilitySchema.safeParse({ ...filters, ...invalid }).success).toBe(false);
    }
  });
});
