import type { ReactNode } from 'react';
import { Card } from './Card.tsx';

export interface DataTableRow {
  key: string;
  /** One cell per column, in the order of `columns`. */
  cells: ReactNode[];
}

interface DataTableProps {
  columns: readonly string[];
  rows: DataTableRow[];
}

const CELL_CLASS =
  'border-line px-2.5 py-2.5 align-middle max-sm:grid max-sm:grid-cols-[7.5em_minmax(0,1fr)] max-sm:p-0.5 sm:border-b';

/** Simple table in a card. On narrow screens each row stacks into label/value pairs. */
export function DataTable({ columns, rows }: DataTableProps) {
  return (
    <Card as="div">
      <table className="w-full border-collapse text-[15px] max-sm:text-sm">
        <thead className="max-sm:hidden">
          <tr>
            {columns.map((column) => (
              <th key={column} className="border-b border-line px-2.5 py-2 text-left text-[13px] font-semibold text-muted">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="max-sm:grid max-sm:border-b max-sm:border-line max-sm:py-2.5 max-sm:last:border-b-0">
              {row.cells.map((cell, index) => (
                <td key={columns[index] ?? index} className={CELL_CLASS}>
                  <span className="text-[13px] text-muted sm:hidden">{columns[index]}</span>
                  <span>{cell}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
