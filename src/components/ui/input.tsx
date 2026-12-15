import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-xl border border-[#cdd8d3] bg-white px-4 text-base text-foreground shadow-xs transition-shadow outline-none placeholder:text-[#77847f] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/12 aria-invalid:border-red-600 aria-invalid:ring-red-600/12',
        className,
      )}
      {...props}
    />
  );
}
