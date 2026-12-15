import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { listConsultations } from '@/features/consultations/queries';
import { createElapsedFixture, james, reason, removeFixtures, sarah } from '../local';
import { login, request } from './local';

const sunday = new Date();
sunday.setUTCDate(sunday.getUTCDate() + 56 - sunday.getUTCDay());
const day = sunday.toISOString().slice(0, 10);
const slot = (time: string) => `${day}T${time}:00.000Z`;
const booking = {
  firstName: 'Alex',
  lastName: 'Taylor',
  teacherId: sarah,
  reason,
  scheduledAt: slot('09:00'),
};

let student: string;
let otherStudent: string;
let admin: string;
let elapsedId: string;

beforeAll(async () => {
  elapsedId = createElapsedFixture();
  student = await login('student1@example.com');
  // Confirm the running app can see this run's local fixture before any HTTP writes.
  const initial = await list(student, 'pageSize=50&status=scheduled');
  expect(initial.data.some((row) => row.id === elapsedId && row.reason === reason)).toBe(true);
  otherStudent = await login('student2@example.com');
  admin = await login('admin@example.com');
});

afterAll(async () => {
  if (elapsedId) removeFixtures();
  for (const cookie of [student, otherStudent, admin].filter(Boolean)) {
    const result = await request(cookie, '/auth/logout', { method: 'POST' });
    expect(result.status).toBe(200);
  }
});

function book(cookie: string, scheduledAt: string, teacherId = sarah) {
  return request(cookie, '/consultations', {
    method: 'POST',
    body: { ...booking, scheduledAt, teacherId },
  });
}

function change(cookie: string, id: string, body: object) {
  return request(cookie, '/consultations/' + id, { method: 'PATCH', body });
}

async function list(cookie: string, query = ''): ReturnType<typeof listConsultations> {
  const path = cookie === admin ? '/admin/consultations' : '/consultations';
  const result = await request(cookie, path + '?' + query);
  expect(result.status).toBe(200);
  return result.body;
}

async function slots(
  cookie: string,
  teacherId: string,
  date = day,
  timeZone = 'UTC',
): Promise<string[]> {
  const query = new URLSearchParams({ date, timeZone });
  const result = await request(cookie, `/teachers/${teacherId}/availability?${query}`);
  expect(result.status).toBe(200);
  return result.body.data;
}

describe('access and input checks', () => {
  it('requires authentication on every endpoint and verifies the caller’s role', async () => {
    const studentRoutes = [
      ['/teachers', 'GET'],
      [`/teachers/${sarah}/availability?date=${day}&timeZone=UTC`, 'GET'],
      ['/consultations', 'GET'],
      ['/consultations', 'POST'],
      ['/consultations/' + elapsedId, 'PATCH'],
    ] as const;
    for (const [path, method] of studentRoutes) {
      expect((await request('', path, { method })).status).toBe(401);
      expect((await request(admin, path, { method })).status).toBe(403);
    }
    expect((await request('', '/admin/consultations')).status).toBe(401);
    expect((await request(student, '/admin/consultations')).status).toBe(403);
  });

  it('gives the same response for missing and inaccessible bookings', async () => {
    const update = { status: 'cancelled' };
    const hidden = await change(otherStudent, elapsedId, update);
    expect(hidden.status).toBe(404);
    expect(hidden).toEqual(await change(otherStudent, randomUUID(), update));
    expect((await list(otherStudent)).data.some((row) => row.id === elapsedId)).toBe(false);
  });

  it('rejects forged writes, malformed requests and invalid identifiers', async () => {
    const origin = 'https://other.example';
    const create = await request(student, '/consultations', {
      method: 'POST',
      origin,
      body: booking,
    });
    const update = await request(student, '/consultations/' + elapsedId, {
      method: 'PATCH',
      origin,
      body: { status: 'completed' },
    });
    expect(create.status).toBe(403);
    expect(update.status).toBe(403);
    for (const body of [
      '{',
      { ...booking, studentId: randomUUID() },
      { ...booking, role: 'admin' },
    ]) {
      expect((await request(student, '/consultations', { method: 'POST', body })).status).toBe(400);
    }
    expect((await change(student, 'bad-id', { status: 'cancelled' })).status).toBe(400);
    const mixed = await change(student, elapsedId, {
      status: 'cancelled',
      scheduledAt: slot('09:00'),
    });
    expect(mixed.status).toBe(400);
    expect((await book(student, '2020-01-01T09:00:00Z')).status).toBe(400);
    expect((await book(student, slot('09:00'), randomUUID())).status).toBe(404);
    for (const path of [
      '/teachers?role=admin',
      '/consultations?page=1&page=2',
      '/consultations?pageSize=51',
      '/consultations?status=invalid',
      `/teachers/${sarah}/availability?date=2030-02-30&timeZone=UTC`,
    ]) {
      expect((await request(student, path)).status).toBe(400);
    }
    expect((await request(admin, '/admin/consultations?studentId=1')).status).toBe(400);
  });
});

