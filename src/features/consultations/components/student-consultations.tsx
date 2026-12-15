'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useContext, useRef } from 'react';
import { Check, LoaderCircle, Plus, RotateCcw } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ConsultationError, useSaveConsultation } from '../client';
import { actionsFor, listSearch, readFilters, type Consultation, type Status } from '../display';

import { CancelDialog } from './cancel-dialog';
import { ConsultationPanel } from './consultation-panel';
import { NoticeContext } from './dashboard-provider';

export function StudentConsultations({ studentId, email }: { studentId: string; email: string }) {
  const search = listSearch(readFilters(useSearchParams()));
  const save = useSaveConsultation(studentId);
  const showNotice = useContext(NoticeContext);
  const heading = useRef<HTMLHeadingElement>(null);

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

  function actions(booking: Consultation, clock: { now: number; timeZone: string }) {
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

      <ConsultationPanel role="student" userId={studentId} renderActions={actions} />
    </div>
  );
}
