import { Platform } from 'react-native';

/** Central design tokens for TutorHub. Navy brand color with light surfaces. */
export const colors = {
  navy: '#0F2748',
  navyDark: '#091B33',
  navySoft: '#1C3A63',
  accent: '#2F6FE4',
  accentSoft: '#E7EFFC',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  border: '#E2E8F2',
  text: '#0F2748',
  textMuted: '#5B6B84',
  textOnDark: '#FFFFFF',
  success: '#0F9D58',
  successSoft: '#E4F5EC',
  danger: '#D93025',
  warning: '#B7791F',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  title: 24,
  subtitle: 18,
  body: 14,
  small: 12,
} as const;

/** Platform-specific card shadow. Android uses elevation, iOS uses shadow props. */
export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0F2748',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  android: { elevation: 3 },
  default: {},
});
