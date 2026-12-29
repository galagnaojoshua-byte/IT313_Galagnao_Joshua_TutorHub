import { hasConflict, parseTimeToMinutes } from '@/utils/conflict';
import type { ScheduleSlot } from '@/utils/conflict';

const booked: ScheduleSlot[] = [
  { id: 1, date: 'Mon', startTime: '15:00', endTime: '16:30' },
  { id: 2, date: 'Tue', startTime: '13:00', endTime: '15:00' },
];

describe('parseTimeToMinutes', () => {
  it('reads HH:MM and HH:MM:SS', () => {
    expect(parseTimeToMinutes('15:00')).toBe(900);
    expect(parseTimeToMinutes('15:30:00')).toBe(930);
    expect(parseTimeToMinutes('00:05')).toBe(5);
  });

  it('returns null for invalid input', () => {
    expect(parseTimeToMinutes('25:00')).toBeNull();
    expect(parseTimeToMinutes('abc')).toBeNull();
  });
});

describe('hasConflict', () => {
  it('detects a partially overlapping session on the same day', () => {
    const result = hasConflict(
      { id: 9, date: 'Mon', startTime: '16:00', endTime: '17:00' },
      booked,
    );
    expect(result?.id).toBe(1);
  });

  it('detects a session that fully contains a booked session', () => {
    const result = hasConflict(
      { id: 9, date: 'Mon', startTime: '14:00', endTime: '17:00' },
      booked,
    );
    expect(result?.id).toBe(1);
  });

  it('ignores different days at the same time', () => {
    const result = hasConflict(
      { id: 9, date: 'Wed', startTime: '15:00', endTime: '16:30' },
      booked,
    );
    expect(result).toBeNull();
  });

  it('does not conflict when one session ends as the other starts', () => {
    const after = hasConflict(
      { id: 9, date: 'Mon', startTime: '16:30', endTime: '18:00' },
      booked,
    );
    const before = hasConflict(
      { id: 9, date: 'Mon', startTime: '13:00', endTime: '15:00' },
      booked,
    );
    expect(after).toBeNull();
    expect(before).toBeNull();
  });

  it('skips the candidate itself', () => {
    const result = hasConflict(
      { id: 1, date: 'Mon', startTime: '15:00', endTime: '16:30' },
      booked,
    );
    expect(result).toBeNull();
  });

  it('is case-insensitive for the date key', () => {
    const result = hasConflict(
      { id: 9, date: 'mon', startTime: '15:15', endTime: '16:00' },
      booked,
    );
    expect(result?.id).toBe(1);
  });

  it('returns null for an empty booking list', () => {
    expect(
      hasConflict({ id: 9, date: 'Mon', startTime: '09:00', endTime: '10:00' }, []),
    ).toBeNull();
  });
});
