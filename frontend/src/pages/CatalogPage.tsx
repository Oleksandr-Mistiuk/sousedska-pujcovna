import { useEffect, useEffectEvent, useState } from 'react';
import { CatalogResults } from '../components/catalog/CatalogResults.tsx';
import { CatalogToolbar } from '../components/catalog/CatalogToolbar.tsx';
import { CategoryFilter } from '../components/catalog/CategoryFilter.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useCatalog, useCategories } from '../hooks/useCatalog.ts';
import { useCatalogFilters } from '../hooks/useCatalogFilters.ts';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';
import { useResidentBuilding } from '../hooks/useSession.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

const SEARCH_DEBOUNCE_MS = 250;

/** UC1 – search and browse items offered by neighbours in the same building. */
export function CatalogPage() {
  const building = useResidentBuilding();
  const catalogFilters = useCatalogFilters();
  const { filters, viewMode, setQuery } = catalogFilters;
  // The input keeps its own state so fast typing is never slowed down by URL updates.
  const [queryInput, setQueryInput] = useState(filters.query);
  const debouncedQuery = useDebouncedValue(queryInput, SEARCH_DEBOUNCE_MS);
  const syncQueryToUrl = useEffectEvent((query: string) => {
    if (query !== filters.query) setQuery(query);
  });
  useEffect(() => {
    syncQueryToUrl(debouncedQuery);
  }, [debouncedQuery]);

  const catalog = useCatalog(filters);
  const categories = useCategories();

  return (
    <>
      <PageHeader title="Katalog domu" description={`${building.name} · předměty od sousedů z vašeho domu`} />

      <CatalogToolbar
        query={queryInput}
        sort={filters.sort}
        onlyAvailableNow={filters.onlyAvailableNow}
        viewMode={viewMode}
        onQueryChange={setQueryInput}
        onSortChange={catalogFilters.setSort}
        onOnlyAvailableNowChange={catalogFilters.setOnlyAvailableNow}
        onViewModeChange={catalogFilters.setViewMode}
      />

      {categories.data && (
        <CategoryFilter
          categories={categories.data}
          selectedId={filters.categoryId}
          onChange={catalogFilters.setCategory}
        />
      )}

      {catalog.error !== undefined ? (
        <Alert tone="danger">{getErrorMessage(catalog.error)}</Alert>
      ) : catalog.data ? (
        <CatalogResults
          items={catalog.data}
          viewMode={viewMode}
          isRefreshing={catalog.isLoading}
          onClearFilters={() => {
            setQueryInput('');
            catalogFilters.clearFilters();
          }}
        />
      ) : (
        <LoadingIndicator label="Načítání katalogu…" />
      )}
    </>
  );
}
