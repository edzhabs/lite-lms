import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clock3,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  actionsFor,
  displayDate,
  listSearch,
  statusLabels,
  timeRange,
  type Consultation,
  type ConsultationPage,
  type Status,
} from '../display';

const avatarColours = [
  'bg-[#fae6cc] text-[#865124]',
  'bg-[#eae5fb] text-[#61469a]',
  'bg-[#dcedfc] text-[#325f90]',
  'bg-[#d9f1e8] text-[#21644f]',
];

export function TeacherAvatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
  const colour = avatarColours[name.charCodeAt(0) % avatarColours.length];
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold',
        colour,
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}

function StatusBadge({ booking, now }: { booking: Consultation; now: number }) {
  const { status } = booking;
  const incomplete = actionsFor(booking, now).canComplete;
  const Icon = incomplete
    ? CircleDashed
    : { scheduled: Clock3, completed: Check, cancelled: X }[status];
  const colour = incomplete
    ? 'bg-amber-50 text-amber-900'
    : {
        scheduled: 'bg-[#eaf2ff] text-[#285999]',
        completed: 'bg-[#e3f5eb] text-[#166344]',
        cancelled: 'bg-[#f0f2f2] text-[#586261]',
      }[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        colour,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {incomplete ? 'Incomplete' : statusLabels[status]}
    </span>
  );
}

export type ListView =
  | { role: 'admin'; renderActions?: never }
  | {
      role: 'student';
      renderActions: (booking: Consultation, clock: { now: number; timeZone: string }) => ReactNode;
    };

type ListProps = ListView & {
  consultations: Consultation[];
  now: number;
  timeZone: string;
};

export function ConsultationList({ consultations, now, timeZone, role, renderActions }: ListProps) {
  const isAdmin = role === 'admin';
  const nameLabel = isAdmin ? 'block text-xs font-medium text-muted lg:sr-only' : 'sr-only';
  return (
    <div className={isAdmin ? 'admin-consultations' : undefined}>
      <div
        className="consultation-grid hidden border-y border-[#e4ebe7] bg-[#f7f9f8] py-3 text-xs font-semibold tracking-wider text-muted uppercase lg:grid"
        aria-hidden
      >
        {isAdmin && <span>Student</span>}
        <span>Teacher</span>
        <span>Date &amp; time</span>
        <span>Reason</span>
        <span>Status</span>
        {!isAdmin && <span className="text-right">Actions</span>}
      </div>
      <ul className="space-y-4 lg:space-y-0">
        {consultations.map((booking) => (
          <li
            key={booking.id}
            className="consultation-grid grid gap-y-3 rounded-2xl border border-[#dae5df] bg-white py-4 text-sm lg:rounded-none lg:border-x-0 lg:border-t-0 lg:border-[#e5ebe8] lg:last:border-b-0"
          >
            {isAdmin && (
              <div className="min-w-0 font-semibold wrap-anywhere">
                <span className={nameLabel}>Student </span>
                {booking.firstName} {booking.lastName}
              </div>
            )}
            <div
              className={cn(
                'flex min-w-0 items-center gap-2.5 font-semibold',
                isAdmin && 'col-span-2 lg:col-auto',
              )}
            >
              <TeacherAvatar name={booking.teacher.name} />
              <span className="wrap-anywhere">
                <span className={nameLabel}>Teacher </span>
                {booking.teacher.name}
              </span>
            </div>
            <div className="col-span-2 flex items-center gap-2 text-muted lg:col-auto lg:block">
              <CalendarDays className="size-4 shrink-0 lg:hidden" aria-hidden />
              <div className="flex flex-wrap gap-x-2 gap-y-1 max-[370px]:flex-col lg:block">
                <time
                  className="font-medium text-foreground lg:block"
                  dateTime={booking.scheduledAt}
                >
                  {displayDate(booking.scheduledAt, timeZone)}
                </time>
                <span className="lg:mt-1 lg:block">{timeRange(booking.scheduledAt, timeZone)}</span>
              </div>
            </div>
            <p className="col-span-2 leading-relaxed wrap-anywhere whitespace-pre-wrap text-[#405750] lg:col-auto">
              {booking.reason}
            </p>
            <div className="col-start-2 row-start-1 justify-self-end lg:col-auto lg:row-auto lg:justify-self-start">
              <StatusBadge booking={booking} now={now} />
            </div>
            {renderActions?.(booking, { now, timeZone })}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Pagination({
  basePath,
  pagination,
  status,
}: {
  basePath: string;
  pagination: ConsultationPage['pagination'];
  status?: Status;
}) {
  const { page, pageSize, total } = pagination;
  const start = (page - 1) * pageSize + 1;
  const lastPage = Math.ceil(total / pageSize);
  const button =
    'inline-flex size-9 items-center justify-center rounded-lg border border-[#d6e1dc] bg-white hover:bg-[#eff6f3] disabled:cursor-default disabled:opacity-40';
  return (
    <nav
      aria-label="Consultation pages"
      className="flex flex-wrap items-center justify-between gap-3 px-1 py-4 text-sm text-muted lg:border-t lg:border-[#e4ebe7] lg:px-6"
    >
      <span>
        {start}–{Math.min(page * pageSize, total)} of {total}{' '}
        <span className="hidden sm:inline">consultations</span>
      </span>
      <div className="flex items-center gap-3">
        {page > 1 ? (
          <Link
            className={button}
            aria-label="Previous page"
            href={basePath + listSearch({ page: page - 1, status })}
          >
            <ChevronLeft className="size-4" />
          </Link>
        ) : (
          <button className={button} aria-label="Previous page" disabled>
            <ChevronLeft className="size-4" />
          </button>
        )}
        <span className="text-xs font-medium sm:text-sm">
          Page {page} of {lastPage}
        </span>
        {page < lastPage ? (
          <Link
            className={button}
            aria-label="Next page"
            href={basePath + listSearch({ page: page + 1, status })}
          >
            <ChevronRight className="size-4" />
          </Link>
        ) : (
          <button className={button} aria-label="Next page" disabled>
            <ChevronRight className="size-4" />
          </button>
        )}
      </div>
    </nav>
  );
}
