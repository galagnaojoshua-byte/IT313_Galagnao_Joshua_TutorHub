import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import { useQueryClient } from '@tanstack/react-query';

import { PrimaryButton } from '@/components/PrimaryButton';
import { SessionCard } from '@/components/SessionCard';
import { StatusView } from '@/components/StatusView';
import {
  queryKeys,
  useMyBookingsQuery,
} from '@/hooks/useTutorHubData';
import { cancelBooking, checkInBooking, describeBookingStatus } from '@/lib/api';
import type { RootStackParamList } from '@/navigation/types';
import type { BookingWithSession } from '@/types/database';
import { mapSessionRow } from '@/utils/mapSession';
import { formatSchedule, nextSessionStart } from '@/utils/dateTime';
import { describeDataError } from '@/utils/errors';
import { CHECK_IN_RADIUS_METERS, haversineDistanceMeters } from '@/utils/geo';
import {
  cancelSessionReminder,
  getReminderId,
  requestNotificationPermission,
  scheduleSessionReminder,
} from '@/utils/notifications';
import { colors, radius, spacing, typography } from '@/utils/theme';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function MyBookingsScreen() {
  const navigation = useNavigation<Navigation>();
  const queryClient = useQueryClient();
  const bookingsQuery = useMyBookingsQuery();

  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [reminders, setReminders] = useState<Record<string, boolean>>({});

  const bookings = bookingsQuery.data ?? [];

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const entries = await Promise.all(
        bookings.map(async (item) => {
          const id = await getReminderId(item.booking.id);
          return [item.booking.id, id !== null] as const;
        }),
      );
      if (isMounted) {
        setReminders(Object.fromEntries(entries));
      }
    };
    void load();
    return () => {
      isMounted = false;
    };
  }, [bookings]);

  const refreshAll = useCallback(() => {
    void bookingsQuery.refetch();
  }, [bookingsQuery]);

  const handleCancel = useCallback(
    (item: BookingWithSession) => {
      const subject = item.session?.subject ?? 'this session';
      Alert.alert(
        'Cancel booking?',
        `Your booking for ${subject} will be cancelled.`,
        [
          { text: 'Keep booking', style: 'cancel' },
          {
            text: 'Cancel booking',
            style: 'destructive',
            onPress: async () => {
              setBusyBookingId(item.booking.id);
              try {
                await cancelBooking(item.booking.id);
                await cancelSessionReminder(item.booking.id);
                await queryClient.invalidateQueries({
                  queryKey: queryKeys.bookings(item.booking.user_id),
                });
                await queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
              } catch (error) {
                Alert.alert(
                  'Cannot cancel',
                  error instanceof Error ? error.message : 'Please try again.',
                );
              } finally {
                setBusyBookingId(null);
              }
            },
          },
        ],
      );
    },
    [queryClient],
  );

  const handleCheckIn = useCallback(
    async (item: BookingWithSession) => {
      const session = item.session;
      if (!session) {
        Alert.alert('Check-in unavailable', 'This session is no longer listed.');
        return;
      }
      if (session.lat === null || session.lng === null) {
        Alert.alert(
          'Check-in unavailable',
          'The room has no saved location yet. Ask your tutor to update it.',
        );
        return;
      }

      setBusyBookingId(item.booking.id);
      try {
        const servicesOn = await Location.hasServicesEnabledAsync();
        if (!servicesOn) {
          Alert.alert('Location is off', 'Turn on location services, then try again.');
          return;
        }

        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Location permission needed',
            'Allow location access to check in near the tutoring room.',
            [
              { text: 'Not now', style: 'cancel' },
              {
                text: 'Open settings',
                onPress: () => {
                  void Linking.openSettings();
                },
              },
            ],
          );
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const distance = haversineDistanceMeters(
          position.coords.latitude,
          position.coords.longitude,
          session.lat,
          session.lng,
        );

        if (distance > CHECK_IN_RADIUS_METERS) {
          Alert.alert(
            'Too far from the room',
            `You are about ${Math.round(distance)} meters away. You can check in within ${CHECK_IN_RADIUS_METERS} meters of ${session.room}.`,
          );
          return;
        }

        await checkInBooking(item.booking.id);
        await queryClient.invalidateQueries({
          queryKey: queryKeys.bookings(item.booking.user_id),
        });
        Alert.alert('Checked in', `Welcome to ${session.room}. Enjoy your session.`);
      } catch (error) {
        Alert.alert(
          'Check-in failed',
          error instanceof Error ? error.message : 'Please try again.',
        );
      } finally {
        setBusyBookingId(null);
      }
    },
    [queryClient],
  );

  const handleReminder = useCallback(
    async (item: BookingWithSession) => {
      const session = item.session;
      if (!session) {
        return;
      }
      const bookingId = item.booking.id;

      if (reminders[bookingId]) {
        await cancelSessionReminder(bookingId);
        setReminders((current) => ({ ...current, [bookingId]: false }));
        Alert.alert('Reminder cancelled', 'You will not get a reminder for this session.');
        return;
      }

      try {
        const granted = await requestNotificationPermission();
        if (!granted) {
          Alert.alert(
            'Notifications are off',
            'Allow notifications in your phone settings to use reminders.',
            [
              { text: 'OK', style: 'cancel' },
              {
                text: 'Open settings',
                onPress: () => {
                  void Linking.openSettings();
                },
              },
            ],
          );
          return;
        }

        const start = nextSessionStart(session.day, session.start_time);
        if (!start) {
          Alert.alert('Reminder unavailable', 'The session time is not valid.');
          return;
        }

        const when = new Date(start.getTime() - 30 * 60 * 1000);
        if (when.getTime() <= Date.now()) {
          Alert.alert(
            'No reminder needed',
            'This session starts in less than 30 minutes.',
          );
          return;
        }

        await scheduleSessionReminder({
          bookingId,
          subject: session.subject,
          room: session.room,
          when,
        });
        setReminders((current) => ({ ...current, [bookingId]: true }));
        Alert.alert(
          'Reminder set',
          `We will remind you 30 minutes before ${session.subject} in ${session.room}.`,
        );
      } catch (error) {
        Alert.alert(
          'Reminder failed',
          error instanceof Error ? error.message : 'Please try again.',
        );
      }
    },
    [reminders],
  );

  const renderItem = useCallback(
    ({ item }: { item: BookingWithSession }) => {
      if (!item.session) {
        return (
          <View style={styles.missingCard}>
            <Text style={styles.missingText}>
              This session was removed. Cancel the booking to clean it up.
            </Text>
          </View>
        );
      }

      const session = mapSessionRow(item.session, new Set([item.session.id]));
      const isCancelled = item.booking.status === 'cancelled';
      const isBusy = busyBookingId === item.booking.id;

      return (
        <View style={styles.cardWrapper}>
          <SessionCard
            session={session}
            onPress={() =>
              navigation.navigate('SessionDetails', { sessionId: session.id })
            }
          />

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusChip,
                isCancelled ? styles.statusCancelled : styles.statusConfirmed,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  isCancelled ? styles.statusTextCancelled : styles.statusTextConfirmed,
                ]}
              >
                {describeBookingStatus(item.booking.status)}
              </Text>
            </View>
            {item.booking.checked_in ? (
              <View style={styles.checkedChip}>
                <Text style={styles.checkedText}>Checked in</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.detail}>Topic: {item.booking.topic ?? 'Not specified'}</Text>
          <Text style={styles.detail}>Student ID: {item.booking.student_id ?? 'Not set'}</Text>
          <Text style={styles.detail}>
            Schedule: {formatSchedule(item.session.day, item.session.start_time, item.session.end_time)}
          </Text>

          {isBusy ? (
            <ActivityIndicator color={colors.navy} style={styles.busy} />
          ) : (
            <View style={styles.actions}>
              {!isCancelled ? (
                <View style={styles.actionItem}>
                  <PrimaryButton
                    title={item.booking.checked_in ? 'Checked in' : 'Check in'}
                    variant="secondary"
                    disabled={item.booking.checked_in}
                    onPress={() => {
                      void handleCheckIn(item);
                    }}
                  />
                </View>
              ) : null}
              {!isCancelled ? (
                <View style={styles.actionItem}>
                  <PrimaryButton
                    title={reminders[item.booking.id] ? 'Cancel reminder' : 'Remind me'}
                    variant="secondary"
                    onPress={() => {
                      void handleReminder(item);
                    }}
                  />
                </View>
              ) : null}
              {!isCancelled ? (
                <View style={styles.actionItem}>
                  <PrimaryButton
                    title="Cancel booking"
                    variant="secondary"
                    onPress={() => handleCancel(item)}
                  />
                </View>
              ) : null}
            </View>
          )}
        </View>
      );
    },
    [navigation, busyBookingId, reminders, handleCheckIn, handleReminder, handleCancel],
  );

  const renderBody = () => {
    if (bookingsQuery.isLoading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.navy} />
          <Text style={styles.centeredText}>Loading your bookings...</Text>
        </View>
      );
    }

    if (bookingsQuery.isError) {
      return (
        <View style={styles.centered}>
          <StatusView
            icon="📡"
            title="Cannot load bookings"
            message={describeDataError(bookingsQuery.error)}
          />
          <View style={styles.retry}>
            <PrimaryButton title="Try again" onPress={refreshAll} />
          </View>
        </View>
      );
    }

    return (
      <FlatList
        data={bookings}
        keyExtractor={(item) => item.booking.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={bookingsQuery.isRefetching}
            onRefresh={refreshAll}
            tintColor={colors.navy}
            colors={[colors.navy]}
          />
        }
        ListHeaderComponent={
          bookings.length > 0 ? (
            <Text style={styles.count}>
              {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          <StatusView
            icon="📅"
            title="No bookings yet"
            message="Open the Sessions tab, pick a subject and book your first tutoring slot."
          />
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>Your confirmed tutoring slots</Text>
      </View>
      {renderBody()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  subtitle: {
    marginTop: 2,
    fontSize: typography.small,
    color: '#B9C8DE',
  },
  listContent: {
    padding: spacing.lg,
    flexGrow: 1,
  },
  count: {
    fontSize: typography.small,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.md,
  },
  cardWrapper: {
    marginBottom: spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: -spacing.sm,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  statusChip: {
    borderRadius: radius.pill,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    marginRight: spacing.sm,
  },
  statusConfirmed: {
    backgroundColor: colors.successSoft,
  },
  statusCancelled: {
    backgroundColor: '#FDECEA',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextConfirmed: {
    color: colors.success,
  },
  statusTextCancelled: {
    color: colors.danger,
  },
  checkedChip: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
  },
  checkedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
  detail: {
    paddingHorizontal: spacing.sm,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 2,
  },
  busy: {
    marginTop: spacing.md,
  },
  actions: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionItem: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  missingCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  missingText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  centeredText: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.textMuted,
  },
  retry: {
    alignSelf: 'stretch',
    paddingHorizontal: spacing.xl,
  },
});
