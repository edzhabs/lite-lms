'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useContext, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Clock3, Globe2, LoaderCircle } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConsultationError, useAvailableSlots, useSaveConsultation, useTeachers } from '../client';
import {
  groupSlots,
  listSearch,
  localDate,
  readFilters,
  timeRange,
  type Consultation,
} from '../display';
import { bookingSchema } from '../schemas';
import { useLocalTime } from '../use-local-time';
import { NoticeContext } from './dashboard-provider';
import { BookingFields, CurrentConsultation } from './booking-fields';

type Props = { studentId: string; booking?: Consultation };

export function ConsultationForm(props: Props) {
  const clock = useLocalTime();
  const filters = readFilters(useSearchParams());
  const back = '/dashboard' + listSearch(filters);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={back} className="text-link inline-flex items-center gap-2 text-sm">
        <ArrowLeft className="size-4" aria-hidden />
        Back to consultations
      </Link>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">
          {props.booking ? 'Reschedule consultation' : 'Book consultation'}
        </h1>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e5f3eb] px-3 py-1.5 text-sm font-medium text-primary">
          <Clock3 className="size-4" aria-hidden />
          30 minutes
        </span>
      </div>
      {clock ? (
        <BookingForm {...props} {...clock} back={back} />
      ) : (
        <p role="status">Loading form…</p>
      )}
    </div>
  );
}

