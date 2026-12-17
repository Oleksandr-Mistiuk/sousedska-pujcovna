import type { BuildingCategory, ManagedCategory } from '../../types/item.ts';
import { formatCzk, formatOfferCount } from '../../utils/format.ts';
import { Button } from '../ui/Button.tsx';
import { DataTable } from '../ui/DataTable.tsx';

interface CategoryTableProps {
  entries: ManagedCategory[];
  pendingCategoryId: string | null;
  onDelete: (category: BuildingCategory) => void;
}

/** Categories of the building; only an empty one can be deleted (the server checks it again). */
export function CategoryTable({ entries, pendingCategoryId, onDelete }: CategoryTableProps) {
  return (
    <DataTable
      columns={['Kategorie', 'Doporučená max. kauce', 'Nabídky', 'Akce']}
      rows={entries.map(({ category, offerCount }) => ({
        key: category.id,
        cells: [
          <b key="name">{category.name}</b>,
          formatCzk(category.recommendedMaxDeposit),
          offerCount === 0 ? 'žádné' : formatOfferCount(offerCount),
          offerCount === 0 ? (
            <Button
              key="delete"
              variant="danger"
              size="sm"
              disabled={pendingCategoryId === category.id}
              onClick={() => {
                onDelete(category);
              }}
            >
              Smazat
            </Button>
          ) : (
            <span key="locked" className="text-[13px] text-muted">
              Nejdřív přesunout nabídky
            </span>
          ),
        ],
      }))}
    />
  );
}
