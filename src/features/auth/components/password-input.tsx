'use client';

import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { Input } from '@/components/ui/input';

export function PasswordInput(props: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const label = props.name === 'confirmPassword' ? 'password confirmation' : 'password';

  return (
    <div className="relative">
      <LockKeyhole aria-hidden className="field-icon" />
      <Input {...props} type={visible ? 'text' : 'password'} className="px-11" />
      <button
        type="button"
        className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-xl text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        aria-label={`${visible ? 'Hide' : 'Show'} ${label}`}
        onClick={() => setVisible(!visible)}
      >
        <Icon className="size-[1.15rem]" aria-hidden />
      </button>
    </div>
  );
}
