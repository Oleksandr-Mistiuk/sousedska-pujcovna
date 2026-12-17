import { arbitrationApi } from './server/arbitrationApi.ts';
import { buildingApi } from './server/buildingApi.ts';
import { catalogApi } from './server/catalogApi.ts';
import { communityApi } from './server/communityApi.ts';
import { disputeApi } from './server/disputeApi.ts';
import { extensionApi } from './server/extensionApi.ts';
import { loanApi } from './server/loanApi.ts';
import { loanRequestApi } from './server/loanRequestApi.ts';
import { messageApi } from './server/messageApi.ts';
import { offerApi } from './server/offerApi.ts';
import { platformApi } from './server/platformApi.ts';
import { profileApi } from './server/profileApi.ts';
import { registrationApi } from './server/registrationApi.ts';
import { reservationApi } from './server/reservationApi.ts';
import { reviewApi } from './server/reviewApi.ts';
import { sessionApi } from './server/sessionApi.ts';

/**
 * Browser-side simulation of the future backend, composed of one module per API area
 * (see `server/`). It enforces the same rules and error codes as the real API will
 * (TTL locks, conflict detection, optimistic versioning, state transitions, scheduled
 * transitions such as overdue loans, house rules, membership and administrators of a building), so the UI
 * is built against realistic behaviour. Only the service modules may import it.
 */
export const mockServer = {
  ...sessionApi,
  ...catalogApi,
  ...reservationApi,
  ...loanRequestApi,
  ...loanApi,
  ...messageApi,
  ...extensionApi,
  ...reviewApi,
  ...disputeApi,
  ...arbitrationApi,
  ...offerApi,
  ...buildingApi,
  ...registrationApi,
  ...profileApi,
  ...communityApi,
  ...platformApi,
};

export { handleMockRequest } from './server/requestCycle.ts';
