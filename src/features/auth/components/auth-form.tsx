'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, LoaderCircle, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authFormSchema } from '../schemas';
import { navigateAfterAuth, submitAuth } from '../auth-client';
import { LogoutButton } from './logout-button';
import { PasswordInput } from './password-input';

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const signingUp = mode === 'signup';
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(authFormSchema(mode)),
  });

  const submit = handleSubmit(async ({ email, password }) => {
    const result = await submitAuth(mode, { email, password });
    if ('error' in result) {
      setError('root', { type: result.error.code, message: result.error.message });
    } else if ('confirmationRequired' in result.data) {
      setConfirmationRequired(true);
    } else {
      navigateAfterAuth(result.data.redirectTo);
    }
  });

  if (confirmationRequired) {
    return (
      <div role="status" className="space-y-4">
        <h1 className="page-title">Check your inbox</h1>
        <p className="text-muted">
          Follow the link in your email to confirm your account, then sign in.
        </p>
        <Link href="/login" className="text-link">
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="page-title">{signingUp ? 'Create an account' : 'Welcome back'}</h1>
      <p className="mt-2 text-muted">
        {signingUp ? 'Sign up for a student account.' : 'Sign in to your Lite LMS account.'}
      </p>

      <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
        {errors.root && (
          <Alert>
            {errors.root.message}
            {errors.root.type === 'PROFILE_UNAVAILABLE' && <LogoutButton />}
          </Alert>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <div className="relative">
            <Mail className="field-icon" aria-hidden />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              className="pl-11"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p id="email-error" role="alert" className="field-error">
              {errors.email.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete={signingUp ? 'new-password' : 'current-password'}
            placeholder={signingUp ? 'Create a password' : 'Enter your password'}
            required
            aria-invalid={!!errors.password}
            aria-describedby={signingUp || errors.password ? 'password-help' : undefined}
            {...register('password')}
          />
          {errors.password ? (
            <p id="password-help" role="alert" className="field-error">
              {errors.password.message}
            </p>
          ) : (
            signingUp && (
              <p id="password-help" className="text-sm text-muted">
                Use at least 8 characters.
              </p>
            )
          )}
        </div>
        {signingUp && (
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              required
              aria-invalid={!!errors.confirmPassword}
              aria-describedby={errors.confirmPassword ? 'confirmation-error' : undefined}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p id="confirmation-error" role="alert" className="field-error">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        )}

        <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
          {isSubmitting ? (
            <>
              <LoaderCircle className="size-5 animate-spin" aria-hidden />
              {signingUp ? 'Creating account…' : 'Signing in…'}
            </>
          ) : (
            <>
              {signingUp ? 'Create account' : 'Sign in'}
              <ArrowRight className="size-[1.125rem]" aria-hidden />
            </>
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-[0.94rem] text-muted">
        {signingUp ? 'Already have an account?' : 'Don’t have an account?'}{' '}
        <Link className="text-link" href={signingUp ? '/login' : '/signup'}>
          {signingUp ? 'Sign in' : 'Sign up'}
        </Link>
      </p>
    </>
  );
}
