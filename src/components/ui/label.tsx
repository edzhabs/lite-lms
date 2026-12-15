'use client';

import { Root } from '@radix-ui/react-label';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Label({ className, ...props }: ComponentProps<typeof Root>) {
  return (
    <Root data-slot="label" className={cn('block text-sm font-semibold', className)} {...props} />
  );
}
