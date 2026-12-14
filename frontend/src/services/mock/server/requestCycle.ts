import { applyScheduledTransitions } from './scheduledTransitions.ts';
import { loadState, saveState } from './serverState.ts';

/**
 * Runs one request against the latest persisted state and stores the result.
 * Requests run one at a time, so each handler behaves like a serialisable DB transaction:
 * its checks and writes cannot interleave with another request.
 * Time-driven changes (overdue loans, expired rating windows, inactive arbiters) are applied
 * first, so every request sees the state as of now – like a scheduler that never lags.
 */
export function handleMockRequest<TResponse>(handler: () => TResponse): TResponse {
  loadState();
  try {
    applyScheduledTransitions();
    return handler();
  } finally {
    saveState();
  }
}
