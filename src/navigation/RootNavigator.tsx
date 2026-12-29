import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { StatusView } from '@/components/StatusView';
import { useAuth } from '@/context/AuthContext';
import { TabsNavigator } from '@/navigation/TabsNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { BookSessionScreen } from '@/screens/BookSessionScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { RegisterScreen } from '@/screens/RegisterScreen';
import { SessionDetailsScreen } from '@/screens/SessionDetailsScreen';
import { colors, spacing, typography } from '@/utils/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Shown while the stored session is restored from AsyncStorage. */
function SessionLoadingScreen() {
  return (
    <View style={styles.loading}>
      <Text style={styles.brand}>TutorHub</Text>
      <ActivityIndicator color={colors.accent} style={styles.spinner} />
      <Text style={styles.loadingText}>Checking your session...</Text>
    </View>
  );
}

/** Shown when the .env file has no Supabase configuration. */
function ConfigErrorScreen() {
  return (
    <SafeAreaView style={styles.loading} edges={['top', 'bottom']}>
      <StatusView
        icon="⚙️"
        title="Supabase setup needed"
        message={
          'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file, then restart Expo with "npx expo start -c".'
        }
      />
    </SafeAreaView>
  );
}

/**
 * Root native stack. Auth screens and app screens are swapped based on the
 * Supabase session, so a signed-out user never sees a protected screen.
 */
export function RootNavigator() {
  const { session, isRestoring, isConfigured } = useAuth();

  if (!isConfigured) {
    return <ConfigErrorScreen />;
  }

  if (isRestoring) {
    return <SessionLoadingScreen />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.textOnDark,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {session ? (
        <>
          <Stack.Screen
            name="Tabs"
            component={TabsNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="SessionDetails"
            component={SessionDetailsScreen}
            options={{ title: 'Session Details' }}
          />
          <Stack.Screen
            name="BookSession"
            component={BookSessionScreen}
            options={{ title: 'Book Session', presentation: 'modal' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Register', headerBackTitle: 'Login' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy,
    padding: spacing.xl,
  },
  brand: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  spinner: {
    marginTop: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 13,
    color: '#B9C8DE',
  },
});
