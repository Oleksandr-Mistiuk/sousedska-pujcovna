import type { CatalogSort, CatalogViewMode } from '../../types/item.ts';
import { SearchInput } from '../ui/SearchInput.tsx';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl.tsx';
import { Select, type SelectOption } from '../ui/Select.tsx';
import { Checkbox } from '../ui/Checkbox.tsx';

const SORT_OPTIONS: readonly SelectOption<CatalogSort>[] = [
  { value: 'newest', label: 'Nejnovější' },
  { value: 'cheapest', label: 'Nejlevnější' },
  { value: 'alphabetical', label: 'A–Z' },
];

const VIEW_OPTIONS: readonly SegmentOption<CatalogViewMode>[] = [
  { value: 'grid', label: 'Dlaždice' },
  { value: 'list', label: 'Seznam' },
];

interface CatalogToolbarProps {
  query: string;
  sort: CatalogSort;
  onlyAvailableNow: boolean;
  viewMode: CatalogViewMode;
  onQueryChange: (value: string) => void;
  onSortChange: (value: CatalogSort) => void;
  onOnlyAvailableNowChange: (value: boolean) => void;
  onViewModeChange: (value: CatalogViewMode) => void;
}

export function CatalogToolbar(props: CatalogToolbarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2.5">
      <SearchInput
        label="Hledat v katalogu"
        placeholder="Hledat, např. vrtačka"
        value={props.query}
        onChange={props.onQueryChange}
      />
      <Select label="Řazení" options={SORT_OPTIONS} value={props.sort} onChange={props.onSortChange} />
      <Checkbox
        label="Jen dostupné nyní"
        isChecked={props.onlyAvailableNow}
        onChange={props.onOnlyAvailableNowChange}
      />
      <SegmentedControl
        label="Zobrazení"
        options={VIEW_OPTIONS}
        value={props.viewMode}
        onChange={props.onViewModeChange}
      />
    </div>
  );
}
