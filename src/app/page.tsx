import Image from 'next/image';
import { getSupabaseConfig } from '@/lib/supabase/config';

async function isAuthOnline() {
  const { url, publishableKey } = getSupabaseConfig();
  try {
    const response = await fetch(new URL('/auth/v1/health', url), {
      headers: { apikey: publishableKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default async function Home() {
  const online = await isAuthOnline();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-6 py-6 sm:px-12">
        <div className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
          <Image src="/icon.svg" width={34} height={34} alt="" />
          Lite LMS
        </div>
        <span className="text-sm text-[#526960]">Local preview</span>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <Image src="/consultations.svg" width={284} height={200} alt="" loading="eager" />
        <h1 className="mt-7 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
          Student consultations
        </h1>
        <div className="mt-6 flex items-center gap-4 text-sm">
          <span className="flex items-center gap-2 text-[#435c55]">
            <span className={`size-2 rounded-full ${online ? 'bg-emerald-600' : 'bg-amber-600'}`} />
            Supabase Auth {online ? 'online' : 'unreachable'}
          </span>
          <form action="/" method="get">
            <button
              type="submit"
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d6ce] bg-white px-3 py-2 font-medium hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 4v6h-6M21 10a9 9 0 1 0-.6 5" />
              </svg>
              Recheck
            </button>
          </form>
        </div>
        {!online && (
          <p className="mt-4 text-sm">Start local Supabase and check your environment settings.</p>
        )}
      </main>
    </div>
  );
}
