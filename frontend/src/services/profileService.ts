import type { AdminCandidacy, MyProfile, NominationResponseInput } from '../types/community.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/* "Můj profil" and the way of a resident to the role of a local administrator (UC15). */

/** API: GET /api/me/profile */
export function getMyProfile(): Promise<MyProfile> {
  return mockRequest(() => mockServer.getMyProfile());
}

/** API: POST /api/me/candidacy – 409 CANDIDACY_CRITERIA_NOT_MET / CANDIDACY_PENDING / ADMIN_CAPACITY_REACHED. */
export function submitCandidacy(): Promise<AdminCandidacy> {
  return mockRequest(() => mockServer.submitCandidacy());
}

/** API: POST /api/me/nominations/:candidacyId  body: { expectedVersion, accept } – 409 ADMIN_CAPACITY_REACHED. */
export function respondToNomination(candidacyId: string, input: NominationResponseInput): Promise<AdminCandidacy> {
  return mockRequest(() => mockServer.respondToNomination(candidacyId, input));
}
