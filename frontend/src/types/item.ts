import type { DateRange, IsoDate } from './common.ts';
import type { UserSummary } from './user.ts';

/** Colour tone of the category tile, decoupled from the (editable) category name. */
export type CategoryTone = 'tools' | 'garden' | 'household' | 'kids' | 'outdoor' | 'other';

/** Item category, managed per building by the local administrator. */
export interface Category {
  id: string;
  name: string;
  tone: CategoryTone;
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

export type ItemStatus = 'ACTIVE' | 'PAUSED';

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
  ownerBlocks: DateRange[];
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