describe('availability', () => {
  it('lists teacher names and exposes only half-hour starts across the full weekend day', async () => {
    const teachers = await request(student, '/teachers');
    expect(teachers.status).toBe(200);
    expect(teachers.body.data).toContainEqual({ id: sarah, name: 'Sarah Mitchell' });
    const times = await slots(student, sarah);
    expect(times).toEqual(
      Array.from({ length: 48 }, (_, index) =>
        new Date(Date.parse(slot('00:00')) + index * 30 * 60 * 1000).toISOString(),
      ),
    );
    const missing = await request(
      student,
      `/teachers/${randomUUID()}/availability?date=${day}&timeZone=UTC`,
    );
    expect(missing.status).toBe(404);
  });

  it('keeps both Sydney clock changes and Kathmandu local-day boundaries', async () => {
    function firstSunday(month: number) {
      const date = new Date(Date.UTC(sunday.getUTCFullYear() + 1, month - 1, 1));
      date.setUTCDate(1 + ((7 - date.getUTCDay()) % 7));
      return date.toISOString().slice(0, 10);
    }
    expect(await slots(student, james, firstSunday(4), 'Australia/Sydney')).toHaveLength(50);
    expect(await slots(student, james, firstSunday(10), 'Australia/Sydney')).toHaveLength(46);
    const times = await slots(student, james, day, 'Asia/Kathmandu');
    const previousDay = new Date(Date.parse(slot('18:30')) - 86400000);
    expect(times).toHaveLength(48);
    expect(times.at(0)).toBe(previousDay.toISOString());
    expect(times.at(-1)).toBe(slot('18:00'));
  });
});

