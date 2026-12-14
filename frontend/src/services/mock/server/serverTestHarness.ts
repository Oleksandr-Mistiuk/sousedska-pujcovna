import { vi } from 'vitest';
import type { ApiErrorCode } from '../../../types/api.ts';
import type { IsoDate } from '../../../types/common.ts';
import { addDays, todayIso } from '../../../utils/date.ts';
import { ApiError } from '../../apiError.ts';
import { handleMockRequest, mockServer } from '../mockServer.ts';
import { state } from './serverState.ts';

/*
 * Test harness of the mock server (used by *.test.ts only).
 * Time is frozen with fake timers, so TTL expiry and dates are deterministic,
 * and every call goes through `handleMockRequest` exactly like a request from a browser tab.
 */

export const TODAY: IsoDate = '2026-12-14';

/** Date relative to the frozen "today" – the seed data uses the same offsets. */
export function day(offset: number): IsoDate {
  return addDays(TODAY, offset);
}

/** Freezes the clock at 10:00 today and restores the seed data. */
export function startServer(): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T10:00:00`));
  handleMockRequest(() => {
    mockServer.resetDemoData();
  });
}

export function stopServer(): void {
  vi.useRealTimers();
}

export function advanceMinutes(minutes: number): void {
  vi.setSystemTime(new Date(Date.now() + minutes * 60_000));
}

/**
 * Moves the clock to another day while the server keeps its data. (Without this, the demo
 * server would replace the seed data on a new day, as it does in the browser.)
 */
export function advanceDays(days: number): void {
  vi.setSystemTime(new Date(Date.now() + days * 86_400_000));
  state.seededOn = todayIso();
}

/**
 * Sends one request as the given user. The response is deep-copied like a real network
 * response, so a test can never read server state that changed after the call.
 */
export function asUser<TResponse>(userId: string, request: (server: typeof mockServer) => TResponse): TResponse {
  return structuredClone(
    handleMockRequest(() => {
      mockServer.signIn(userId);
      return request(mockServer);
    }),
  );
}

/** Error code of a failed request, or `null` when the request succeeded. */
export function errorCodeOf(request: () => unknown): ApiErrorCode | null {
  try {
    request();
    return null;
  } catch (error: unknown) {
    if (error instanceof ApiError) return error.code;
    throw error;
  }
}
