/** Row types that match the Supabase tables used by TutorHub. */

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface SessionRow {
  id: number;
  subject: string;
  tutor: string;
  category: string;
  description: string;
  day: string;
  start_time: string;
  end_time: string;
  room: string;
  lat: number | null;
  lng: number | null;
  seats: number;
  color: string;
  created_at: string;
}

export interface BookingRow {
  id: string;
  user_id: string;
  session_id: number;
  status: BookingStatus;
  checked_in: boolean;
  topic: string | null;
  student_id: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface BookingWithSession {
  booking: BookingRow;
  session: SessionRow | null;
}

export interface ProfileInsert {
  id: string;
  full_name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
}

export interface ProfileUpdate {
  full_name?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  email?: string | null;
  updated_at?: string;
}

export interface SessionInsert {
  subject: string;
  tutor: string;
  category: string;
  description: string;
  day: string;
  start_time: string;
  end_time: string;
  room: string;
  lat?: number | null;
  lng?: number | null;
  seats: number;
  color: string;
}

export interface BookingInsert {
  user_id: string;
  session_id: number;
  status?: BookingStatus;
  checked_in?: boolean;
  topic?: string | null;
  student_id?: string | null;
}

export interface BookingUpdate {
  status?: BookingStatus;
  checked_in?: boolean;
  updated_at?: string;
}
