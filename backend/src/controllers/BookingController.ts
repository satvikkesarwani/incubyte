import { NextFunction, Request, Response } from 'express';
import { BookingService } from '../services/BookingService';

/**
 * HTTP handlers for ticket booking and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      throw new Error('Not implemented');
    } catch (error) {
      next(error);
    }
  };

  myBookings = async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      throw new Error('Not implemented');
    } catch (error) {
      next(error);
    }
  };

  cancel = async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      throw new Error('Not implemented');
    } catch (error) {
      next(error);
    }
  };
}
