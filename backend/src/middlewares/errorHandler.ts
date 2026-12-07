import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ErrorResponse } from '../types/api.js';
import { HttpError } from '../utils/httpError.js';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, 'Not found'));
};

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const statusCode = err instanceof HttpError ? err.statusCode : 500;
  const message = err instanceof HttpError ? err.message : 'Internal server error';

  if (statusCode === 500) {
    console.error(err);
  }

  const body: ErrorResponse = { error: { message } };
  res.status(statusCode).json(body);
};
