import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card px-5 py-11 text-center">
      <h3 className="mb-1.5 font-bold">{title}</h3>
      <p className="mb-2 text-muted">{description}</p>
      {action}
    </div>
  );
}
