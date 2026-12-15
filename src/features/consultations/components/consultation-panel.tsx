'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { CalendarDays, Globe2 } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { useConsultations } from '../client';
import { listSearch, readFilters, statusLabels, type Status } from '../display';
import { useLocalTime } from '../use-local-time';
import { ConsultationList, Pagination, type ListView } from './consultation-list';

function StatusFilter({ status, basePath }: { status?: Status; basePath: string }) {
  const router = useRouter();
  const choices = Object.entries({ all: 'All', ...statusLabels });
  function href(key: string) {
    return key === 'all' ? basePath : basePath + '?status=' + key;
  }
  return (
    <>
      <nav aria-label="Filter by status" className="hidden gap-6 sm:flex">
        {choices.map(([key, label]) => {
          const active = key === (status ?? 'all');
          return (
            <Link
              key={key}
              href={href(key)}
              scroll={false}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'border-b-[3px] border-transparent px-1 py-5 text-sm font-semibold text-muted hover:text-primary',
                active && 'border-primary text-primary',
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <select
        className="h-11 rounded-lg border border-[#d3ded9] bg-white px-3 text-sm font-medium sm:hidden"
        aria-label="Filter by status"
        value={status ?? 'all'}
        onChange={(event) => router.push(href(event.target.value), { scroll: false })}
      >
        {choices.map(([key, label]) => (
          <option key={key} value={key}>
            {key === 'all' ? 'All statuses' : label}
          </option>
        ))}
      </select>
    </>
  );
}

export function ConsultationPanel({ userId, ...view }: { userId: string } & ListView) {
  const basePath = view.role === 'admin' ? '/admin' : '/dashboard';
  const router = useRouter();
  const filters = readFilters(useSearchParams());
  const { page, status, pageSize } = filters;
  const clock = useLocalTime();
  const list = useConsultations(view.role, userId, filters);
  const total = list.data?.pagination.total;

  useEffect(() => {
    if (total === undefined) return;
    const last = Math.max(1, Math.ceil(total / pageSize));
    if (page > last)
      router.replace(basePath + listSearch({ page: last, status }), { scroll: false });
  }, [total, pageSize, page, status, router, basePath]);

  return (
    <section
      aria-label="Consultations"
      className="lg:overflow-hidden lg:rounded-2xl lg:border lg:border-[#dbe5e0] lg:bg-white lg:shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:mb-0 lg:px-6">
        <StatusFilter basePath={basePath} status={status} />
        {clock && (
          <span className="flex items-center gap-1.5 text-xs text-muted sm:text-sm">
            <Globe2 className="size-4" aria-hidden />
            {clock.timeZone.replaceAll('_', ' ')}
          </span>
        )}
      </div>
      {list.isError ? (
        <div className="p-5">
          <Alert>
            Unable to load consultations.{' '}
            <button className="text-link cursor-pointer" onClick={() => list.refetch()}>
              Try again
            </button>
          </Alert>
        </div>
      ) : !clock || list.isPending ? (
        <p role="status" className="py-16 text-center text-muted">
          Loading consultations…
        </p>
      ) : !list.data.data.length ? (
        <div className="space-y-3 rounded-xl bg-white px-4 py-14 text-center">
          <CalendarDays className="mx-auto size-10 text-primary" aria-hidden />
          <h2 className="text-xl font-semibold">
            {status ? 'No ' + status + ' consultations' : 'No consultations yet'}
          </h2>
          {status ? (
            <Link className="text-link" href={basePath}>
              Show all consultations
            </Link>
          ) : (
            <p className="text-muted">
              {view.role === 'admin'
                ? 'Student bookings will appear here.'
                : 'Book your first consultation to get started.'}
            </p>
          )}
        </div>
      ) : (
        <>
          <ConsultationList
            consultations={list.data.data}
            now={clock.now}
            timeZone={clock.timeZone}
            {...view}
          />
          <Pagination basePath={basePath} pagination={list.data.pagination} status={status} />
        </>
      )}
    </section>
  );
}
