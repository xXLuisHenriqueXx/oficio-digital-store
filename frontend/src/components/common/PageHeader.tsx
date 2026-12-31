import type * as React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumb?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumb,
  action,
  children,
}: PageHeaderProps) {
  return (
    <section className="space-y-3">
      {breadcrumb}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-foreground">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {children}
    </section>
  );
}
