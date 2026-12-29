import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';

import { ensureProfile } from '@/lib/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { describeAuthError } from '@/utils/authValidation';

interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** True while the stored session is being restored at start-up. */
  isRestoring: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsRestoring(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isMounted) {
          setSession(data.session ?? null);
          setIsRestoring(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setSession(null);
          setIsRestoring(false);
        }
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(describeAuthError(error.message));
    }

    if (data.user) {
      try {
        await ensureProfile({
          id: data.user.id,
          email: data.user.email,
          user_metadata: data.user.user_metadata as { full_name?: string } | null,
        });
      } catch (profileError) {
        // A failed profile repair must not block login; the screen shows the error.
        console.warn('TutorHub: could not ensure profile row.', profileError);
      }
    }
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { data: { full_name: input.fullName.trim() } },
    });

    if (error) {
      throw new Error(describeAuthError(error.message));
    }

    if (data.user) {
      await ensureProfile({
        id: data.user.id,
        email: data.user.email,
        user_metadata: data.user.user_metadata as { full_name?: string } | null,
      });
    }

    return { needsEmailConfirmation: data.session === null };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isRestoring,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
    }),
    [session, isRestoring, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Access the authentication state. Must be used inside AuthProvider. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
