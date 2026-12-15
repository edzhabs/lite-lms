'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useContext, useEffect, useRef } from 'react';
import { CalendarDays, Check, Globe2, LoaderCircle, Plus, RotateCcw } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ConsultationError, useConsultations, useSaveConsultation } from '../client';
import {
  actionsFor,
  listSearch,
  readFilters,
  statusLabels,
  type Consultation,
  type Status,
} from '../display';
import { useLocalTime } from '../use-local-time';
import { CancelDialog } from './cancel-dialog';
import { ConsultationList, Pagination } from './consultation-list';
import { NoticeContext } from './dashboard-provider';

function StatusFilter({ status }: { status?: Status }) {
  const router = useRouter();
  const choices = Object.entries({ all: 'All', ...statusLabels });
  function href(key: string) {
    return key === 'all' ? '/dashboard' : '/dashboard?status=' + key;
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

export function StudentConsultations({ studentId, email }: { studentId: string; email: string }) {
  const router = useRouter();
  const filters = readFilters(useSearchParams());
  const { page, status, pageSize } = filters;
  const search = listSearch(filters);
  const clock = useLocalTime();
  const list = useConsultations(studentId, filters);
  const save = useSaveConsultation(studentId);
  const showNotice = useContext(NoticeContext);
  const heading = useRef<HTMLHeadingElement>(null);
  const total = list.data?.pagination.total;

  useEffect(() => {
    if (total === undefined) return;
    const last = Math.max(1, Math.ceil(total / pageSize));
    if (page > last)
      router.replace('/dashboard' + listSearch({ page: last, status }), { scroll: false });
  }, [total, pageSize, page, status, router]);

  function changeStatus(id: string, next: Status) {
    save.mutate(
      { id, body: { status: next } },
      {
        onSuccess() {
          showNotice(
            {
              completed: 'Consultation marked complete.',
              scheduled: 'Consultation marked incomplete.',
              cancelled: 'Consultation cancelled.',
            }[next],
          );
          heading.current?.focus({ preventScroll: true });
        },
      },
    );
  }

  function actions(booking: Consultation) {
    if (!clock) return null;
    const { canManage, canComplete, canReopen } = actionsFor(booking, clock.now);
    if (!canManage && !canReopen)
      return (
        <span aria-hidden className="hidden text-right text-muted lg:block">
          —
        </span>
      );
    const pending = save.isPending && save.variables.id === booking.id;
    const action =
      'inline-flex cursor-pointer items-center gap-1.5 rounded py-2 font-semibold text-primary hover:underline';
    return (
      <div className="col-span-2 flex flex-wrap items-center justify-end gap-x-4 border-t border-[#e6ece9] pt-2 lg:col-auto lg:border-0 lg:pt-0">
        {pending ? (
          <span role="status" className="flex items-center gap-2 text-muted">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            Saving…
          </span>
        ) : (
          <>
            {canComplete && (
              <button
                className={cn(action, 'max-[370px]:w-full max-[370px]:justify-end')}
                onClick={() => changeStatus(booking.id, 'completed')}
              >
                <Check className="size-4" aria-hidden />
                Mark complete
              </button>
            )}
            {canReopen && (
              <button className={action} onClick={() => changeStatus(booking.id, 'scheduled')}>
                <RotateCcw className="size-4" aria-hidden />
                Mark incomplete
              </button>
            )}
            {canManage && (
              <>
                <Link
                  href={`/dashboard/consultations/${booking.id}/reschedule${search}`}
                  prefetch={false}
                  className={action}
                >
                  Reschedule
                </Link>
                <CancelDialog
                  booking={booking}
                  timeZone={clock.timeZone}
                  onConfirm={() => changeStatus(booking.id, 'cancelled')}
                />
              </>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 tabIndex={-1} ref={heading} className="page-title outline-none">
            My consultations
          </h1>
          <p className="mt-2 text-sm wrap-anywhere text-muted">Signed in as {email}</p>
        </div>
        <Link href={'/dashboard/consultations/new' + search} className={buttonClass('shrink-0')}>
          <Plus className="size-5" aria-hidden />
          Book consultation
        </Link>
      </div>

      {save.isError && (
        <Alert>
          {save.error instanceof ConsultationError
            ? save.error.message
            : 'Unable to save. Check your connection and try again.'}
        </Alert>
      )}

      <section
        aria-label="Consultations"
        className="lg:overflow-hidden lg:rounded-2xl lg:border lg:border-[#dbe5e0] lg:bg-white lg:shadow-xs"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:mb-0 lg:px-6">
          <StatusFilter status={status} />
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
              <Link className="text-link" href="/dashboard">
                Show all consultations
              </Link>
            ) : (
              <p className="text-muted">Book your first consultation to get started.</p>
            )}
          </div>
        ) : (
          <>
            <ConsultationList
              consultations={list.data.data}
              now={clock.now}
              timeZone={clock.timeZone}
              renderActions={actions}
            />
            <Pagination pagination={list.data.pagination} status={status} />
          </>
        )}
      </section>
    </div>
  );
}
