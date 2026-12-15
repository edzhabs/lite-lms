import type { UseFormReturn } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { useTeachers } from '../client';
import { displayDate, timeRange, type Consultation } from '../display';
import type { Booking } from '../schemas';
import { TeacherAvatar } from './consultation-list';

export function CurrentConsultation({
  booking,
  timeZone,
}: {
  booking: Consultation;
  timeZone: string;
}) {
  return (
    <div className="space-y-3 rounded-xl bg-[#f1f7f4] p-4 text-sm">
      <p className="font-semibold text-primary">Current consultation</p>
      <div className="flex items-center gap-3">
        <TeacherAvatar name={booking.teacher.name} />
        <div>
          <p className="font-semibold">{booking.teacher.name}</p>
          <p className="text-muted">
            {displayDate(booking.scheduledAt, timeZone)} ·{' '}
            {timeRange(booking.scheduledAt, timeZone, true)}
          </p>
        </div>
      </div>
      <p className="wrap-anywhere">
        <span className="font-medium">
          {booking.firstName} {booking.lastName}
        </span>{' '}
        · {booking.reason}
      </p>
    </div>
  );
}

type Props = { form: UseFormReturn<Booking>; teachers: ReturnType<typeof useTeachers> };

export function BookingFields({ form, teachers }: Props) {
  const {
    register,
    resetField,
    formState: { errors },
  } = form;
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        {(['firstName', 'lastName'] as const).map((name) => {
          const label = name === 'firstName' ? 'First name' : 'Last name';
          return (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>{label}</Label>
              <Input
                id={name}
                required
                autoComplete={name === 'firstName' ? 'given-name' : 'family-name'}
                {...register(name)}
                aria-invalid={!!errors[name]}
                aria-describedby={errors[name] ? name + '-error' : undefined}
              />
              {errors[name] && (
                <p id={name + '-error'} role="alert" className="field-error">
                  Enter your {label.toLowerCase()}.
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="space-y-2">
        <Label htmlFor="reason">Reason for consultation</Label>
        <textarea
          id="reason"
          rows={2}
          required
          placeholder="What would you like to discuss?"
          className="form-control block resize-y"
          {...register('reason')}
          aria-invalid={!!errors.reason}
          aria-describedby={errors.reason ? 'reason-error' : undefined}
        />
        {errors.reason && (
          <p id="reason-error" role="alert" className="field-error">
            Enter a reason for your consultation.
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="teacherId">Teacher</Label>
        <select
          id="teacherId"
          required
          className="form-control"
          disabled={!teachers.data?.length}
          {...register('teacherId', { onChange: () => resetField('scheduledAt') })}
          aria-invalid={!!errors.teacherId}
          aria-describedby={errors.teacherId ? 'teacher-error' : undefined}
        >
          <option value="">{teachers.isPending ? 'Loading teachers…' : 'Select a teacher'}</option>
          {teachers.data?.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.name}
            </option>
          ))}
        </select>
        {teachers.isError ? (
          <Alert>
            Unable to load teachers.{' '}
            <button
              type="button"
              className="text-link cursor-pointer"
              onClick={() => teachers.refetch()}
            >
              Try again
            </button>
          </Alert>
        ) : teachers.data?.length === 0 ? (
          <p role="status" className="text-sm text-muted">
            No teachers are available.
          </p>
        ) : (
          errors.teacherId && (
            <p id="teacher-error" role="alert" className="field-error">
              Select a teacher.
            </p>
          )
        )}
      </div>
    </>
  );
}
