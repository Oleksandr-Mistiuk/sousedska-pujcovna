export type UserStatus = 'NEW' | 'PENDING_APPROVAL' | 'VERIFIED_RESIDENT' | 'REJECTED';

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
  flatNumber: string;
  buildingId: string;
  status: UserStatus;
  /** Average rating 1–5, `null` when the user has not been rated yet. */
  rating: number | null;
  completedLoans: number;
  /** Share of loans returned on time, 0–100. */
  onTimeReturnRate: number | null;
}

/** Public subset of a user shown to other residents. */
export type UserSummary = Pick<User, 'id' | 'fullName' | 'flatNumber' | 'rating' | 'completedLoans' | 'onTimeReturnRate'>;
