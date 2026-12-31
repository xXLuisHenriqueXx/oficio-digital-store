import type * as React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Card className="max-w-lg">
      <CardContent className="p-6 sm:p-8 space-y-4">
        <div className="space-y-1.5">
          <h2 className="font-serif text-xl font-normal text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        {action && <div className="flex flex-wrap items-center gap-3">{action}</div>}
      </CardContent>
    </Card>
  );
}
