import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { BadRequestError, UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/BookingService';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'Tickets must be at least 1'),
});

function parseIdParam(rawId: string, label: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError(`Invalid ${label} ID`);
  }
  return id;
}

/**
 * HTTP handlers for ticket booking and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const eventId = parseIdParam(req.params.id, 'event');
      const parsed = bookTicketsSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new BadRequestError(parsed.error.issues[0]?.message ?? 'Invalid ticket count');
      }

      const booking = this.bookingService.bookTickets(
        req.user.userId,
        eventId,
        parsed.data.tickets,
      );
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  };

  myBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const bookings = this.bookingService.getUserBookings(req.user.userId);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const bookingId = parseIdParam(req.params.id, 'booking');
      const booking = this.bookingService.cancelBooking(req.user.userId, bookingId);
      res.status(200).json(booking);
    } catch (error) {
      next(error);
    }
  };
}
