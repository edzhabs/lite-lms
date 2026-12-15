import { z } from 'zod';

export const loginSchema = z.strictObject({
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
});

export const signupSchema = loginSchema.extend({
  password: z.string().min(8, 'Use at least 8 characters.'),
});

export function authFormSchema(mode: 'login' | 'signup') {
  const credentials = mode === 'signup' ? signupSchema : loginSchema;
  return credentials
    .extend({ confirmPassword: z.string().optional() })
    .refine((fields) => mode === 'login' || fields.confirmPassword === fields.password, {
      path: ['confirmPassword'],
      message: 'Passwords do not match.',
    });
}
