import * as Dialog from '@radix-ui/react-alert-dialog';
import { Button } from '@/components/ui/button';
import { displayDate, timeRange, type Consultation } from '../display';

type Props = {
  booking: Consultation;
  timeZone: string;
  onConfirm: () => void;
};

export function CancelDialog({ booking, timeZone, onConfirm }: Props) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="cursor-pointer rounded py-2 font-semibold text-[#b13838] hover:underline">
        Cancel
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-[#102f29]/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
          <Dialog.Title className="text-xl font-semibold">Cancel consultation?</Dialog.Title>
          <Dialog.Description className="mt-3 leading-relaxed text-muted">
            Your consultation with {booking.teacher.name} on{' '}
            {displayDate(booking.scheduledAt, timeZone)} at{' '}
            {timeRange(booking.scheduledAt, timeZone)} will be cancelled. This cannot be undone.
          </Dialog.Description>
          <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Dialog.Cancel asChild>
              <Button className="border border-[#cedbd5] bg-white text-foreground hover:bg-[#f3f8f5]">
                Keep booking
              </Button>
            </Dialog.Cancel>
            <Dialog.Action asChild>
              <Button onClick={onConfirm} className="bg-[#ad3131] hover:bg-[#902525]">
                Cancel consultation
              </Button>
            </Dialog.Action>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
