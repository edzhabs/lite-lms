import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function buttonClass(className?: string) {
  return cn(
    'inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[0.96rem] font-semibold text-white shadow-xs transition-colors hover:bg-[#104a3f] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-70',
    className,
  );
}

export function Button({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return <button type={type} data-slot="button" className={buttonClass(className)} {...props} />;
}
