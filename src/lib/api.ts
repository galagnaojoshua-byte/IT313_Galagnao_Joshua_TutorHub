import { supabase } from '@/lib/supabase';
import { base64ToBytes } from '@/utils/base64';
import { logDataError } from '@/utils/errors';
import type {
  BookingRow,
  BookingStatus,
  BookingWithSession,
  ProfileRow,
  SessionRow,
} from '@/types/database';

/** Reads all tutoring sessions from the database. */
export async function fetchSessions(): Promise<SessionRow[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    logDataError('fetchSessions', error);
    throw new Error(error.message);
  }
  return (data ?? []) as SessionRow[];
}

/** Reads the signed-in student's bookings together with their sessions. */
export async function fetchMyBookings(userId: string): Promise<BookingWithSession[]> {
  const { data: bookingData, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    logDataError('fetchMyBookings', error);
    throw new Error(error.message);
  }
  const bookings = (bookingData ?? []) as BookingRow[];
  if (bookings.length === 0) {
    return [];
  }

  const sessionIds = Array.from(new Set(bookings.map((booking) => booking.session_id)));
  const { data: sessions, error: sessionError } = await supabase
    .from('sessions')
    .select('*')
    .in('id', sessionIds);

  if (sessionError) {
    logDataError('fetchMyBookings.sessions', sessionError);
    throw new Error(sessionError.message);
  }

  const sessionRows = (sessions ?? []) as SessionRow[];
  const sessionById = new Map(sessionRows.map((session) => [session.id, session]));

  return bookings.map((booking) => ({
    booking,
    session: sessionById.get(booking.session_id) ?? null,
  }));
}

interface CreateBookingInput {
  userId: string;
  sessionId: number;
  topic: string;
  studentId: string;
}

/** Inserts one booking for the signed-in student. */
export async function createBooking(input: CreateBookingInput): Promise<void> {
  const { error } = await supabase.from('bookings').insert({
    user_id: input.userId,
    session_id: input.sessionId,
    status: 'confirmed',
    checked_in: false,
    topic: input.topic,
    student_id: input.studentId,
  });

  if (error) {
    logDataError('createBooking', error);
    if (error.code === '23505') {
      throw new Error('You already booked this session.');
    }
    throw new Error(error.message);
  }
}

/** Marks a booking as cancelled. RLS keeps this to the owner. */
export async function cancelBooking(bookingId: string): Promise<void> {
  const { error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', bookingId);

  if (error) {
    logDataError('cancelBooking', error);
    throw new Error(error.message);
  }
}

/** Marks a booking as checked in after the distance check. */
export async function checkInBooking(bookingId: string): Promise<void> {
  const { error } = await supabase
    .from('bookings')
    .update({ checked_in: true, updated_at: new Date().toISOString() })
    .eq('id', bookingId);

  if (error) {
    logDataError('checkInBooking', error);
    throw new Error(error.message);
  }
}

/** Reads one profile row, or null when the row is not created yet. */
export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    logDataError('fetchProfile', error);
    throw new Error(error.message);
  }
  return (data ?? null) as ProfileRow | null;
}

interface ProfileInput {
  fullName: string;
  bio: string;
}

/** Creates the profile row if it is missing. */
export async function ensureProfile(user: {
  id: string;
  email?: string | null;
  user_metadata?: { full_name?: string } | null;
}): Promise<ProfileRow> {
  const existing = await fetchProfile(user.id);
  if (existing) {
    return existing;
  }

  const fallbackName =
    typeof user.user_metadata?.full_name === 'string' &&
    user.user_metadata.full_name.trim().length > 0
      ? user.user_metadata.full_name.trim()
      : (user.email ?? 'TutorHub Student');

  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      full_name: fallbackName,
      email: user.email ?? null,
    })
    .select('*')
    .single();

  if (error) {
    logDataError('ensureProfile', error);
    throw new Error(error.message);
  }
  return data as ProfileRow;
}

/** Saves edited profile text fields. */
export async function updateProfile(
  userId: string,
  input: ProfileInput,
): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: input.fullName.trim(),
      bio: input.bio.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    logDataError('updateProfile', error);
    throw new Error(error.message);
  }
  return data as ProfileRow;
}

