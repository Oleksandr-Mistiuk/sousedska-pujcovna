import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { CatalogFilters, CatalogSort, CatalogViewMode, CategoryFilter } from '../types/item.ts';

const SORT_VALUES: readonly CatalogSort[] = ['newest', 'cheapest', 'alphabetical'];
const VIEW_MODES: readonly CatalogViewMode[] = ['grid', 'list'];

function parseOption<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find((option) => option === value) ?? fallback;
}

/** Catalog filters stored in the URL, so they survive navigation to a detail and back. */
export function useCatalogFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const categoryId = searchParams.get('category');
  const onlyAvailableNow = searchParams.get('available') === '1';
  const sort = parseOption(searchParams.get('sort'), SORT_VALUES, 'newest');
  const viewMode = parseOption(searchParams.get('view'), VIEW_MODES, 'grid');

  const filters = useMemo<CatalogFilters>(
    () => ({ query, categoryId, onlyAvailableNow, sort }),
    [query, categoryId, onlyAvailableNow, sort],
  );

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === null || value === '') next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return {
    filters,
    viewMode,
    hasActiveFilters: query !== '' || categoryId !== null || onlyAvailableNow,
    setQuery: useCallback((value: string) => { updateParam('q', value); }, [updateParam]),
    setCategory: useCallback((value: CategoryFilter) => { updateParam('category', value); }, [updateParam]),
    setOnlyAvailableNow: useCallback((value: boolean) => { updateParam('available', value ? '1' : null); }, [updateParam]),
    setSort: useCallback((value: CatalogSort) => { updateParam('sort', value === 'newest' ? null : value); }, [updateParam]),
    setViewMode: useCallback((value: CatalogViewMode) => { updateParam('view', value === 'grid' ? null : value); }, [updateParam]),
    clearFilters: useCallback(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          ['q', 'category', 'available'].forEach((key) => { next.delete(key); });
          return next;
        },
        { replace: true },
      );
    }, [setSearchParams]),
  };
}
