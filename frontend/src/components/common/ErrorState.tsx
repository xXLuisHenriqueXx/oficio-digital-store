import { RefreshCw } from 'lucide-react';
import type * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface ErrorStateProps {
  title: string;
  description: string;
  onRetry: () => void;
  secondaryAction?: React.ReactNode;
}

export function ErrorState({
  title,
  description,
  onRetry,
  secondaryAction,
}: ErrorStateProps) {
  return (
    <Card role="alert" className="max-w-lg">
      <CardContent className="p-6 sm:p-8 space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-base font-medium text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={onRetry}>
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            Tentar novamente
          </Button>
          {secondaryAction}
        </div>
      </CardContent>
    </Card>
  );
}
