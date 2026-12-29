import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { fetchMyBookings, fetchProfile, fetchSessions } from '@/lib/api';
import type { BookingWithSession, ProfileRow, SessionRow } from '@/types/database';

export const queryKeys = {
  sessions: ['sessions'] as const,
  bookings: (userId: string) => ['bookings', userId] as const,
  profile: (userId: string) => ['profile', userId] as const,
};

/** All tutoring sessions. Retries once, then shows the error state. */
export function useSessionsQuery() {
  return useQuery<SessionRow[], Error>({
    queryKey: queryKeys.sessions,
    queryFn: fetchSessions,
    staleTime: 30_000,
  });
}

/** The signed-in student's bookings. */
export function useMyBookingsQuery() {
  const { user } = useAuth();
  return useQuery<BookingWithSession[], Error>({
    queryKey: queryKeys.bookings(user?.id ?? 'anonymous'),
    queryFn: () => fetchMyBookings(user?.id ?? ''),
    enabled: Boolean(user?.id),
  });
}

/** The signed-in student's profile row. */
export function useProfileQuery() {
  const { user } = useAuth();
  return useQuery<ProfileRow | null, Error>({
    queryKey: queryKeys.profile(user?.id ?? 'anonymous'),
    queryFn: () => fetchProfile(user?.id ?? ''),
    enabled: Boolean(user?.id),
  });
}

/** Ids of sessions the student already booked, ignoring cancelled bookings. */
export function bookedSessionIds(bookings: BookingWithSession[] | undefined): Set<number> {
  const ids = new Set<number>();
  for (const item of bookings ?? []) {
    if (item.booking.status === 'confirmed') {
      ids.add(item.booking.session_id);
    }
  }
  return ids;
}
