import type { z } from 'zod';
import type { loginSchema } from './schemas';

type Credentials = z.infer<typeof loginSchema>;
type AuthResult =
  | { data: { redirectTo: string } | { confirmationRequired: true } }
  | { error: { code: string; message: string } };

export async function submitAuth(
  action: 'login' | 'signup' | 'logout',
  credentials?: Credentials,
): Promise<AuthResult> {
  try {
    const response = await fetch(`/api/auth/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials ?? {}),
    });
    return await response.json();
  } catch {
    return { error: { code: 'NETWORK_ERROR', message: 'Check your connection and try again.' } };
  }
}

// Sharing one channel per tab keeps the sender from receiving its own notification.
export const authChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('lite-lms-auth')
    : null;

export function navigateAfterAuth(path: string) {
  authChannel?.postMessage('changed');
  // Full navigation drops the previous account's in-memory page and query caches.
  window.location.replace(path);
}
