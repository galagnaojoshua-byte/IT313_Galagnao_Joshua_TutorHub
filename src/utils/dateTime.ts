import { parseTimeToMinutes } from '@/utils/conflict';

const WEEKDAY_INDEX: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
};

/** "15:30" or "15:30:00" to "3:30 PM". */
export function formatTime(value: string): string {
  const minutes = parseTimeToMinutes(value);
  if (minutes === null) {
    return value;
  }
  const hours24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

/** "Mon", "15:00", "16:30" to "Mon - 3:00 PM to 4:30 PM". */
export function formatSchedule(day: string, startTime: string, endTime: string): string {
  return `${day} - ${formatTime(startTime)} to ${formatTime(endTime)}`;
}

/** ISO timestamp to "Dec 14, 2026". */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** Next date (today or later) that falls on the given weekday label. */
export function nextWeekdayDate(day: string, from: Date = new Date()): Date {
  const target = WEEKDAY_INDEX[day.trim().slice(0, 3).toLowerCase()];
  if (target === undefined) {
    return new Date(from.getTime() + 24 * 60 * 60 * 1000);
  }
  const result = new Date(from.getTime());
  const diff = (target - from.getDay() + 7) % 7;
  result.setDate(result.getDate() + diff);
  return result;
}

/** Builds the next start Date for a weekly session. */
export function nextSessionStart(
  day: string,
  startTime: string,
  from: Date = new Date(),
): Date | null {
  const minutes = parseTimeToMinutes(startTime);
  if (minutes === null) {
    return null;
  }
  const result = nextWeekdayDate(day, from);
  result.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  if (result.getTime() <= from.getTime()) {
    result.setDate(result.getDate() + 7);
  }
  return result;
}
