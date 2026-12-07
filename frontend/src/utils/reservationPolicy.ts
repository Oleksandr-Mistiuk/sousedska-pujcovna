/**
 * Reservation rules shared by the UI and the (mock) server.
 * The server is the authority: the client always counts down to the `expiresAt` it receives.
 */

/** How long a temporary reservation lock (TTL lock) holds the selected dates. */
export const LOCK_TTL_MINUTES = 15;

export const LOCK_TTL_MS = LOCK_TTL_MINUTES * 60 * 1000;
