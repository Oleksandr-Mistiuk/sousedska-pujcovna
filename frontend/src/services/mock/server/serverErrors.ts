import type { ApiErrorCode } from '../../../types/api.ts';
import { ApiError } from '../../apiError.ts';

/* Error factories with the HTTP statuses the real API will use. */

export function notFound(): ApiError {
  return new ApiError(404, 'NOT_FOUND', 'Resource not found');
}

export function forbidden(message: string, code: ApiErrorCode = 'FORBIDDEN'): ApiError {
  return new ApiError(403, code, message);
}

export function conflict(code: ApiErrorCode, message: string): ApiError {
  return new ApiError(409, code, message);
}

export function invalidInput(message: string, code: ApiErrorCode = 'VALIDATION_FAILED'): ApiError {
  return new ApiError(422, code, message);
}
