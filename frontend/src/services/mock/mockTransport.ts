import { handleMockRequest } from './mockServer.ts';

const MIN_LATENCY_MS = 120;
const MAX_LATENCY_MS = 320;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

/**
 * Simulates an HTTP round trip to the mock server.
 *
 * The handler runs immediately (the moment the "request is sent"), the response
 * arrives after a random latency, and the result is deep-copied so the UI can
 * never mutate server state – the same guarantees as a real network call.
 */
export async function mockRequest<TResponse>(handler: () => TResponse): Promise<TResponse> {
  let outcome: { ok: true; value: TResponse } | { ok: false; error: unknown };
  try {
    outcome = { ok: true, value: structuredClone(handleMockRequest(handler)) };
  } catch (error: unknown) {
    outcome = { ok: false, error };
  }

  await wait(MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS));

  if (!outcome.ok) throw outcome.error;
  return outcome.value;
}
