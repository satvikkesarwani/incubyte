import { NextFunction, Request, Response } from 'express';

/**
 * Restricts route access to authenticated users with the 'admin' role.
 */
export function adminMiddleware(_req: Request, _res: Response, next: NextFunction): void {
  next(new Error('Not implemented'));
}
