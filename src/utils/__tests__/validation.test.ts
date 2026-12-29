import { hasErrors, validateBooking } from '@/utils/validation';
import { hasAuthErrors, validateLogin, validateRegister } from '@/utils/authValidation';

describe('validateBooking', () => {
  it('accepts a 10-digit student ID and a 5-character topic', () => {
    const errors = validateBooking({ studentId: '1234567890', topic: 'Trees' });
    expect(hasErrors(errors)).toBe(false);
  });

  it('rejects a student ID that is not 10 digits', () => {
    expect(validateBooking({ studentId: '12345', topic: 'Trees' }).studentId).toBeDefined();
    expect(
      validateBooking({ studentId: '12345678901', topic: 'Trees' }).studentId,
    ).toBeDefined();
    expect(validateBooking({ studentId: '12345abcde', topic: 'Trees' }).studentId).toBeDefined();
  });

  it('rejects a topic shorter than 5 characters', () => {
    expect(validateBooking({ studentId: '1234567890', topic: 'Tree' }).topic).toBeDefined();
  });
});

describe('validateRegister', () => {
  const valid = {
    fullName: 'Juan Dela Cruz',
    email: 'juan@ustp.edu.ph',
    password: 'secret1',
    confirmPassword: 'secret1',
  };

  it('accepts a valid form', () => {
    expect(hasAuthErrors(validateRegister(valid))).toBe(false);
  });

  it('requires a password of at least 6 characters', () => {
    expect(
      validateRegister({ ...valid, password: 'abc', confirmPassword: 'abc' }).password,
    ).toBeDefined();
  });

  it('requires matching passwords', () => {
    expect(
      validateRegister({ ...valid, confirmPassword: 'secret2' }).confirmPassword,
    ).toBeDefined();
  });

  it('rejects a malformed email', () => {
    expect(validateRegister({ ...valid, email: 'not-an-email' }).email).toBeDefined();
  });
});

describe('validateLogin', () => {
  it('requires both fields', () => {
    const errors = validateLogin({ email: '', password: '' });
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it('accepts a filled form', () => {
    expect(hasAuthErrors(validateLogin({ email: 'a@b.co', password: 'x' }))).toBe(false);
  });
});
