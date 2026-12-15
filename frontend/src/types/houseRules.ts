import type { IsoDateTime } from './common.ts';

/** Rules of the building's community, published by its local administrator (UC13). */
export interface HouseRules {
  id: string;
  buildingId: string;
  text: string;
  /** Upper limit for the loan length of every offer in the building. */
  maxLoanDays: number;
  /** Upper limit for the deposit of every offer in the building. */
  maxDeposit: number;
  publishedAt: IsoDateTime;
  publishedById: string;
  /** Optimistic versioning – two administrators cannot overwrite each other's rules. */
  version: number;
}

export interface HouseRulesInput {
  text: string;
  maxLoanDays: number;
  maxDeposit: number;
  expectedVersion: number;
}

export interface HouseRulesPublication {
  rules: HouseRules;
  /** Offers whose loan length or deposit were lowered to the new limits. */
  adjustedOffers: number;
}
