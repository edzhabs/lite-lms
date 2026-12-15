import { describe, expect, it } from 'vitest';
import { authFormSchema, loginSchema, signupSchema } from './schemas';

const credentials = { email: 'alex@example.com', password: 'abc 1234' };

describe('authentication input', () => {
  it('trims the email and preserves the exact password', () => {
    const login = loginSchema.parse({ email: ' alex@example.com ', password: ' secret ' });
    expect(login).toEqual({ email: 'alex@example.com', password: ' secret ' });
  });

  it.each([
    {},
    { ...credentials, email: 'invalid' },
    { ...credentials, email: '' },
    { ...credentials, password: '' },
  ])('rejects invalid credentials %#', (input) => {
    expect(loginSchema.safeParse(input).success).toBe(false);
  });

  it('enforces eight characters when creating an account', () => {
    expect(signupSchema.safeParse(credentials).success).toBe(true);
    expect(signupSchema.safeParse({ ...credentials, password: '1234567' }).success).toBe(false);
  });

  it('requires confirmation only on the signup form', () => {
    const form = authFormSchema('signup');
    expect(form.safeParse(credentials).success).toBe(false);
    expect(form.safeParse({ ...credentials, confirmPassword: 'different' }).success).toBe(false);
    expect(form.safeParse({ ...credentials, confirmPassword: credentials.password }).success).toBe(
      true,
    );
    expect(authFormSchema('login').safeParse(credentials).success).toBe(true);
  });

  it('rejects role, redirect and extra metadata in API input', () => {
    for (const field of ['role', 'redirectTo', 'user_metadata']) {
      expect(signupSchema.safeParse({ ...credentials, [field]: 'admin' }).success).toBe(false);
    }
  });
});
