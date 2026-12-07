import type { CatalogItem, CatalogViewMode } from '../../types/item.ts';
import { classNames } from '../../utils/classNames.ts';
import { formatItemCount } from '../../utils/format.ts';
import { Button } from '../ui/Button.tsx';
import { EmptyState } from '../ui/EmptyState.tsx';
import { ItemCard } from './ItemCard.tsx';

interface CatalogResultsProps {
  items: CatalogItem[];
  viewMode: CatalogViewMode;
  isRefreshing: boolean;
  onClearFilters: () => void;
}

export function CatalogResults({ items, viewMode, isRefreshing, onClearFilters }: CatalogResultsProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Žádné odpovídající předměty"
        description="Zkuste jinou kategorii nebo zrušte filtry."
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            Zrušit filtry
          </Button>
        }
      />
    );
  }

  return (
    <div aria-busy={isRefreshing} className={classNames('transition-opacity', isRefreshing && 'opacity-60')}>
      <p className="mb-2.5 text-sm text-muted" aria-live="polite">
        {formatItemCount(items.length)}
      </p>
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4'
            : 'flex flex-col gap-2.5'
        }
      >
        {items.map((entry) => (
          <ItemCard key={entry.item.id} entry={entry} layout={viewMode} />
        ))}
      </div>
    </div>
  );
}
