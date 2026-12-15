'use client';

import { createContext, useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CircleCheck, X } from 'lucide-react';

export const NoticeContext = createContext<(message: string) => void>(() => {});

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, networkMode: 'always', refetchOnReconnect: true },
          // A slot can expire while offline. Let the student decide when to try again.
          mutations: { networkMode: 'always', retry: false },
        },
      }),
  );
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 6000);
    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <QueryClientProvider client={client}>
      <NoticeContext.Provider value={setMessage}>
        {children}
        <div
          role="status"
          className="fixed inset-x-4 bottom-5 z-40 mx-auto w-fit max-w-[calc(100%-2rem)]"
        >
          {message && (
            <div className="flex items-center gap-3 rounded-xl bg-foreground px-4 py-3 text-sm font-medium text-white shadow-lg">
              <CircleCheck className="size-5 shrink-0 text-[#beeeab]" aria-hidden />
              {message}
              <button
                type="button"
                onClick={() => setMessage('')}
                aria-label="Dismiss message"
                className="cursor-pointer rounded p-1 hover:bg-white/10"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </NoticeContext.Provider>
    </QueryClientProvider>
  );
}
