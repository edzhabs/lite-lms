import { AuthForm } from '@/features/auth/components/auth-form';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
