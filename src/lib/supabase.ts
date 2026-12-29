import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * True when both EXPO_PUBLIC_SUPABASE_* variables are present.
 * The app shows a setup screen when this is false, instead of crashing.
 */
export const isSupabaseConfigured =
  typeof supabaseUrl === 'string' &&
  supabaseUrl.length > 0 &&
  typeof supabaseKey === 'string' &&
  supabaseKey.length > 0;

export const supabaseConfigError =
  'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file, then restart Expo.';

if (!isSupabaseConfigured) {
  // A clear message in the console helps during setup.
  console.error(supabaseConfigError);
}

/**
 * Single Supabase client for the whole app, so auth state is shared.
 * The session is stored in AsyncStorage and refreshed automatically.
 */
export const supabase = createClient(
  supabaseUrl ?? 'https://missing-env.supabase.co',
  supabaseKey ?? 'missing-env-key',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);
