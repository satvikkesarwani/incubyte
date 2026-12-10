import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

/**
 * Global Express error-handling middleware returning structured JSON errors.
 */
export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: err.message || 'Internal server error' });
}
