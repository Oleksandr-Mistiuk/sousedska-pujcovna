import type { NavigationCounts } from '../types/navigation.ts';
import type { Building, DemoUser, User } from '../types/user.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/*
 * Session and demo authentication.
 * Until real authentication exists, the demo user switcher signs in as one of the seeded accounts.
 */

export interface Session {
  user: User;
  /** `null` for the global administrator and for a newcomer without a building. */
  building: Building | null;
}

/** API: GET /api/session */
export function getSession(): Promise<Session> {
  return mockRequest(() => ({ user: mockServer.getCurrentUser(), building: mockServer.getBuilding() }));
}

/** API: GET /api/demo/users */
export function listDemoUsers(): Promise<DemoUser[]> {
  return mockRequest(() => mockServer.listDemoUsers());
}

/** API: DELETE /api/session, then POST /api/session */
export async function switchDemoUser(userId: string): Promise<Session> {
  await mockRequest(() => {
    mockServer.signOut();
  });
  await mockRequest(() => mockServer.signIn(userId));
  return getSession();
}

/** Demo only – restores the seed data of the mock server. */
export function resetDemoData(): Promise<void> {
  return mockRequest(() => {
    mockServer.resetDemoData();
  });
}

/** API: GET /api/me/navigation-counts */
export function getNavigationCounts(): Promise<NavigationCounts> {
  return mockRequest(() => mockServer.getNavigationCounts());
}
