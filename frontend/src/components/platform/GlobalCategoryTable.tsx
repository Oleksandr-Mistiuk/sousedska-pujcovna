import type { GlobalCategory } from '../../types/platform.ts';
import { formatCzk } from '../../utils/format.ts';
import { Button } from '../ui/Button.tsx';
import { DataTable } from '../ui/DataTable.tsx';

interface GlobalCategoryTableProps {
  categories: GlobalCategory[];
  pendingCategoryId: string | null;
  onDelete: (category: GlobalCategory) => void;
}

/** Category templates offered to the local administrators of all buildings. */
export function GlobalCategoryTable({ categories, pendingCategoryId, onDelete }: GlobalCategoryTableProps) {
  return (
    <DataTable
      columns={['Kategorie', 'Doporučená max. kauce', 'Akce']}
      rows={categories.map((category) => ({
        key: category.id,
        cells: [
          <b key="name">{category.name}</b>,
          formatCzk(category.recommendedMaxDeposit),
          <Button
            key="delete"
            variant="danger"
            size="sm"
            disabled={pendingCategoryId === category.id}
            onClick={() => {
              onDelete(category);
            }}
          >
            Odebrat
          </Button>,
        ],
      }))}
    />
  );
}
