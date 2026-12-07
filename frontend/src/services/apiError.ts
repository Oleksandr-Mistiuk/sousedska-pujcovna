import type { ApiErrorCode } from '../types/api.ts';

/** Error returned by the backend API, carrying a machine-readable code. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