export const AVATAR_BUCKET = 'avatars';
/** Must match the bucket limit in supabase/migrations/0003_avatar_storage.sql. */
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

/** Both file names live in the user's own folder, so old files never pile up. */
const AVATAR_EXTENSIONS = ['jpg', 'png'] as const;
type AvatarExtension = (typeof AVATAR_EXTENSIONS)[number];

function avatarPath(userId: string, extension: AvatarExtension): string {
  return `${userId}/profile.${extension}`;
}

/**
 * Reads the picker MIME type and returns the stored format.
 * Throws a readable message for GIF, WebP, HEIC and similar images.
 */
function avatarFormat(
  mimeType: string | null,
  fileName: string | null,
): { contentType: string; extension: AvatarExtension } {
  const type = (mimeType ?? '').toLowerCase();
  const name = (fileName ?? '').toLowerCase();

  if (type === 'image/png' || (type === '' && name.endsWith('.png'))) {
    return { contentType: 'image/png', extension: 'png' };
  }
  if (
    type === 'image/jpeg' ||
    type === 'image/jpg' ||
    type === '' ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg')
  ) {
    return { contentType: 'image/jpeg', extension: 'jpg' };
  }
  throw new Error('Choose a JPG, JPEG, or PNG image.');
}

/**
 * Uploads an avatar to the public `avatars` bucket and saves its URL.
 *
 * The image arrives as base64 from expo-image-picker and is sent as bytes.
 * FormData is not used: Expo's fetch rejects React Native's { uri } file part
 * with "Unsupported FormDataPart implementation".
 */
export async function uploadAvatar(
  userId: string,
  image: { base64: string; mimeType: string | null; fileName: string | null },
): Promise<ProfileRow> {
  const { contentType, extension } = avatarFormat(image.mimeType, image.fileName);
  const bytes = base64ToBytes(image.base64);

  if (bytes.length === 0) {
    throw new Error('The selected image is empty. Choose another photo.');
  }
  if (bytes.length > AVATAR_MAX_BYTES) {
    throw new Error('The image is larger than 5 MB. Choose a smaller photo.');
  }

  const path = avatarPath(userId, extension);
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType, upsert: true, cacheControl: '3600' });

  if (uploadError) {
    logDataError('uploadAvatar', uploadError);
    throw new Error(uploadError.message);
  }

  // Remove the other format so the folder holds exactly one photo.
  const stalePath = avatarPath(
    userId,
    extension === 'jpg' ? 'png' : 'jpg',
  );
  const { error: cleanupError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .remove([stalePath]);
  if (cleanupError) {
    // Not fatal: the new photo is already uploaded.
    console.warn('TutorHub: could not remove the old avatar.', cleanupError.message);
  }

  const { data: publicUrlData } = supabase.storage
    .from(AVATAR_BUCKET)
    .getPublicUrl(path);
  // The version keeps the Image component from showing the cached photo.
  const avatarUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`;

  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, avatar_url: avatarUrl, updated_at: new Date().toISOString() },
      { onConflict: 'id' },
    )
    .select('*')
    .single();

  if (error) {
    logDataError('uploadAvatar.profile', error);
    throw new Error(error.message);
  }
  return data as ProfileRow;
}

/**
 * Clears the profile photo and then deletes the user's own files.
 * The database is updated first, so a failed file delete never leaves the
 * profile pointing at a missing image.
 */
export async function removeAvatar(userId: string): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: null, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    logDataError('removeAvatar.profile', error);
    throw new Error(error.message);
  }

  const { error: storageError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .remove(AVATAR_EXTENSIONS.map((extension) => avatarPath(userId, extension)));
  if (storageError) {
    console.warn('TutorHub: could not delete the avatar file.', storageError.message);
  }

  return data as ProfileRow;
}

/** Maps a booking status to a readable label. */
export function describeBookingStatus(status: BookingStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmed';
    case 'cancelled':
      return 'Cancelled';
    case 'completed':
      return 'Completed';
    default:
      return status;
  }
}
