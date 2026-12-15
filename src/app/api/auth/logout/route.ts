import { handleAuth } from '@/features/auth/handlers';

export function POST(request: Request) {
  return handleAuth(request, 'logout');
}
