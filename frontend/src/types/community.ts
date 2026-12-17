import type { IsoDateTime } from './common.ts';
import type { HouseRules } from './houseRules.ts';
import type { Review } from './review.ts';
import type { User, UserSummary } from './user.ts';

/* Membership in a building (UC14, UC16) and the local administrators of a building (UC15). */

export type MembershipStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** How the neighbour proved they live in the building. */
export type VerificationMethod = 'INVITE_CODE' | 'ADMIN_APPROVAL';

/** Request of a new neighbour to join a building, decided by its local administrator. */
export interface MembershipRequest {
  id: string;
  userId: string;
  buildingId: string;
  flatNumber: string;
  method: VerificationMethod;
  status: MembershipStatus;
  createdAt: IsoDateTime;
  decidedAt: IsoDateTime | null;
  /** `null` while pending and for an automatic verification by the invite code. */
  decidedById: string | null;
  /** Shown to the neighbour after a rejection. */
  rejectionReason: string;
  version: number;
}

/** A building offered in the registration form with its flats. */
export interface RegistrationBuilding {
  id: string;
  name: string;
  flatNumbers: string[];
}

export interface RegistrationInput {
  firstName: string;
  lastName: string;
  email: string;
  /** Checked for its strength only; the real backend stores a hash, the demo none. */
  password: string;
  hasConsented: boolean;
  buildingId: string;
  flatNumber: string;
  /** Empty when the neighbour asks the local administrator instead. */
  inviteCode: string;
}

/** The current state of the signed-in newcomer's registration. */
export interface MyRegistration {
  /** The latest request; `null` before the first registration. */
  request: MembershipRequest | null;
  buildingName: string | null;
  email: string;
}

/** A neighbour waiting in the local administrator's queue (UC16). */
export interface PendingMember {
  request: MembershipRequest;
  fullName: string;
  email: string;
  /** Another verified resident already lives in the flat – worth checking, not a reason to refuse. */
  isFlatOccupied: boolean;
}

/** Changes of a versioned record of the community carry the version the client saw. */
export interface CommunityVersionInput {
  expectedVersion: number;
}

export interface CommunityRejectionInput extends CommunityVersionInput {
  reason: string;
}

/** The nominated resident's answer (UC15). */
export interface NominationResponseInput extends CommunityVersionInput {
  accept: boolean;
}

/** Invite code from the building's notice board; a verified neighbour skips the queue. */
export interface InviteCode {
  code: string;
  version: number;
}

/** A resident applies, or a local administrator nominates a resident as their deputy. */
export type CandidacyOrigin = 'APPLICATION' | 'NOMINATION';

export type CandidacyStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

/** The way to the role of a local administrator (UC15). */
export interface AdminCandidacy {
  id: string;
  userId: string;
  buildingId: string;
  origin: CandidacyOrigin;
  /** The administrator who nominated the resident; `null` for an application. */
  nominatedById: string | null;
  status: CandidacyStatus;
  createdAt: IsoDateTime;
  decidedAt: IsoDateTime | null;
  decidedById: string | null;
  rejectionReason: string;
  version: number;
}

export type CandidacyCriterionKind = 'VERIFIED' | 'COMPLETED_LOANS' | 'RATING' | 'NO_LOST_DISPUTES' | 'ADMIN_CAPACITY';

/** One condition of a candidacy with the resident's current value. */
export interface CandidacyCriterion {
  kind: CandidacyCriterionKind;
  isMet: boolean;
  /** The resident's value (loans, rating, lost disputes, administrators); `null` when unknown. */
  actual: number | null;
}

export interface ReceivedReview {
  review: Review;
  authorName: string;
}

/** "Můj profil" – the public part of the account and the way to the administrator role. */
export interface MyProfile {
  user: User;
  buildingName: string;
  /** Published reviews only (UC8 keeps the others blind). */
  reviews: ReceivedReview[];
  rules: HouseRules;
  adminCount: number;
  criteria: CandidacyCriterion[];
  /** Pending candidacy or nomination, otherwise the latest decided one. */
  candidacy: AdminCandidacy | null;
  nominatedByName: string | null;
}

/** A candidacy with the facts the deciding administrator needs. */
export interface CandidacyEntry {
  candidacy: AdminCandidacy;
  candidate: UserSummary;
  buildingName: string;
  /** Why the global administrator decides it; `null` when the local administrator does. */
  globalReason: GlobalReviewReason | null;
}

/** The global administrator decides when nobody in the building can, or nobody did in time. */
export type GlobalReviewReason = 'NO_LOCAL_ADMIN' | 'LOCAL_ADMIN_INACTIVE';

export interface ResidentEntry {
  resident: UserSummary;
  isAdmin: boolean;
  /** A running loan or request blocks the deactivation. */
  hasOpenLoans: boolean;
  /** Pending candidacy or nomination of the resident. */
  pendingCandidacy: AdminCandidacy | null;
}

/** "Obyvatelé a správci" of the local administrator. */
export interface BuildingCommunity {
  residents: ResidentEntry[];
  candidacies: CandidacyEntry[];
  adminCount: number;
}