function BookingForm({
  studentId,
  booking,
  now,
  timeZone,
  back,
}: Props & { now: number; timeZone: string; back: string }) {
  const router = useRouter();
  const showNotice = useContext(NoticeContext);
  const today = localDate(now, timeZone);
  const [date, setDate] = useState(() =>
    localDate(booking ? Math.max(now, Date.parse(booking.scheduledAt)) : now, timeZone),
  );
  const form = useForm({
    resolver: zodResolver(bookingSchema),
    shouldFocusError: false,
    defaultValues: {
      firstName: booking?.firstName ?? '',
      lastName: booking?.lastName ?? '',
      reason: booking?.reason ?? '',
      teacherId: booking?.teacher.id ?? '',
      scheduledAt: '',
    },
  });
  const {
    register,
    control,
    handleSubmit,
    resetField,
    setError,
    formState: { errors, isSubmitting },
  } = form;
  const [teacherId, scheduledAt] = useWatch({ control, name: ['teacherId', 'scheduledAt'] });
  const teachers = useTeachers(studentId, !booking);
  const validDate = date.length === 10 && date >= today;
  const startTime = new Intl.DateTimeFormat('en-AU', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'shortOffset',
  });
  const slots = useAvailableSlots(studentId, teacherId, validDate ? date : '', timeZone);
  const save = useSaveConsultation(studentId);
  const pending = isSubmitting || save.isSuccess;
  const times = (slots.data ?? []).filter((start) => Date.parse(start) > now);
  const expired = scheduledAt && !times.includes(scheduledAt) && !pending;
  const noTimes = slots.isSuccess && times.length === 0;
  const timeError =
    expired || errors.scheduledAt?.type === 'unavailable'
      ? 'This time is no longer available. Choose another time.'
      : errors.scheduledAt && 'Choose an available time.';

  const submit = handleSubmit(
    async (values) => {
      if (!times.includes(values.scheduledAt)) {
        setError('scheduledAt', { message: 'Choose an available time.' }, { shouldFocus: true });
        return;
      }
      try {
        if (booking) {
          await save.mutateAsync({ id: booking.id, body: { scheduledAt: values.scheduledAt } });
        } else {
          await save.mutateAsync({ body: values });
        }
        showNotice(booking ? 'Consultation rescheduled.' : 'Consultation booked.');
        router.replace(booking ? back : '/dashboard');
      } catch (error) {
        if (error instanceof ConsultationError) {
          if (error.code === 'SLOT_UNAVAILABLE' || Date.parse(values.scheduledAt) <= now) {
            resetField('scheduledAt');
            setError('scheduledAt', { type: 'unavailable' }, { shouldFocus: true });
            return;
          }
          if (error.code === 'INVALID_TRANSITION' || error.code === 'CONSULTATION_NOT_FOUND') {
            router.refresh();
          }
        }
        setError('root', {
          message:
            error instanceof ConsultationError
              ? error.message
              : 'Unable to save. Check your connection and try again.',
        });
      }
    },
    (invalid) => {
      // The time field registers before the child component containing the name fields.
      const order = ['firstName', 'lastName', 'reason', 'teacherId', 'scheduledAt'] as const;
      const first = order.find((field) => invalid[field]);
      if (first) form.setFocus(first);
    },
  );

  return (
    <form
      noValidate
      method="post"
      onSubmit={submit}
      className="rounded-2xl border border-[#dbe5e0] bg-white shadow-xs"
    >
      <fieldset
        disabled={save.isPending || save.isSuccess}
        className="min-w-0 space-y-5 p-5 sm:p-7"
      >
        {booking ? (
          <CurrentConsultation booking={booking} timeZone={timeZone} />
        ) : (
          <BookingFields form={form} teachers={teachers} />
        )}

        <div className="grid gap-5 sm:grid-cols-[0.9fr_1.1fr]">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="date">{booking ? 'New date' : 'Consultation date'}</Label>
            <Input
              id="date"
              type="date"
              required
              min={today}
              value={date}
              aria-invalid={!validDate}
              aria-describedby={!validDate ? 'date-error' : undefined}
              onChange={(event) => {
                setDate(event.target.value);
                resetField('scheduledAt');
              }}
            />
            {!validDate && (
              <p role="alert" id="date-error" className="field-error">
                Choose today or a later date.
              </p>
            )}
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="scheduledAt">Available time</Label>
            <select
              id="scheduledAt"
              required
              className="form-control"
              {...register('scheduledAt')}
              disabled={!times.length || slots.isError}
              aria-invalid={!!timeError}
              aria-describedby={timeError ? 'time-error' : undefined}
            >
              <option value="">
                {slots.isLoading
                  ? 'Loading times…'
                  : noTimes
                    ? 'No times available'
                    : 'Select a time'}
              </option>
              {groupSlots(times, timeZone).map(([label, starts]) => (
                <optgroup key={label} label={label}>
                  {starts.map((start) => (
                    <option key={start} value={start}>
                      {startTime.format(Date.parse(start))}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {timeError && (
              <p id="time-error" role="alert" className="field-error">
                {timeError}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <p className="flex items-center gap-2">
            <Globe2 className="size-4 shrink-0" aria-hidden />
            Times in {timeZone.replaceAll('_', ' ')}
          </p>
          <span aria-live="polite" className="font-semibold text-primary">
            {scheduledAt && !expired && timeRange(scheduledAt, timeZone)}
          </span>
        </div>
        {slots.isError ? (
          <Alert>
            Unable to load times.{' '}
            <button
              type="button"
              className="text-link cursor-pointer"
              onClick={() => slots.refetch()}
            >
              Try again
            </button>
          </Alert>
        ) : (
          noTimes && (
            <p className="text-sm text-muted" role="status">
              No times are available on this date. Try another date{booking ? '' : ' or teacher'}.
            </p>
          )
        )}
        {errors.root && <Alert>{errors.root.message}</Alert>}
      </fieldset>
      <div className="flex flex-col-reverse items-center justify-end gap-4 border-t border-[#e5ebe8] p-5 sm:flex-row sm:gap-6 sm:px-7">
        <Link
          href={back}
          className="text-link text-sm"
          aria-disabled={pending}
          onClick={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          disabled={
            pending ||
            slots.isLoading ||
            slots.isError ||
            noTimes ||
            !validDate ||
            (!booking && !teachers.data?.length)
          }
          className="w-full sm:w-auto"
        >
          {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {pending ? 'Saving…' : booking ? 'Save changes' : 'Book consultation'}
        </Button>
      </div>
    </form>
  );
}
