import type { HouseRules, HouseRulesInput, HouseRulesPublication } from '../../../types/houseRules.ts';
import type {
  BuildingCategory,
  CategoryInput,
  HideOfferInput,
  Item,
  ItemVersionInput,
  ManagedCategory,
  ModeratedOffer,
} from '../../../types/item.ts';
import { normalizeForComparison } from '../../../utils/format.ts';
import {
  isDepositAmount,
  isLoanDaysLimit,
  MAX_CATEGORY_NAME_LENGTH,
  MAX_HOUSE_RULES_TEXT_LENGTH,
  MAX_MODERATION_REASON_LENGTH,
} from '../../../utils/houseRulesPolicy.ts';
import type { StoredCategory } from '../mockData.ts';
import { assertVersion, findUser, findVisibleItem, requireLocalAdmin, requireResident, toSummary, touchRecord } from './access.ts';
import { recordCatalogAudit } from './auditLog.ts';
import { requireText } from './inputValidation.ts';
import { adjustmentsToRules, categoriesOf, houseRulesOf, toBuildingCategory } from './offers.ts';
import { conflict, invalidInput, notFound } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* UC13 – categories, house rules and moderation of offers, managed by the local administrator. */

function offersInCategory(categoryId: string): Item[] {
  return state.db.items.filter((item) => item.category.id === categoryId);
}

/** Published offers of the administrator's building; drafts are private to their owners. */
function findModeratedItem(itemId: string, input: ItemVersionInput): Item {
  const admin = requireLocalAdmin();
  const item = findVisibleItem(itemId);
  if (item.buildingId !== admin.buildingId || item.status === 'DRAFT') throw notFound();
  assertVersion(item, input.expectedVersion);
  return item;
}

export const buildingApi = {
  /** Every resident can read the rules of their building. */
  getHouseRules(): HouseRules {
    return houseRulesOf(requireResident().buildingId);
  },

  /**
   * New limits apply to new loans and offers at once. Published offers above them are lowered in
   * the same transaction (so nobody can reserve beyond the rules); running loans keep their terms.
   */
  publishHouseRules(input: HouseRulesInput): HouseRulesPublication {
    const admin = requireLocalAdmin();
    const rules = houseRulesOf(admin.buildingId);
    assertVersion(rules, input.expectedVersion);
    const text = requireText(input.text, MAX_HOUSE_RULES_TEXT_LENGTH, true);
    if (!isLoanDaysLimit(input.maxLoanDays) || !isDepositAmount(input.maxDeposit)) throw invalidInput('Invalid limits');

    touchRecord(rules, {
      text,
      maxLoanDays: input.maxLoanDays,
      maxDeposit: input.maxDeposit,
      publishedAt: nowIso(),
      publishedById: admin.id,
    });

    let adjustedOffers = 0;
    for (const item of state.db.items.filter((candidate) => candidate.buildingId === admin.buildingId)) {
      const changes = adjustmentsToRules(item, rules);
      if (changes) {
        touchRecord(item, changes);
        adjustedOffers += 1;
      }
    }
    recordCatalogAudit(
      'HOUSE_RULES_PUBLISHED',
      { buildingId: admin.buildingId, subjectId: rules.id, subjectLabel: 'Pravidla komunity' },
      admin.id,
    );
    return { rules, adjustedOffers };
  },

  listManagedCategories(): ManagedCategory[] {
    const admin = requireLocalAdmin();
    return categoriesOf(admin.buildingId)
      .map((category) => ({ category: toBuildingCategory(category), offerCount: offersInCategory(category.id).length }))
      .sort((a, b) => a.category.name.localeCompare(b.category.name, 'cs'));
  },

  /** Names are unique within the building regardless of case, diacritics and spaces. */
  createCategory(input: CategoryInput): BuildingCategory {
    const admin = requireLocalAdmin();
    const name = requireText(input.name, MAX_CATEGORY_NAME_LENGTH, true);
    if (!isDepositAmount(input.recommendedMaxDeposit)) throw invalidInput('Invalid deposit');
    const key = normalizeForComparison(name);
    if (categoriesOf(admin.buildingId).some((category) => normalizeForComparison(category.name) === key)) {
      throw conflict('CATEGORY_EXISTS', 'Category already exists');
    }

    const category: StoredCategory = {
      id: nextId('category'),
      name,
      tone: 'other',
      recommendedMaxDeposit: input.recommendedMaxDeposit,
      buildingId: admin.buildingId,
    };
    state.db.categories.push(category);
    recordCatalogAudit('CATEGORY_CREATED', { buildingId: admin.buildingId, subjectId: category.id, subjectLabel: name }, admin.id);
    return toBuildingCategory(category);
  },

  /**
   * Checked and deleted in one transaction, so an offer saved into the category at the same moment
   * either blocks the deletion or is refused with CATEGORY_REMOVED – it is never left without a category.
   */
  deleteCategory(categoryId: string): void {
    const admin = requireLocalAdmin();
    const category = categoriesOf(admin.buildingId).find((candidate) => candidate.id === categoryId);
    if (!category) throw notFound();
    if (offersInCategory(categoryId).length > 0) throw conflict('CATEGORY_NOT_EMPTY', 'Category contains offers');

    state.db.categories = state.db.categories.filter((candidate) => candidate.id !== categoryId);
    recordCatalogAudit(
      'CATEGORY_DELETED',
      { buildingId: admin.buildingId, subjectId: category.id, subjectLabel: category.name },
      admin.id,
    );
  },

  listModeratedOffers(): ModeratedOffer[] {
    const admin = requireLocalAdmin();
    return state.db.items
      .filter((item) => item.buildingId === admin.buildingId && item.status !== 'DRAFT')
      .sort((a, b) => a.title.localeCompare(b.title, 'cs'))
      .map((item) => ({ item, owner: toSummary(findUser(item.ownerId)) }));
  },

  /** Removes an inappropriate offer from the catalog; the owner keeps it and sees the reason. */
  hideOffer(itemId: string, input: HideOfferInput): Item {
    const item = findModeratedItem(itemId, input);
    const adminId = state.currentUserId;
    if (item.moderation !== null) throw conflict('INVALID_STATE', 'Offer is already hidden');
    const reason = requireText(input.reason, MAX_MODERATION_REASON_LENGTH, true);
    touchRecord(item, { moderation: { hiddenAt: nowIso(), hiddenById: adminId, reason } });
    recordCatalogAudit('OFFER_HIDDEN', { buildingId: item.buildingId, subjectId: item.id, subjectLabel: item.title }, adminId);
    return item;
  },

  restoreOffer(itemId: string, input: ItemVersionInput): Item {
    const item = findModeratedItem(itemId, input);
    if (item.moderation === null) throw conflict('INVALID_STATE', 'Offer is not hidden');
    touchRecord(item, { moderation: null });
    recordCatalogAudit(
      'OFFER_RESTORED',
      { buildingId: item.buildingId, subjectId: item.id, subjectLabel: item.title },
      state.currentUserId,
    );
    return item;
  },
};
