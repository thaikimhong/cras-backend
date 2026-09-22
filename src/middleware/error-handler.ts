import { NextFunction, Request, Response } from 'express';
import { failure } from '../utils/api-response';
import { HttpError } from '../utils/errors';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json(failure(err.message));
    return;
  }

  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json(failure('Unexpected server error'));
}
