import type * as React from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-10 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground placeholder:text-[#A1A1AA] transition-colors focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-[#71717A] aria-invalid:border-red-600',
        className,
      )}
      {...props}
    />
  );
}
