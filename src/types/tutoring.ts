/**
 * View-model types for TutorHub.
 * Database row types live in `src/types/database.ts`.
 */

/** Categories used to group tutoring sessions. */
export const SESSION_CATEGORIES = [
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
] as const;

export type SessionCategory = (typeof SESSION_CATEGORIES)[number];

/** Filter value for the category chips: one category, or every category. */
export type CategoryFilter = 'All' | SessionCategory;

export const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  'All',
  ...SESSION_CATEGORIES,
];

/** A tutoring session shaped for the existing card and detail UI. */
export interface TutoringSession {
  id: number;
  subject: string;
  tutorName: string;
  /** Tutor's program and year level, e.g. "BSIT 4". */
  tutorProgram: string;
  category: SessionCategory;
  /** Day and time, e.g. "Mon - 3:00 PM to 4:30 PM". */
  schedule: string;
  room: string;
  description: string;
  /** Number of free seats left. */
  seats: number;
  /** True when the student already holds a confirmed booking. */
  isBooked: boolean;
  /** Accent color used by the avatar circle on the session card. */
  color: string;
  /** Weekday label, used for schedule conflict checks and reminders. */
  day: string;
  /** "HH:MM:SS" in 24-hour time. */
  startTime: string;
  /** "HH:MM:SS" in 24-hour time. */
  endTime: string;
  latitude: number | null;
  longitude: number | null;
}

/** Field errors for the booking form. */
export interface BookingFormErrors {
  studentId?: string;
  topic?: string;
}
