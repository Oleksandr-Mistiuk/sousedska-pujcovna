/**
 * Life cycle of an account (UC14, UC16): registration, verification by an invite code or by the
 * local administrator, and deactivation when the resident moves out.
 */
export type UserStatus = 'NEW' | 'PENDING_APPROVAL' | 'VERIFIED_RESIDENT' | 'REJECTED' | 'DEACTIVATED';

/**
 * Permission level of an account.
 * A local administrator acts only within their own building; the global administrator has no building.
 */
export type UserRole = 'RESIDENT' | 'LOCAL_ADMIN' | 'GLOBAL_ADMIN';

export interface Building {
  id: string;
  name: string;
  street: string;
  streetNumber: string;
  /** Czech "číslo popisné" shown on the red plate. */
  registryNumber: string;
  district: string;
}

export interface User {
  id: string;
  fullName: string;
  /** Private contact of the account; shown only to the user and to administrators of their building. */
  email: string;
  /** Empty until a new neighbour picks their flat during registration. */
  flatNumber: string;
  /** `null` for the global administrator and for a newcomer who has not registered yet. */
  buildingId: string | null;
  status: UserStatus;
  role: UserRole;
  /** Average rating 1–5, `null` when the user has not been rated yet. */
  rating: number | null;
  /** Number of published reviews the rating is the average of. */
  reviewCount: number;
  completedLoans: number;
  /** Share of loans returned on time, 0–100. */
  onTimeReturnRate: number | null;
}

/** Public subset of a user shown to other residents. */
export type UserSummary = Pick<
  User,
  'id' | 'fullName' | 'flatNumber' | 'rating' | 'reviewCount' | 'completedLoans' | 'onTimeReturnRate'
>;

/** What a demo account is meant to demonstrate in the user switcher. */
export type DemoPersona = 'NEW_NEIGHBOUR' | 'BORROWER' | 'OWNER' | 'LOCAL_ADMIN' | 'GLOBAL_ADMIN';

export interface DemoUser {
  id: string;
  fullName: string;
  flatNumber: string;
  status: UserStatus;
  persona: DemoPersona;
}
