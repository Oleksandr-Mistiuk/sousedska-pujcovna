import type {
  AccountBlock,
  AccountBlockInput,
  AuditLogRow,
  GlobalCategory,
  GlobalCategoryInput,
  PlatformOverview,
} from '../types/platform.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/* Screens of the global administrator (overview, audit log, code lists, account blocks). */

/** API: GET /api/admin/overview */
export function getPlatformOverview(): Promise<PlatformOverview> {
  return mockRequest(() => mockServer.getPlatformOverview());
}

/** API: GET /api/admin/audit-log?buildingId= */
export function getAuditLog(buildingId: string | null): Promise<AuditLogRow[]> {
  return mockRequest(() => mockServer.listAuditLog(buildingId));
}

/** API: GET /api/category-templates – also offered to local administrators when they add a category. */
export function getGlobalCategories(): Promise<GlobalCategory[]> {
  return mockRequest(() => mockServer.listGlobalCategories());
}

/** API: POST /api/admin/category-templates  body: GlobalCategoryInput – 409 CATEGORY_EXISTS. */
export function createGlobalCategory(input: GlobalCategoryInput): Promise<GlobalCategory> {
  return mockRequest(() => mockServer.createGlobalCategory(input));
}

/** API: DELETE /api/admin/category-templates/:categoryId */
export function deleteGlobalCategory(categoryId: string): Promise<void> {
  return mockRequest(() => {
    mockServer.deleteGlobalCategory(categoryId);
  });
}

/** API: GET /api/admin/blocks */
export function getAccountBlocks(): Promise<AccountBlock[]> {
  return mockRequest(() => mockServer.listAccountBlocks());
}

/** API: POST /api/admin/blocks  body: AccountBlockInput – 409 BLOCK_EXISTS. */
export function createAccountBlock(input: AccountBlockInput): Promise<AccountBlock> {
  return mockRequest(() => mockServer.createAccountBlock(input));
}

/** API: DELETE /api/admin/blocks/:blockId – idempotent. */
export function deleteAccountBlock(blockId: string): Promise<void> {
  return mockRequest(() => {
    mockServer.deleteAccountBlock(blockId);
  });
}
