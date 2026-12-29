export interface AuthFormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validates the login form. */
export function validateLogin(values: {
  email: string;
  password: string;
}): AuthFormErrors {
  const errors: AuthFormErrors = {};
  const email = values.email.trim();

  if (email.length === 0) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (values.password.length === 0) {
    errors.password = 'Password is required.';
  }

  return errors;
}

/** Validates the registration form. */
export function validateRegister(values: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): AuthFormErrors {
  const errors: AuthFormErrors = {};
  const fullName = values.fullName.trim();
  const email = values.email.trim();

  if (fullName.length === 0) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 3) {
    errors.fullName = 'Full name must be at least 3 characters.';
  }

  if (email.length === 0) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (values.password.length === 0) {
    errors.password = 'Password is required.';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (values.confirmPassword.length === 0) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

/** True when the errors object holds at least one message. */
export function hasAuthErrors(errors: AuthFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** Turns Supabase auth errors into text a student can understand. */
export function describeAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Wrong email or password. Please try again.';
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'This email is already registered. Please log in instead.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email before logging in.';
  }
  if (lower.includes('password') && lower.includes('least')) {
    return message;
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Network error. Check your internet connection and try again.';
  }
  return message;
}
