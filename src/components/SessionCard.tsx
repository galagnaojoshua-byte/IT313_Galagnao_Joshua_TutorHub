import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TutoringSession } from '@/types/tutoring';
import { cardShadow, colors, radius, spacing } from '@/utils/theme';

interface SessionCardProps {
  session: TutoringSession;
  onPress: () => void;
}

/**
 * Card summary of one tutoring session.
 * Shows a colored circle with the subject initial, the tutor, category,
 * schedule, a two-line description and a "Booked" badge when applicable.
 */
export function SessionCard({ session, onPress }: SessionCardProps) {
  const initial = session.subject.charAt(0).toUpperCase();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${session.subject}, tutor ${session.tutorName}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { backgroundColor: session.color }]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>

        <View style={styles.headerText}>
          <Text style={styles.subject} numberOfLines={1}>
            {session.subject}
          </Text>
          <Text style={styles.tutor} numberOfLines={1}>
            {session.tutorName} - {session.tutorProgram}
          </Text>
        </View>

        {session.isBooked ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Booked</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.categoryTag, { borderColor: session.color }]}>
          <Text style={[styles.categoryText, { color: session.color }]}>
            {session.category}
          </Text>
        </View>
        <Text style={styles.seats}>
          {session.seats > 0 ? `${session.seats} seats left` : 'Fully booked'}
        </Text>
      </View>

      <Text style={styles.schedule} numberOfLines={1}>
        {session.schedule}
      </Text>

      <Text style={styles.description} numberOfLines={2}>
        {session.description}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  cardPressed: {
    backgroundColor: colors.accentSoft,
    transform: [{ scale: 0.99 }],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    color: colors.textOnDark,
    fontSize: 18,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
  },
  subject: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  tutor: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textMuted,
  },
  badge: {
    marginLeft: spacing.sm,
    backgroundColor: colors.successSoft,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  categoryTag: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  seats: {
    fontSize: 12,
    color: colors.textMuted,
  },
  schedule: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: '600',
    color: colors.navySoft,
  },
  description: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
});
