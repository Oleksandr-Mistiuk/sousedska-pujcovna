import type { ReactNode } from 'react';
import { classNames } from '../../utils/classNames.ts';

export interface SummaryRow {
  label: string;
  value: ReactNode;
  /** Highlights the row as a total (bigger, separated by a line). */
  isTotal?: boolean;
}

/** Two-column label/value list (description list). */
export function SummaryList({ rows, className }: { rows: SummaryRow[]; className?: string }) {
  return (
    <dl className={classNames('grid grid-cols-[auto_minmax(0,1fr)] gap-y-1.5', className)}>
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className={classNames(row.isTotal ? 'mt-1 border-t border-line pt-2 text-xl font-extrabold' : 'text-muted')}>
            {row.label}
          </dt>
          <dd
            className={classNames(
              'm-0 pl-4 text-right font-semibold',
              row.isTotal && 'mt-1 border-t border-line pt-2 text-xl font-extrabold',
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
