'use client';

import { useState } from 'react';
import { LoaderCircle, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { navigateAfterAuth, submitAuth } from '../auth-client';

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setPending(true);
    setError('');
    const result = await submitAuth('logout');
    if ('error' in result) {
      setError(result.error.message);
      setPending(false);
      return;
    }
    navigateAfterAuth('/login');
  }

  return (
    <div className="space-y-2">
      <Button
        onClick={logout}
        disabled={pending}
        className="h-10 rounded-lg border border-[#d3ded9] bg-white px-4 text-sm text-foreground shadow-none hover:bg-[#eef5f1]"
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <LogOut className="size-4" aria-hidden />
        )}
        {pending ? 'Signing out…' : 'Sign out'}
      </Button>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
