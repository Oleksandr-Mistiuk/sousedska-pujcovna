import type { MyRegistration, RegistrationBuilding, RegistrationInput } from '../types/community.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/* UC14 – registration of a new neighbour and verification of their address. */

/** API: GET /api/registration/buildings – public list for the registration form. */
export function getRegistrationBuildings(): Promise<RegistrationBuilding[]> {
  return mockRequest(() => mockServer.listRegistrationBuildings());
}

/** API: GET /api/registration */
export function getMyRegistration(): Promise<MyRegistration> {
  return mockRequest(() => mockServer.getMyRegistration());
}

/**
 * API: POST /api/registration  body: RegistrationInput
 * 409 EMAIL_TAKEN, 403 ACCOUNT_BLOCKED, 422 INVALID_INVITE_CODE / VALIDATION_FAILED.
 * With a valid invite code the account is verified at once, otherwise it waits for the local administrator.
 */
export function register(input: RegistrationInput): Promise<MyRegistration> {
  return mockRequest(() => mockServer.register(input));
}
