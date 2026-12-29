/**
 * Turns database and network errors into short messages a student can read.
 * The raw message is logged for debugging, without any credentials.
 */

interface ErrorWithCode {
  code?: string;
  message?: string;
}

function rawMessage(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null) {
    const typed = error as ErrorWithCode;
    if (typeof typed.message === 'string' && typed.message.length > 0) {
      return typed.message;
    }
  }
  return 'Unknown error.';
}

function errorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null) {
    return (error as ErrorWithCode).code;
  }
  return undefined;
}

/** True when PostgreSQL refused the request because a GRANT is missing. */
export function isPermissionError(error: unknown): boolean {
  const message = rawMessage(error);
  return errorCode(error) === '42501' || /permission denied/i.test(message);
}

/** True when the tables were not created yet or are not in the schema cache. */
export function isMissingTableError(error: unknown): boolean {
  const message = rawMessage(error);
  return (
    errorCode(error) === 'PGRST205' ||
    /could not find the table|schema cache/i.test(message)
  );
}

/** True when the phone could not reach Supabase. */
export function isNetworkError(error: unknown): boolean {
  const message = rawMessage(error);
  return /network request failed|failed to fetch|fetch failed|timed out|timeout|networkerror/i.test(
    message,
  );
}

/**
 * A clear message for the three common database failures.
 * Other errors keep their own text so nothing is hidden.
 */
export function describeDataError(error: unknown): string {
  if (isPermissionError(error)) {
    return 'The app cannot read this table yet. Run supabase/migrations/0002_grants_and_fixes.sql in the Supabase SQL Editor, then tap Try again.';
  }
  if (isMissingTableError(error)) {
    return 'The database tables are not ready yet. Run the SQL setup files in the Supabase SQL Editor, then tap Try again.';
  }
  if (isNetworkError(error)) {
    return 'Cannot reach the server. Check your internet connection, then tap Try again.';
  }
  return rawMessage(error);
}

/** Logs an error for debugging. It never logs keys or tokens. */
export function logDataError(scope: string, error: unknown): void {
  const code = errorCode(error);
  console.warn(
    `[TutorHub] ${scope} failed${code ? ` (code ${code})` : ''}: ${rawMessage(error)}`,
  );
}
