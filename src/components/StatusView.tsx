import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/utils/theme';

interface StatusViewProps {
  /** Short symbol or emoji shown in the circle. */
  icon: string;
  title: string;
  message: string;
  /** Tone of the icon circle. */
  tone?: 'neutral' | 'success';
}

/** Reusable empty or confirmation state used by list and booking screens. */
export function StatusView({
  icon,
  title,
  message,
  tone = 'neutral',
}: StatusViewProps) {
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconCircle,
          tone === 'success' ? styles.iconSuccess : styles.iconNeutral,
        ]}
      >
        <Text style={styles.iconText}>{icon}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconNeutral: {
    backgroundColor: colors.accentSoft,
  },
  iconSuccess: {
    backgroundColor: colors.successSoft,
  },
  iconText: {
    fontSize: 28,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    marginTop: spacing.sm,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
