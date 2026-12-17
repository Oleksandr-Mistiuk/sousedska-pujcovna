import type {
  AdminCandidacy,
  BuildingCommunity,
  CommunityRejectionInput,
  CommunityVersionInput,
  InviteCode,
  MembershipRequest,
  PendingMember,
} from '../types/community.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/*
 * Community of a building for its local administrator: verification of new neighbours (UC16),
 * the invite code, residents and candidacies for the administrator role (UC15).
 * Candidacy decisions are shared with the global administrator.
 */

/** API: GET /api/building/memberships?status=PENDING */
export function getPendingMembers(): Promise<PendingMember[]> {
  return mockRequest(() => mockServer.listMembershipRequests());
}

/** API: POST /api/building/memberships/:requestId/approve  body: { expectedVersion } – 409 STALE_VERSION. */
export function approveMembership(requestId: string, input: CommunityVersionInput): Promise<MembershipRequest> {
  return mockRequest(() => mockServer.approveMembership(requestId, input));
}

/** API: POST /api/building/memberships/:requestId/reject  body: { expectedVersion, reason } */
export function rejectMembership(requestId: string, input: CommunityRejectionInput): Promise<MembershipRequest> {
  return mockRequest(() => mockServer.rejectMembership(requestId, input));
}

/** API: GET /api/building/invite-code */
export function getInviteCode(): Promise<InviteCode> {
  return mockRequest(() => mockServer.getInviteCode());
}

/** API: POST /api/building/invite-code  body: { expectedVersion } – the old code stops working at once. */
export function regenerateInviteCode(input: CommunityVersionInput): Promise<InviteCode> {
  return mockRequest(() => mockServer.regenerateInviteCode(input));
}

/** API: GET /api/building/residents */
export function getBuildingCommunity(): Promise<BuildingCommunity> {
  return mockRequest(() => mockServer.getBuildingCommunity());
}

/** API: POST /api/building/residents/:userId/nomination – 409 CANDIDACY_PENDING / ADMIN_CAPACITY_REACHED. */
export function nominateAdmin(userId: string): Promise<AdminCandidacy> {
  return mockRequest(() => mockServer.nominateAdmin(userId));
}

/** API: POST /api/building/residents/:userId/deactivate – 409 USER_HAS_OPEN_LOANS. */
export function deactivateResident(userId: string): Promise<void> {
  return mockRequest(() => {
    mockServer.deactivateResident(userId);
  });
}

/** API: POST /api/candidacies/:candidacyId/approve  body: { expectedVersion } – local or global administrator. */
export function approveCandidacy(candidacyId: string, input: CommunityVersionInput): Promise<AdminCandidacy> {
  return mockRequest(() => mockServer.approveCandidacy(candidacyId, input));
}

/** API: POST /api/candidacies/:candidacyId/reject  body: { expectedVersion, reason } */
export function rejectCandidacy(candidacyId: string, input: CommunityRejectionInput): Promise<AdminCandidacy> {
  return mockRequest(() => mockServer.rejectCandidacy(candidacyId, input));
}
