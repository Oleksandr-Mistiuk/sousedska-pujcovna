import type { DateRange } from '../../../types/common.ts';
import type {
  CreateOfferInput,
  Item,
  ItemVersionInput,
  OwnOffer,
  UpdateOfferInput,
} from '../../../types/item.ts';
import type { LoanStatus } from '../../../types/loan.ts';
import { countDays, eachDayOfRange, todayIso } from '../../../utils/date.ts';
import { OWNER_BLOCK_MAX_DAYS } from '../../../utils/offerPolicy.ts';
import { assertVersion, requireResident, touchRecord } from './access.ts';
import { dayAvailability, runningLoan } from './availability.ts';
import { requireOwnedItem, toOfferAttributes } from './offers.ts';
import { conflict, invalidInput } from './serverErrors.ts';
import { nextId, state } from './serverState.ts';

/* UC11 – adding an offer, UC12 – managing own offers and blocking days for personal use. */

const COMPLETED_STATUSES: readonly LoanStatus[] = ['RETURNED', 'RESOLVED'];
const UPCOMING_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED'];

function toOwnOffer(item: Item): OwnOffer {
  const loans = state.db.loans.filter((loan) => loan.itemId === item.id);
  return {
    item,
    borrowedUntil: runningLoan(item)?.to ?? null,
    completedLoans: loans.filter((loan) => COMPLETED_STATUSES.includes(loan.status)).length,
    upcomingLoans: loans.filter((loan) => UPCOMING_STATUSES.includes(loan.status)).length,
  };
}

/** Owner's offer whose details or state change; the change must be based on the current version. */
function requireOwnedVersion(itemId: string, input: ItemVersionInput): Item {
  const { item } = requireOwnedItem(itemId);
  assertVersion(item, input.expectedVersion);
  return item;
}

export const offerApi = {
  listMyOffers(): OwnOffer[] {
    const resident = requireResident();
    return state.db.items
      .filter((item) => item.ownerId === resident.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toOwnOffer);
  },

  getMyOffer(itemId: string): OwnOffer {
    return toOwnOffer(requireOwnedItem(itemId).item);
  },

  /** A published offer appears in the catalog at once; a draft stays private until it is complete. */
  createOffer(input: CreateOfferInput): Item {
    const resident = requireResident();
    const attributes = toOfferAttributes(input, resident.buildingId, input.publish ? 'PUBLISHED' : 'DRAFT');
    const item: Item = {
      ...attributes,
      id: nextId('item'),
      ownerId: resident.id,
      buildingId: resident.buildingId,
      status: input.publish ? 'ACTIVE' : 'DRAFT',
      createdAt: todayIso(),
      ownerBlocks: [],
      moderation: null,
      version: 1,
    };
    state.db.items.push(item);
    return item;
  },

  /**
   * Changes take effect in the catalog immediately; running and requested loans keep the fee and
   * deposit they were created with. A draft can be published together with the changes.
   */
  updateOffer(itemId: string, input: UpdateOfferInput): Item {
    const item = requireOwnedVersion(itemId, input);
    const isDraft = item.status === 'DRAFT';
    const willBeDraft = isDraft && !input.publish;
    const attributes = toOfferAttributes(input, item.buildingId, willBeDraft ? 'DRAFT' : 'PUBLISHED');
    return touchRecord(item, { ...attributes, ...(isDraft && input.publish ? { status: 'ACTIVE' as const } : {}) });
  },

  /** Removes the offer from the catalog; loans that were already agreed continue. */
  pauseOffer(itemId: string, input: ItemVersionInput): Item {
    const item = requireOwnedVersion(itemId, input);
    if (item.status !== 'ACTIVE') throw conflict('INVALID_STATE', 'Only an active offer can be paused');
    return touchRecord(item, { status: 'PAUSED' });
  },

  activateOffer(itemId: string, input: ItemVersionInput): Item {
    const item = requireOwnedVersion(itemId, input);
    if (item.status !== 'PAUSED') throw conflict('INVALID_STATE', 'Only a paused offer can be activated');
    return touchRecord(item, { status: 'ACTIVE' });
  },

  /**
   * Blocks days for the owner's personal use. Runs as one transaction with the same day check as a
   * reservation lock: a day that is booked, requested or held by a neighbour's TTL lock cannot be taken.
   */
  addOwnerBlock(itemId: string, range: DateRange): Item {
    const { item, owner } = requireOwnedItem(itemId);
    const today = todayIso();
    if (range.from > range.to || range.from < today) throw invalidInput('Invalid range');
    if (countDays(range) > OWNER_BLOCK_MAX_DAYS) throw invalidInput('Range is too long');

    const states = eachDayOfRange(range).map((date) => dayAvailability(item, date, owner.id, today));
    if (states.includes('temporarilyLocked')) {
      throw conflict('DATES_TEMPORARILY_LOCKED', 'A neighbour is reserving some of the days');
    }
    if (states.some((dayState) => dayState !== 'free')) throw conflict('DATES_UNAVAILABLE', 'Range is not free');

    item.ownerBlocks = [...item.ownerBlocks, { id: nextId('block'), from: range.from, to: range.to }].sort((a, b) =>
      a.from.localeCompare(b.from),
    );
    return item;
  },

  /** Idempotent: a block removed meanwhile (e.g. in another tab) is not an error. */
  removeOwnerBlock(itemId: string, blockId: string): Item {
    const { item } = requireOwnedItem(itemId);
    item.ownerBlocks = item.ownerBlocks.filter((block) => block.id !== blockId);
    return item;
  },
};
