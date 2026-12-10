import { NextFunction, Request, Response } from 'express';

/**
 * Verifies the Bearer JWT token and attaches the decoded user payload to req.user.
 */
export function authMiddleware(_req: Request, _res: Response, next: NextFunction): void {
  next(new Error('Not implemented'));
}
