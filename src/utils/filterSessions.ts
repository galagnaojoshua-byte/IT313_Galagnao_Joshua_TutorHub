import type { CategoryFilter, TutoringSession } from '@/types/tutoring';

/**
 * Pure filter function: returns the sessions that match the search text and
 * the selected category. Search is case-insensitive and matches the subject
 * or the tutor name. Both filters apply together.
 */
export function filterSessions(
  sessions: readonly TutoringSession[],
  query: string,
  category: CategoryFilter,
): TutoringSession[] {
  const needle = query.trim().toLowerCase();

  return sessions.filter((session) => {
    const matchesCategory = category === 'All' || session.category === category;
    if (!matchesCategory) {
      return false;
    }
    if (needle.length === 0) {
      return true;
    }
    const subjectMatch = session.subject.toLowerCase().includes(needle);
    const tutorMatch = session.tutorName.toLowerCase().includes(needle);
    return subjectMatch || tutorMatch;
  });
}
