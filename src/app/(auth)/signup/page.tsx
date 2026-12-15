import { AuthForm } from '@/features/auth/components/auth-form';

export const metadata = { title: 'Sign up' };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
