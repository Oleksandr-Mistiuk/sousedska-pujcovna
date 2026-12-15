import { useCallback } from 'react';
import {
  createAccountBlock,
  createGlobalCategory,
  deleteAccountBlock,
  deleteGlobalCategory,
  getAccountBlocks,
  getAuditLog,
  getGlobalCategories,
  getPlatformOverview,
} from '../services/platformService.ts';
import type { AccountBlock, AccountBlockInput, GlobalCategory, GlobalCategoryInput } from '../types/platform.ts';
import { PLATFORM_ERROR_OVERRIDES, platformToasts } from '../utils/platformMessages.ts';
import { useActionRunner } from './useActionRunner.ts';
import { useAsyncData } from './useAsyncData.ts';
import { useCandidacyDecisions } from './useCommunity.ts';

/* Screens of the global administrator. */

export function usePlatformOverview() {
  const overview = useAsyncData(getPlatformOverview);
  return { overview, candidacyDecisions: useCandidacyDecisions(overview.reload) };
}

/** Audit log, optionally of one building (`null` = all), with the buildings for the filter. */
export function useAuditLog(buildingId: string | null) {
  const rows = useAsyncData(useCallback(() => getAuditLog(buildingId), [buildingId]));
  const overview = useAsyncData(getPlatformOverview);
  return { rows, buildings: overview.data?.buildings.map((entry) => entry.building) ?? [] };
}

/** Category templates; local administrators read them as suggestions (UC13). */
export function useGlobalCategoryTemplates() {
  return useAsyncData(getGlobalCategories);
}

export function useGlobalCategories() {
  const categories = useGlobalCategoryTemplates();
  const { pendingId, run, reportFailure } = useActionRunner(categories.reload, PLATFORM_ERROR_OVERRIDES);
  return {
    categories,
    pendingCategoryId: pendingId,
    create: (input: GlobalCategoryInput) =>
      run('new-category', () => createGlobalCategory(input), (category) => platformToasts.categoryCreated(category.name)),
    remove: async (category: GlobalCategory) => {
      reportFailure(
        await run(category.id, () => deleteGlobalCategory(category.id), platformToasts.categoryDeleted(category.name)),
      );
    },
  };
}

export function useAccountBlocks() {
  const blocks = useAsyncData(getAccountBlocks);
  const { pendingId, run, reportFailure } = useActionRunner(blocks.reload, PLATFORM_ERROR_OVERRIDES);
  return {
    blocks,
    pendingBlockId: pendingId,
    create: (input: AccountBlockInput) =>
      run('new-block', () => createAccountBlock(input), (block) => platformToasts.blocked(block.value)),
    remove: async (block: AccountBlock) => {
      reportFailure(await run(block.id, () => deleteAccountBlock(block.id), platformToasts.unblocked(block.value)));
    },
  };
}
