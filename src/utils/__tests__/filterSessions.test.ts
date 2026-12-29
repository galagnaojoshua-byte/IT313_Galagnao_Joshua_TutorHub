import type { TutoringSession } from '@/types/tutoring';
import { filterSessions } from '@/utils/filterSessions';

function makeSession(overrides: Partial<TutoringSession>): TutoringSession {
  return {
    id: 1,
    subject: 'Data Structures',
    tutorName: 'Ana Cruz',
    tutorProgram: 'BSIT 4',
    category: 'Programming',
    schedule: 'Mon - 3:00 PM to 4:30 PM',
    room: 'ICT Building, Lab 2',
    description: 'Linked lists and trees.',
    seats: 5,
    isBooked: false,
    color: '#2563EB',
    day: 'Mon',
    startTime: '15:00:00',
    endTime: '16:30:00',
    latitude: 8.4542,
    longitude: 124.6319,
    ...overrides,
  };
}

const sessions: TutoringSession[] = [
  makeSession({ id: 1, subject: 'Data Structures', tutorName: 'Ana Cruz', category: 'Programming' }),
  makeSession({ id: 2, subject: 'Calculus 1', tutorName: 'Miguel Santos', category: 'Math' }),
  makeSession({ id: 3, subject: 'Web Development', tutorName: 'Lea Ramos', category: 'Programming' }),
  makeSession({ id: 4, subject: 'General Physics', tutorName: 'Carlo Reyes', category: 'Science' }),
];

describe('filterSessions', () => {
  it('returns every session for an empty query and the All category', () => {
    expect(filterSessions(sessions, '', 'All')).toHaveLength(4);
    expect(filterSessions(sessions, '   ', 'All')).toHaveLength(4);
  });

  it('matches the subject case-insensitively', () => {
    const result = filterSessions(sessions, 'CALCULUS', 'All');
    expect(result.map((item) => item.id)).toEqual([2]);
  });

  it('matches the tutor name', () => {
    const result = filterSessions(sessions, 'lea', 'All');
    expect(result.map((item) => item.id)).toEqual([3]);
  });

  it('applies the category filter alone', () => {
    const result = filterSessions(sessions, '', 'Programming');
    expect(result.map((item) => item.id)).toEqual([1, 3]);
  });

  it('combines search and category', () => {
    expect(filterSessions(sessions, 'web', 'Programming')).toHaveLength(1);
    expect(filterSessions(sessions, 'web', 'Math')).toHaveLength(0);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterSessions(sessions, 'nonexistent', 'All')).toEqual([]);
  });
});
