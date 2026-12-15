import type { RegistrationInput } from '../types/community.ts';
import { normalizeForComparison } from './format.ts';

/* Registration of a new neighbour (UC14); shared by the form and the server. */

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 40;
export const MAX_EMAIL_LENGTH = 120;
export const MAX_REJECTION_REASON_LENGTH = 300;

/** Pragmatic check of the shape only; the real backend confirms the address by an e-mail. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(normalized);
}

/** Invite codes are compared without case, spaces and diacritics, as people type them from a notice board. */
export function normalizeInviteCode(code: string): string {
  return normalizeForComparison(code).replace(/\s/g, '').toUpperCase();
}

/** Flats of a building: floor and number, e.g. "3.12". */
export function flatNumbersOf(floorCount: number, flatsPerFloor: number): string[] {
  return Array.from({ length: floorCount }, (_, floor) =>
    Array.from({ length: flatsPerFloor }, (_, flat) => `${String(floor + 1)}.${String(flat + 1).padStart(2, '0')}`),
  ).flat();
}

export type RegistrationField = 'firstName' | 'lastName' | 'email' | 'password' | 'hasConsented' | 'buildingId' | 'flatNumber';

export type RegistrationStep = 'PERSONAL' | 'HOME';

/** Which step of the two-step form a field belongs to. */
export const REGISTRATION_FIELD_STEPS: Record<RegistrationField, RegistrationStep> = {
  firstName: 'PERSONAL',
  lastName: 'PERSONAL',
  email: 'PERSONAL',
  password: 'PERSONAL',
  hasConsented: 'PERSONAL',
  buildingId: 'HOME',
  flatNumber: 'HOME',
};

function isName(value: string): boolean {
  const trimmed = value.trim();
  return trimmed !== '' && trimmed.length <= MAX_NAME_LENGTH;
}

/**
 * Fields of the registration that are missing or invalid. The flat must exist in the chosen
 * building; the invite code is checked by the server only (the form never knows it).
 */
export function findRegistrationIssues(input: RegistrationInput, flatNumbers: readonly string[]): RegistrationField[] {
  const issues: RegistrationField[] = [];
  if (!isName(input.firstName)) issues.push('firstName');
  if (!isName(input.lastName)) issues.push('lastName');
  if (!isValidEmail(input.email)) issues.push('email');
  if (input.password.length < MIN_PASSWORD_LENGTH) issues.push('password');
  if (!input.hasConsented) issues.push('hasConsented');
  if (input.buildingId === '') issues.push('buildingId');
  if (!flatNumbers.includes(input.flatNumber)) issues.push('flatNumber');
  return issues;
}

export function fullNameOf(input: Pick<RegistrationInput, 'firstName' | 'lastName'>): string {
  return `${input.firstName.trim()} ${input.lastName.trim()}`;
}
