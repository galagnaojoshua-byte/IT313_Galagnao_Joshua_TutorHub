import {
  describeDataError,
  isMissingTableError,
  isNetworkError,
  isPermissionError,
} from '@/utils/errors';

const permissionError = { code: '42501', message: 'permission denied for table profiles' };
const missingTable = {
  code: 'PGRST205',
  message: "Could not find the table 'public.sessions' in the schema cache",
};

describe('error classification', () => {
  it('finds a permission error from the SQL code or the message', () => {
    expect(isPermissionError(permissionError)).toBe(true);
    expect(isPermissionError(new Error('permission denied for table bookings'))).toBe(true);
    expect(isPermissionError(new Error('duplicate key value'))).toBe(false);
  });

  it('finds a missing table error', () => {
    expect(isMissingTableError(missingTable)).toBe(true);
    expect(isMissingTableError(permissionError)).toBe(false);
  });

  it('finds a network error', () => {
    expect(isNetworkError(new Error('Network request failed'))).toBe(true);
    expect(isNetworkError(new Error('Failed to fetch'))).toBe(true);
    expect(isNetworkError(permissionError)).toBe(false);
  });
});

describe('describeDataError', () => {
  it('explains the missing GRANT and points to the SQL file', () => {
    expect(describeDataError(permissionError)).toContain('0002_grants_and_fixes.sql');
  });

  it('explains a missing table', () => {
    expect(describeDataError(missingTable)).toContain('not ready yet');
  });

  it('asks the student to check the connection on a network failure', () => {
    expect(describeDataError(new Error('Network request failed'))).toContain(
      'internet connection',
    );
  });

  it('keeps other messages unchanged', () => {
    expect(describeDataError(new Error('duplicate key value'))).toBe(
      'duplicate key value',
    );
  });
});
