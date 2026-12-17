import type { BuildingCategory, CatalogFilters, CatalogItem } from '../types/item.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/** API: GET /api/categories – categories of the building with their recommended deposits. */
export function getCategories(): Promise<BuildingCategory[]> {
  return mockRequest(() => mockServer.listCategories());
}

/** API: GET /api/items?query=&categoryId=&onlyAvailableNow=&sort= */
export function getCatalog(filters: CatalogFilters): Promise<CatalogItem[]> {
  return mockRequest(() => mockServer.listCatalog(filters));
}

/** API: GET /api/items/:itemId */
export function getCatalogItem(itemId: string): Promise<CatalogItem> {
  return mockRequest(() => mockServer.getCatalogItem(itemId));
}
