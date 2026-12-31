import type * as React from 'react';
import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex min-h-[88px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-[#9CA3AF] transition-colors focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-secondary disabled:text-[#6B7280] aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  );
}