describe('consultation lifecycle', () => {
  it('completes and reopens an elapsed booking without changing its time', async () => {
    const completed = await change(student, elapsedId, { status: 'completed' });
    expect(completed.status).toBe(200);
    expect(completed.body.data).toMatchObject({
      status: 'completed',
      completedAt: expect.any(String),
    });
    expect((await change(student, elapsedId, { status: 'cancelled' })).status).toBe(409);
    const reopened = await change(student, elapsedId, { status: 'scheduled' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data).toMatchObject({
      status: 'scheduled',
      completedAt: null,
      scheduledAt: completed.body.data.scheduledAt,
    });
  });

  it('reschedules, rejects conflicts atomically, and releases a cancelled slot', async () => {
    const created = await book(student, slot('09:00'));
    expect(created.status).toBe(201);
    const { id } = created.body.data;
    expect(created.body.data).toMatchObject({
      teacher: { id: sarah, name: 'Sarah Mitchell' },
      reason,
      status: 'scheduled',
      scheduledAt: slot('09:00'),
    });
    expect(created.body.data).not.toHaveProperty('studentId');
    expect(await slots(otherStudent, sarah)).not.toContain(slot('09:00'));
    expect(await slots(student, james)).not.toContain(slot('09:00'));
    expect((await book(otherStudent, slot('09:00'), james)).status).toBe(201);
    expect((await change(student, id, { status: 'completed' })).status).toBe(409);

    const moved = await change(student, id, { scheduledAt: slot('09:30') });
    expect(moved.status).toBe(200);
    expect(moved.body.data).toMatchObject({
      id,
      scheduledAt: slot('09:30'),
      teacher: { id: sarah },
    });
    expect(await slots(student, sarah)).toContain(slot('09:00'));
    expect((await book(otherStudent, slot('10:00'))).status).toBe(201);
    const conflict = await change(student, id, { scheduledAt: slot('10:00') });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('SLOT_UNAVAILABLE');
    expect((await list(student)).data.find((row) => row.id === id)?.scheduledAt).toBe(
      slot('09:30'),
    );

    const cancelled = await change(student, id, { status: 'cancelled' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data).toMatchObject({
      status: 'cancelled',
      cancelledAt: expect.any(String),
    });
    expect((await change(student, id, { status: 'scheduled' })).status).toBe(409);
    expect((await book(otherStudent, slot('09:30'))).status).toBe(201);
    expect((await book(student, slot('23:30'))).status).toBe(201);
  });
});

describe('concurrent bookings', () => {
  it.each(['teacher', 'student'])(
    'allows exactly one reservation for the same %s and time',
    async (shared) => {
      const start = slot(shared === 'teacher' ? '14:00' : '15:00');
      const results = await Promise.all([
        book(student, start),
        shared === 'teacher' ? book(otherStudent, start) : book(student, start, james),
      ]);
      expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
      expect(results.find((result) => result.status === 409)?.body).toEqual({
        error: { code: 'SLOT_UNAVAILABLE', message: 'This time slot is no longer available.' },
      });
      const { data } = await list(admin, 'pageSize=50&status=scheduled');
      expect(data.filter((row) => row.scheduledAt === start && row.reason === reason)).toHaveLength(
        1,
      );
    },
  );
});

describe('paginated consultation lists', () => {
  it('applies filters before counting, including on a page beyond the end', async () => {
    for (const cookie of [student, admin]) {
      const { data, pagination } = await list(cookie, 'status=cancelled&pageSize=50');
      expect(data.length).toBeGreaterThan(0);
      expect(data.every((row) => row.status === 'cancelled')).toBe(true);
      expect(pagination.total).toBe(data.length);
      const empty = await list(cookie, 'status=cancelled&page=999');
      expect(empty).toEqual({
        data: [],
        pagination: { page: 999, pageSize: 10, total: data.length },
      });
    }
  });

  it('orders by latest start and ID across page boundaries for both roles', async () => {
    for (const cookie of [student, admin]) {
      const all = await list(cookie, 'pageSize=50');
      const sorted = [...all.data].sort(
        (a, b) => b.scheduledAt.localeCompare(a.scheduledAt) || b.id.localeCompare(a.id),
      );
      expect(all.data).toEqual(sorted);
      expect(all.pagination.total).toBe(all.data.length);
      const first = await list(cookie, 'pageSize=2');
      const second = await list(cookie, 'pageSize=2&page=2');
      expect([...first.data, ...second.data]).toEqual(sorted.slice(0, 4));
    }
    const mine = (await list(student, 'pageSize=50')).data;
    const theirs = (await list(otherStudent, 'pageSize=50')).data;
    const all = (await list(admin, 'pageSize=50')).data;
    expect(mine.some((row) => theirs.some((other) => other.id === row.id))).toBe(false);
    expect(all).toEqual(expect.arrayContaining([...mine, ...theirs]));
    for (const row of all) {
      expect(row).not.toHaveProperty('studentId');
      expect(row).not.toHaveProperty('email');
    }
  });
});
