import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { FormField } from '@/components/FormField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/context/AuthContext';
import type { RootStackParamList } from '@/navigation/types';
import type { AuthFormErrors } from '@/utils/authValidation';
import { hasAuthErrors, validateRegister } from '@/utils/authValidation';
import { colors, radius, spacing, typography } from '@/utils/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = useCallback(async () => {
    const nextErrors = validateRegister({ fullName, email, password, confirmPassword });
    setErrors(nextErrors);
    setFormError(null);
    setNotice(null);
    if (hasAuthErrors(nextErrors)) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUp({ fullName, email, password });
      if (result.needsEmailConfirmation) {
        setNotice(
          'Account created. Check your email inbox to confirm your address, then log in.',
        );
      }
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Registration failed.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [fullName, email, password, confirmPassword, signUp]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.hint}>
            Use your real name so tutors can identify you during the session.
          </Text>

          <FormField
            label="Full name"
            value={fullName}
            onChangeText={(text) => {
              setFullName(text);
              setErrors((current) => ({ ...current, fullName: undefined }));
            }}
            placeholder="Juan Dela Cruz"
            autoCapitalize="words"
            autoComplete="name"
            error={errors.fullName}
          />

          <FormField
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            placeholder="you@ustp.edu.ph"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errors.email}
          />

          <FormField
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            placeholder="At least 6 characters"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
            error={errors.password}
          />

          <FormField
            label="Confirm password"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              setErrors((current) => ({ ...current, confirmPassword: undefined }));
            }}
            placeholder="Type the password again"
            secureTextEntry
            autoCapitalize="none"
            error={errors.confirmPassword}
          />

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          {notice ? (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          <PrimaryButton
            title="Create account"
            onPress={handleRegister}
            loading={isSubmitting}
            disabled={isSubmitting}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already registered?</Text>
            <Text
              style={styles.link}
              accessibilityRole="button"
              onPress={() => navigation.navigate('Login')}
            >
              Log in
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    backgroundColor: colors.navy,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  hint: {
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
    fontSize: 13,
    color: '#B9C8DE',
  },
  errorBox: {
    backgroundColor: '#FDECEA',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  noticeBox: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  noticeText: {
    fontSize: 13,
    color: colors.success,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  footerText: {
    fontSize: 13,
    color: '#B9C8DE',
  },
  link: {
    marginLeft: spacing.xs,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textOnDark,
  },
});
