import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { PrimaryButton } from '@/components/PrimaryButton';
import { StatusView } from '@/components/StatusView';
import { bookedSessionIds, useMyBookingsQuery, useSessionsQuery } from '@/hooks/useTutorHubData';
import type { RootStackParamList } from '@/navigation/types';
import { mapSessionRow } from '@/utils/mapSession';
import { cardShadow, colors, radius, spacing, typography } from '@/utils/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'SessionDetails'>;

interface InfoRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={colors.navySoft} />
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export function SessionDetailsScreen({ route, navigation }: Props) {
  const sessionsQuery = useSessionsQuery();
  const bookingsQuery = useMyBookingsQuery();

  const bookedIds = useMemo(
    () => bookedSessionIds(bookingsQuery.data),
    [bookingsQuery.data],
  );

  const session = useMemo(() => {
    const row = (sessionsQuery.data ?? []).find(
      (item) => item.id === route.params.sessionId,
    );
    return row ? mapSessionRow(row, bookedIds) : undefined;
  }, [sessionsQuery.data, bookedIds, route.params.sessionId]);

  if (sessionsQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.navy} />
        </View>
      </SafeAreaView>
    );
  }

  if (sessionsQuery.isError) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <StatusView
          icon="📡"
          title="Cannot load this session"
          message={sessionsQuery.error.message}
        />
        <View style={styles.errorAction}>
          <PrimaryButton
            title="Try again"
            onPress={() => void sessionsQuery.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <StatusView
          icon="⚠️"
          title="Session not found"
          message="This session is no longer listed. Go back and pick another one."
        />
      </SafeAreaView>
    );
  }

  const initial = session.subject.charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroCard}>
          <View style={[styles.avatar, { backgroundColor: session.color }]}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.heroText}>
            <Text style={styles.subject}>{session.subject}</Text>
            <Text style={styles.tutor}>
              {session.tutorName}
              {session.tutorProgram ? ` - ${session.tutorProgram}` : ''}
            </Text>
          </View>
          {session.isBooked ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Booked</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <InfoRow icon="pricetag-outline" label="Category" value={session.category} />
          <View style={styles.divider} />
          <InfoRow icon="time-outline" label="Schedule" value={session.schedule} />
          <View style={styles.divider} />
          <InfoRow icon="location-outline" label="Room" value={session.room} />
          <View style={styles.divider} />
          <InfoRow
            icon="people-outline"
            label="Available seats"
            value={session.seats > 0 ? `${session.seats} seats left` : 'Fully booked'}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About this session</Text>
          <Text style={styles.description}>{session.description}</Text>
        </View>

        <Text style={styles.note}>
          Bring your student ID and class notes. Booking is free for USTP
          Villanueva students.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          title={session.isBooked ? 'Session already booked' : 'Book Session'}
          disabled={session.isBooked || session.seats === 0}
          onPress={() => navigation.navigate('BookSession', { sessionId: session.id })}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...cardShadow,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  heroText: {
    flex: 1,
  },
  subject: {
    fontSize: typography.subtitle,
    fontWeight: '800',
    color: colors.text,
  },
  tutor: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textMuted,
  },
  badge: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
  },
  note: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  errorAction: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
});
