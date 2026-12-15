import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/brand';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { getCurrentUser, getDashboardPath } from '@/lib/auth/session';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const identity = await getCurrentUser();
  if (identity.status === 'authenticated') redirect(getDashboardPath(identity.user.role));

  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-2">
      <section className="flex flex-col px-6 py-7 sm:px-12 sm:py-10">
        <Brand />
        <div className="m-auto w-full max-w-[25rem] py-12 sm:pb-20">
          {identity.status === 'signed-out' ? (
            children
          ) : (
            <div className="space-y-5">
              <h1 className="page-title">Account unavailable</h1>
              <p className="text-muted">
                {identity.status === 'missing-profile'
                  ? 'Your account has no active profile. Please sign out and contact support.'
                  : 'We couldn’t verify your account. Refresh this page to retry or sign out.'}
              </p>
              <LogoutButton />
            </div>
          )}
        </div>
      </section>
      <aside className="auth-art m-5 ml-0 hidden flex-col items-center justify-center rounded-[2rem] px-8 py-12 text-center lg:flex">
        <Image
          src="/consultations.svg"
          alt=""
          width={600}
          height={410}
          loading="eager"
          className="w-full max-w-[35rem]"
        />
        <h2 className="mt-6 text-[clamp(1.75rem,2.4vw,2.25rem)] font-semibold tracking-[-0.04em]">
          Student consultations
        </h2>
        <p className="mt-3 max-w-[22rem] text-base leading-relaxed text-[#42655a]">
          Book time with your teachers and manage your appointments in one place.
        </p>
      </aside>
    </main>
  );
}
