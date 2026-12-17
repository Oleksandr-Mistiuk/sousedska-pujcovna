import type { AuditEntry } from './audit.ts';
import type { IsoDateTime } from './common.ts';
import type { CandidacyEntry } from './community.ts';
import type { Building } from './user.ts';

/* Screens of the global administrator: overview of buildings, audit log, code lists and account blocks. */

export interface BuildingOverview {
  building: Building;
  adminNames: string[];
  residentCount: number;
  pendingMembers: number;
  openDisputes: number;
}

export interface PlatformOverview {
  buildings: BuildingOverview[];
  verifiedResidents: number;
  activeLoans: number;
  escalatedDisputes: number;
  /** Candidacies the global administrator decides (UC15 for a building without an active administrator). */
  candidacies: CandidacyEntry[];
}

export interface AuditLogRow {
  entry: AuditEntry;
  buildingName: string | null;
  /** `null` for automatic actions of the system. */
  actorName: string | null;
}

/** Category template offered to the local administrators of all buildings. */
export interface GlobalCategory {
  id: string;
  name: string;
  recommendedMaxDeposit: number;
}

export interface GlobalCategoryInput {
  name: string;
  recommendedMaxDeposit: number;
}

export type AccountBlockKind = 'EMAIL' | 'IP_RANGE';

/** Platform-wide block of an e-mail address or an IPv4 range (CIDR); it stops new registrations. */
export interface AccountBlock {
  id: string;
  kind: AccountBlockKind;
  /** Normalised value: a lower-case e-mail or a CIDR range such as `10.0.0.0/24`. */
  value: string;
  reason: string;
  createdAt: IsoDateTime;
  createdById: string;
}

export interface AccountBlockInput {
  kind: AccountBlockKind;
  value: string;
  reason: string;
}
