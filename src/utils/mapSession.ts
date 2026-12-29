import {
  SESSION_CATEGORIES,
  type SessionCategory,
  type TutoringSession,
} from '@/types/tutoring';
import type { SessionRow } from '@/types/database';
import { formatSchedule } from '@/utils/dateTime';

const COLOR_FALLBACK = '#2563EB';

function toCategory(value: string): SessionCategory {
  const match = SESSION_CATEGORIES.find(
    (category) => category.toLowerCase() === value.trim().toLowerCase(),
  );
  return match ?? 'Programming';
}

/** "Ana Cruz, BSIT 4" to a tutor name and a program label. */
function splitTutor(tutor: string): { name: string; program: string } {
  const [namePart, ...rest] = tutor.split(',');
  return {
    name: namePart.trim(),
    program: rest.join(',').trim(),
  };
}

/** Turns a database row into the view model used by the existing UI. */
export function mapSessionRow(
  row: SessionRow,
  bookedSessionIds: ReadonlySet<number>,
): TutoringSession {
  const tutor = splitTutor(row.tutor);
  return {
    id: row.id,
    subject: row.subject,
    tutorName: tutor.name,
    tutorProgram: tutor.program,
    category: toCategory(row.category),
    schedule: formatSchedule(row.day, row.start_time, row.end_time),
    room: row.room,
    description: row.description,
    seats: row.seats,
    isBooked: bookedSessionIds.has(row.id),
    color: row.color || COLOR_FALLBACK,
    day: row.day,
    startTime: row.start_time,
    endTime: row.end_time,
    latitude: row.lat,
    longitude: row.lng,
  };
}
