import { Request, Response } from 'express';
import { failure } from '../utils/api-response';

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json(failure(`Route not found: ${req.method} ${req.originalUrl}`));
}
