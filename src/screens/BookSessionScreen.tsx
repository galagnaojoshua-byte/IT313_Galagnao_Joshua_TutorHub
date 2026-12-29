import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import { FormField } from '@/components/FormField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { StatusView } from '@/components/StatusView';
import { useAuth } from '@/context/AuthContext';
import {
  bookedSessionIds,
  queryKeys,
  useMyBookingsQuery,
  useSessionsQuery,
} from '@/hooks/useTutorHubData';
import { createBooking } from '@/lib/api';
import type { RootStackParamList } from '@/navigation/types';
import type { BookingFormErrors, TutoringSession } from '@/types/tutoring';
import { hasErrors, validateBooking } from '@/utils/validation';
import { formatSchedule } from '@/utils/dateTime';
import { hasConflict } from '@/utils/conflict';
import { mapSessionRow } from '@/utils/mapSession';
import { colors, radius, spacing, typography } from '@/utils/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'BookSession'>;

const DAY_NAMES: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

function dayLabel(day: string): string {
  return DAY_NAMES[day.trim().slice(0, 3).toLowerCase()] ?? day;
}

export function BookSessionScreen({ route, navigation }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const sessionsQuery = useSessionsQuery();
  const bookingsQuery = useMyBookingsQuery();

  const [studentId, setStudentId] = useState('');
  const [topic, setTopic] = useState('');
  const [errors, setErrors] = useState<BookingFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const bookedIds = useMemo(
    () => bookedSessionIds(bookingsQuery.data),
    [bookingsQuery.data],
  );

  const session = useMemo<TutoringSession | undefined>(() => {
    const row = (sessionsQuery.data ?? []).find(
      (item) => item.id === route.params.sessionId,
    );
    return row ? mapSessionRow(row, bookedIds) : undefined;
  }, [sessionsQuery.data, bookedIds, route.params.sessionId]);

  const alreadyBooked = bookedIds.has(route.params.sessionId);

  /** Finds a session the student booked that overlaps this one. */
  const findConflictingSession = useCallback((): {
    conflict: TutoringSession;
    slotLabel: string;
  } | null => {
    if (!session) {
      return null;
    }
    const confirmed = (bookingsQuery.data ?? []).filter(
      (item) => item.booking.status === 'confirmed' && item.session,
    );
    const slots = confirmed.map((item) => ({
      id: item.booking.session_id,
      date: item.session?.day ?? '',
      startTime: item.session?.start_time ?? '',
      endTime: item.session?.end_time ?? '',
    }));

    const conflict = hasConflict(
      {
        id: session.id,
        date: session.day,
        startTime: session.startTime,
        endTime: session.endTime,
      },
      slots,
    );
    if (!conflict) {
      return null;
    }

    const match = confirmed.find((item) => item.booking.session_id === conflict.id);
    if (!match || !match.session) {
      return null;
    }

    return {
      conflict: mapSessionRow(match.session, bookedIds),
      slotLabel: formatSchedule(match.session.day, match.session.start_time, match.session.end_time),
    };
  }, [session, bookingsQuery.data, bookedIds]);

  const saveBooking = useCallback(
    async (skipConflictCheck: boolean) => {
      if (!session || !user) {
        return;
      }

      const nextErrors = validateBooking({ studentId, topic });
      setErrors(nextErrors);
      setFormError(null);
      if (hasErrors(nextErrors) || alreadyBooked) {
        return;
      }

      if (!skipConflictCheck) {
        const found = findConflictingSession();
        if (found) {
          Alert.alert(
            'Schedule conflict',
            `You already booked ${found.conflict.subject} on ${dayLabel(found.conflict.day)} (${found.slotLabel}). This session overlaps that time.`,
            [
              { text: 'Go back', style: 'cancel' },
              {
                text: 'Book anyway',
                onPress: () => {
                  void saveBooking(true);
                },
              },
            ],
          );
          return;
        }
      }

      setIsSubmitting(true);
      try {
        await createBooking({
          userId: user.id,
          sessionId: session.id,
          topic: topic.trim(),
          studentId: studentId.trim(),
        });
        await queryClient.invalidateQueries({ queryKey: queryKeys.bookings(user.id) });
        await queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
        setSubmitted(true);
      } catch (error) {
        setFormError(
          error instanceof Error ? error.message : 'Booking failed. Please try again.',
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      session,
      user,
      studentId,
      topic,
      alreadyBooked,
      findConflictingSession,
      queryClient,
    ],
  );

  if (sessionsQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.navy} />
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <StatusView
          icon="⚠️"
          title="Session not found"
          message="Close this form and pick another session."
        />
      </SafeAreaView>
    );
  }

  if (submitted) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <StatusView
          icon="✅"
          tone="success"
          title="Booking confirmed"
          message={`You booked ${session.subject} with ${session.tutorName}. Open the My Bookings tab to see it.`}
        />
        <View style={styles.successFooter}>
          <PrimaryButton title="Done" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>Booking for</Text>
            <Text style={styles.summarySubject}>{session.subject}</Text>
            <Text style={styles.summaryMeta}>
              {session.tutorName} - {session.schedule}
            </Text>
          </View>

          <FormField
            label="Student ID"
            value={studentId}
            onChangeText={(text) => {
              setStudentId(text.replace(/[^0-9]/g, ''));
              setErrors((current) => ({ ...current, studentId: undefined }));
            }}
            placeholder="10-digit student ID"
            keyboardType="number-pad"
            maxLength={10}
            error={errors.studentId}
          />

          <FormField
            label="Topic to discuss"
            value={topic}
            onChangeText={(text) => {
              setTopic(text);
              setErrors((current) => ({ ...current, topic: undefined }));
            }}
            placeholder="Example: linked lists and tree traversal"
            multiline
            autoCapitalize="sentences"
            maxLength={200}
            error={errors.topic}
          />

          <Text style={styles.hint}>
            Your tutor will prepare materials for this topic before the session.
          </Text>

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          {alreadyBooked ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                You already booked this session. Check the My Bookings tab.
              </Text>
            </View>
          ) : null}

          <View style={styles.submit}>
            <PrimaryButton
              title="Confirm Booking"
              onPress={() => {
                void saveBooking(false);
              }}
              loading={isSubmitting}
              disabled={isSubmitting || alreadyBooked}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl * 2,
  },
  summary: {
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B9C8DE',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summarySubject: {
    marginTop: spacing.xs,
    fontSize: typography.subtitle,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  summaryMeta: {
    marginTop: 2,
    fontSize: 12,
    color: '#B9C8DE',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  errorBox: {
    marginTop: spacing.md,
    backgroundColor: '#FDECEA',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  submit: {
    marginTop: spacing.lg,
  },
  successFooter: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
