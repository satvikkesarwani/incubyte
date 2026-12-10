import { NextFunction, Request, Response } from 'express';
import { AuthService } from '../services/AuthService';

/**
 * HTTP handlers for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      throw new Error('Not implemented');
    } catch (error) {
      next(error);
    }
  };

  login = async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      throw new Error('Not implemented');
    } catch (error) {
      next(error);
    }
  };
}
