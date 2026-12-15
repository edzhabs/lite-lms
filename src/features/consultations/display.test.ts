import { describe, expect, it } from 'vitest';
import {
  actionsFor,
  displayDate,
  groupSlots,
  listSearch,
  localDate,
  readFilters,
  timeRange,
} from './display';

describe('student actions', () => {
  const scheduledAt = '2030-01-15T10:00:00Z';
  const end = Date.parse('2030-01-15T10:30:00Z');

  it.each([end - 3600000, end - 1])(
    'can move or cancel but cannot complete before the end (%i)',
    (now) => {
      expect(actionsFor({ status: 'scheduled', scheduledAt }, now)).toEqual({
        canManage: true,
        canComplete: false,
        canReopen: false,
      });
    },
  );

  it('shows completion at the exact end and retains the other scheduled actions', () => {
    expect(actionsFor({ status: 'scheduled', scheduledAt }, end)).toEqual({
      canManage: true,
      canComplete: true,
      canReopen: false,
    });
  });

  it('only offers reopening for completed consultations and no actions after cancellation', () => {
    expect(actionsFor({ status: 'completed', scheduledAt }, end)).toEqual({
      canManage: false,
      canComplete: false,
      canReopen: true,
    });
    expect(actionsFor({ status: 'cancelled', scheduledAt }, end)).toEqual({
      canManage: false,
      canComplete: false,
      canReopen: false,
    });
  });
});

describe('local consultation times', () => {
  const zone = 'Australia/Sydney';
  it('uses the selected calendar date even when the UTC day differs', () => {
    const start = '2030-01-01T13:00:00Z';
    expect(localDate(Date.parse(start), zone)).toBe('2030-01-02');
    expect(displayDate(start, zone)).toContain('2 Jan 2030');
    expect(localDate(Date.parse(start), 'America/New_York')).toBe('2030-01-01');
  });

  it('identifies a booking crossing local midnight', () => {
    expect(timeRange('2030-01-01T12:30:00Z', zone)).toContain('(+1 day)');
    expect(timeRange('2030-01-01T12:00:00Z', zone)).not.toContain('(+1 day)');
  });

  it('distinguishes repeated times in the list and picker when clocks turn back', () => {
    for (const includeOffset of [true, false]) {
      expect(timeRange('2027-04-03T15:00:00Z', zone, includeOffset)).toContain('GMT+11');
      expect(timeRange('2027-04-03T16:00:00Z', zone, includeOffset)).toContain('GMT+10');
    }
    const crossing = timeRange('2027-04-03T15:30:00Z', zone);
    expect(crossing).toContain('GMT+11');
    expect(crossing).toContain('GMT+10');
  });

  it('groups by local hour and preserves the UTC instants, including quarter-hour offsets', () => {
    const slots = [
      '2030-01-01T00:00:00Z',
      '2030-01-01T00:30:00Z',
      '2030-01-01T06:30:00Z',
      '2030-01-01T07:00:00Z',
    ];
    expect(groupSlots(slots, 'Asia/Kathmandu')).toEqual([
      ['Overnight', slots.slice(0, 1)],
      ['Morning', slots.slice(1, 2)],
      ['Afternoon', slots.slice(2)],
    ]);
    expect(timeRange(slots[0], 'Asia/Kathmandu', true)).toContain('GMT+5:45');
    expect(groupSlots([], zone)).toEqual([]);
  });
});

describe('dashboard navigation', () => {
  it('carries the selected status and page without forwarding other parameters', () => {
    const filters = readFilters(new URLSearchParams('page=3&status=completed&next=elsewhere'));
    expect(listSearch(filters)).toBe('?status=completed&page=3');
    expect(listSearch({ ...filters, page: 1 })).toBe('?status=completed');
  });

  it('uses safe defaults for an invalid page or status', () => {
    const filters = readFilters(new URLSearchParams('page=-1&status=unknown'));
    expect(filters).toEqual({ page: 1, pageSize: 10 });
    expect(listSearch(filters)).toBe('');
  });
});
