/**
 * Schedule conflict detection.
 *
 * A slot's `date` is the day the session happens. Weekly campus sessions use a
 * weekday label ("Mon"), and one-off sessions use an ISO date ("2026-12-14").
 * Only slots with the same date can conflict.
 */
export interface ScheduleSlot {
  id: number | string;
  date: string;
  /** "HH:MM" or "HH:MM:SS" in 24-hour time. */
  startTime: string;
  endTime: string;
}

/** Converts "15:30" or "15:30:00" to minutes after midnight. Null when invalid. */
export function parseTimeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

function normalizedDate(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Returns the first booked slot that overlaps the candidate, or null.
 * Two slots that only touch at a boundary (one ends when the other starts)
 * do not conflict.
 */
export function hasConflict(
  candidate: ScheduleSlot,
  bookedSessions: readonly ScheduleSlot[],
): ScheduleSlot | null {
  const candidateStart = parseTimeToMinutes(candidate.startTime);
  const candidateEnd = parseTimeToMinutes(candidate.endTime);
  if (candidateStart === null || candidateEnd === null) {
    return null;
  }

  const candidateDate = normalizedDate(candidate.date);

  for (const slot of bookedSessions) {
    if (slot.id === candidate.id) {
      continue;
    }
    if (normalizedDate(slot.date) !== candidateDate) {
      continue;
    }
    const slotStart = parseTimeToMinutes(slot.startTime);
    const slotEnd = parseTimeToMinutes(slot.endTime);
    if (slotStart === null || slotEnd === null) {
      continue;
    }
    if (candidateStart < slotEnd && candidateEnd > slotStart) {
      return slot;
    }
  }

  return null;
}
