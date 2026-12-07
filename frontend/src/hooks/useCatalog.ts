import { useCallback } from 'react';
import { getCatalog, getCategories } from '../services/catalogService.ts';
import type { CatalogFilters } from '../types/item.ts';
import { useAsyncData } from './useAsyncData.ts';

export function useCatalog(filters: CatalogFilters) {
  const load = useCallback(() => getCatalog(filters), [filters]);
  return useAsyncData(load);
}

export function useCategories() {
  return useAsyncData(getCategories);
}
