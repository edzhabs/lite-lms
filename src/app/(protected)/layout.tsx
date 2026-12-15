import { Brand } from '@/components/brand';
import { LogoutButton } from '@/features/auth/components/logout-button';

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-emerald-950/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-10">
          <Brand />
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-10">{children}</main>
    </div>
  );
}
