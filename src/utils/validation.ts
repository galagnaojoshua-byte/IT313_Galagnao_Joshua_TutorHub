import type { BookingFormErrors } from '@/types/tutoring';

export interface BookingFormValues {
  studentId: string;
  topic: string;
}

/**
 * Pure validation for the booking form.
 * Student ID must be exactly 10 digits. Topic needs at least 5 characters.
 */
export function validateBooking(values: BookingFormValues): BookingFormErrors {
  const errors: BookingFormErrors = {};
  const studentId = values.studentId.trim();
  const topic = values.topic.trim();

  if (studentId.length === 0) {
    errors.studentId = 'Student ID is required.';
  } else if (!/^\d{10}$/.test(studentId)) {
    errors.studentId = 'Student ID must be exactly 10 digits.';
  }

  if (topic.length === 0) {
    errors.topic = 'Topic is required.';
  } else if (topic.length < 5) {
    errors.topic = 'Topic must be at least 5 characters.';
  }

  return errors;
}

/** True when the errors object holds at least one message. */
export function hasErrors(errors: BookingFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
