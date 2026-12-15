import type { DateRange, IsoDate, IsoDateTime } from './common.ts';
import type { UserSummary } from './user.ts';

/** Colour tone of the category tile, decoupled from the (editable) category name. */
export type CategoryTone = 'tools' | 'garden' | 'household' | 'kids' | 'outdoor' | 'other';

/** Item category, managed per building by the local administrator (UC13). */
export interface Category {
  id: string;
  name: string;
  tone: CategoryTone;
}

/** Category as offered in the building, with the deposit the administrator recommends for it. */
export interface BuildingCategory extends Category {
  /** Hint for owners in the offer form; only the house limit is enforced. */
  recommendedMaxDeposit: number;
}

/** Key of the built-in illustration used when an item has no photo. */
export type ItemIllustration =
  | 'drill'
  | 'ladder'
  | 'tent'
  | 'washer'
  | 'sewing'
  | 'stroller'
  | 'mower'
  | 'projector'
  | 'saw'
  | 'box';

/**
 * Life cycle of an offer set by its owner (UC11, UC12): a draft is private, an active offer is in the
 * catalog, a paused one is not (its running loans continue). Hiding by an administrator is separate.
 */
export type ItemStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED';

/** A date range the owner keeps the item for personal use (UC12). */
export interface OwnerBlock extends DateRange {
  id: string;
}

/** An administrator removed the offer from the catalog because it breaks the house rules (UC13). */
export interface ItemModeration {
  hiddenAt: IsoDateTime;
  hiddenById: string;
  /** Shown to the owner, so they know what to fix. */
  reason: string;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  category: Category;
  illustration: ItemIllustration;
  imageUrl: string | null;
  ownerId: string;
  buildingId: string;
  /** Daily fee in CZK, 0 = free. */
  dailyFee: number;
  /** Refundable deposit in CZK, 0 = none. */
  deposit: number;
  maxLoanDays: number;
  pickupLocation: string;
  status: ItemStatus;
  createdAt: IsoDate;
  /** Date ranges the owner keeps the item for personal use. */
  ownerBlocks: OwnerBlock[];
  /** `null` unless an administrator hid the offer. */
  moderation: ItemModeration | null;
  /**
   * Optimistic versioning of the offer's details and state, which the owner and an administrator
   * can change at the same time. Owner blocks are checked against the calendar instead.
   */
  version: number;
}

/** Item enriched with its owner and current availability. */
export interface CatalogItem {
  item: Item;
  owner: UserSummary;
  /** Return date of the currently running loan, `null` when the item is available now. */
  borrowedUntil: IsoDate | null;
  isOwnedByCurrentUser: boolean;
}

export type CatalogSort = 'newest' | 'cheapest' | 'alphabetical';

/** `null` = all categories. */
export type CategoryFilter = string | null;

export interface CatalogFilters {
  query: string;
  categoryId: CategoryFilter;
  onlyAvailableNow: boolean;
  sort: CatalogSort;
}

export type CatalogViewMode = 'grid' | 'list';

/** What the owner fills in when adding or editing an offer (UC11, UC12). */
export interface OfferInput {
  title: string;
  categoryId: string;
  description: string;
  pickupLocation: string;
  illustration: ItemIllustration;
  /** Downscaled photo as a data URL; `null` shows the illustration. */
  imageUrl: string | null;
  dailyFee: number;
  deposit: number;
  maxLoanDays: number;
}

/** A new offer is either published right away or saved as a private draft. */
export interface CreateOfferInput extends OfferInput {
  publish: boolean;
}

export interface UpdateOfferInput extends OfferInput {
  expectedVersion: number;
  /** Publishes a draft together with the changes; ignored for offers that were already published. */
  publish: boolean;
}

export interface ItemVersionInput {
  expectedVersion: number;
}

/** One offer in "Moje nabídky". */
export interface OwnOffer {
  item: Item;
  /** Return date of the loan running now, `null` when the item is at home. */
  borrowedUntil: IsoDate | null;
  completedLoans: number;
  /** Requests and approved loans that are still ahead. */
  upcomingLoans: number;
}

/** A category in the administrator's settings (UC13). */
export interface ManagedCategory {
  category: BuildingCategory;
  /** Offers of any state in the category; a category can be deleted only when it is empty. */
  offerCount: number;
}

export interface CategoryInput {
  name: string;
  recommendedMaxDeposit: number;
}

/** An offer as the administrator sees it in the moderation list (drafts are private). */
export interface ModeratedOffer {
  item: Item;
  owner: UserSummary;
}

export interface HideOfferInput extends ItemVersionInput {
  reason: string;
}
