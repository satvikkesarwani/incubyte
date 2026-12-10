import { IBookingRepository } from '../repositories/interfaces/IBookingRepository';
import { IEventRepository } from '../repositories/interfaces/IEventRepository';
import { Booking } from '../types/models';

/**
 * Handles ticket booking business rules, seat deduction, and booking cancellations.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository,
  ) {}

  bookTickets(_userId: number, _eventId: number, _tickets: number): Booking {
    throw new Error('Not implemented');
  }

  getUserBookings(_userId: number): Booking[] {
    throw new Error('Not implemented');
  }

  cancelBooking(_userId: number, _bookingId: number): Booking {
    throw new Error('Not implemented');
  }
}
