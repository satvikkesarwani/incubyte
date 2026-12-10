import { BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';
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

  bookTickets(userId: number, eventId: number, tickets: number): Booking {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Ticket count must be a whole number of at least 1');
    }

    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new BadRequestError('Cannot book tickets for a past event');
    }

    if (tickets > event.seatsAvailable) {
      throw new BadRequestError(
        `Requested ${tickets} tickets, but only ${event.seatsAvailable} seats available`,
      );
    }

    const updatedEvent = this.eventRepository.adjustSeats(eventId, -tickets);
    if (!updatedEvent) {
      throw new BadRequestError('Insufficient seats available');
    }

    const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
    return this.bookingRepository.create({
      userId,
      eventId,
      tickets,
      totalPrice,
    });
  }

  getUserBookings(userId: number): Booking[] {
    return this.bookingRepository.findByUserId(userId);
  }

  cancelBooking(userId: number, bookingId: number): Booking {
    const booking = this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestError('Booking is already cancelled');
    }

    const event = this.eventRepository.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    const cancelled = this.bookingRepository.markCancelled(bookingId);
    if (!cancelled) {
      throw new BadRequestError('Booking could not be cancelled');
    }

    this.eventRepository.adjustSeats(booking.eventId, booking.tickets);
    return cancelled;
  }
}
