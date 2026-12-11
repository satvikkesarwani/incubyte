import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../src/errors/AppError';
import {
  CreateBookingInput,
  IBookingRepository,
} from '../../src/repositories/interfaces/IBookingRepository';
import {
  CreateEventInput,
  IEventRepository,
  UpdateEventInput,
} from '../../src/repositories/interfaces/IEventRepository';
import { BookingService } from '../../src/services/BookingService';
import { Booking, Event, EventSearchFilters } from '../../src/types/models';

function createMockRepos() {
  const events: Event[] = [];
  const bookings: Booking[] = [];
  let nextEventId = 1;
  let nextBookingId = 1;

  const eventRepo: IEventRepository = {
    create: vi.fn((input: CreateEventInput): Event => {
      const now = new Date().toISOString();
      const event: Event = { id: nextEventId++, ...input, createdAt: now, updatedAt: now };
      events.push(event);
      return event;
    }),
    findById: vi.fn((id: number): Event | null => events.find((e) => e.id === id) ?? null),
    findByCode: vi.fn((code: string): Event | null => events.find((e) => e.eventCode === code) ?? null),
    findUpcoming: vi.fn((ref: string): Event[] => events.filter((e) => e.dateTime >= ref)),
    search: vi.fn((_f: EventSearchFilters): Event[] => events),
    update: vi.fn((_id: number, _i: UpdateEventInput): Event | null => null),
    delete: vi.fn((_id: number): boolean => false),
    adjustSeats: vi.fn((id: number, delta: number): Event | null => {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1 || events[idx].seatsAvailable + delta < 0) return null;
      events[idx] = { ...events[idx], seatsAvailable: events[idx].seatsAvailable + delta };
      return events[idx];
    }),
  };

  const bookingRepo: IBookingRepository = {
    create: vi.fn((input: CreateBookingInput): Booking => {
      const booking: Booking = {
        id: nextBookingId++,
        ...input,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
      };
      bookings.push(booking);
      return booking;
    }),
    findById: vi.fn((id: number): Booking | null => bookings.find((b) => b.id === id) ?? null),
    findByUserId: vi.fn((userId: number): Booking[] => bookings.filter((b) => b.userId === userId)),
    markCancelled: vi.fn((id: number): Booking | null => {
      const idx = bookings.findIndex((b) => b.id === id);
      if (idx === -1) return null;
      bookings[idx] = { ...bookings[idx], status: 'cancelled' };
      return bookings[idx];
    }),
  };

  return { eventRepo, bookingRepo };
}

describe('BookingService', () => {
  let eventRepo: IEventRepository;
  let bookingRepo: IBookingRepository;
  let bookingService: BookingService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    const mocks = createMockRepos();
    eventRepo = mocks.eventRepo;
    bookingRepo = mocks.bookingRepo;
    bookingService = new BookingService(bookingRepo, eventRepo);
  });

  it('books tickets, calculates totalPrice, and decreases seatsAvailable', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-1',
      name: 'Rock Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 75,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(101, event.id, 3);
    expect(booking.userId).toBe(101);
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(225);
    expect(booking.status).toBe('confirmed');
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(7);
  });

  it('rejects non-integer or < 1 ticket counts without changing seatsAvailable', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-2',
      name: 'Rock Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 50,
      seatsAvailable: 10,
    });

    expect(() => bookingService.bookTickets(101, event.id, 0)).toThrow(BadRequestError);
    expect(() => bookingService.bookTickets(101, event.id, -2)).toThrow(BadRequestError);
    expect(() => bookingService.bookTickets(101, event.id, 1.5)).toThrow(BadRequestError);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(10);
  });

  it('rejects booking more tickets than seatsAvailable without changing seatsAvailable', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-3',
      name: 'Rock Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 50,
      seatsAvailable: 4,
    });

    expect(() => bookingService.bookTickets(101, event.id, 5)).toThrow(BadRequestError);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(4);
  });

  it('rejects booking an event whose dateTime has already passed', () => {
    const event = eventRepo.create({
      eventCode: 'PAST-1',
      name: 'Old Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: pastDate,
      ticketPrice: 50,
      seatsAvailable: 10,
    });

    expect(() => bookingService.bookTickets(101, event.id, 1)).toThrow(BadRequestError);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(10);
  });

  it('lists only the logged-in user bookings', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-4',
      name: 'Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 20,
    });

    bookingService.bookTickets(101, event.id, 2);
    bookingService.bookTickets(202, event.id, 1);

    const userBookings = bookingService.getUserBookings(101);
    expect(userBookings).toHaveLength(1);
    expect(userBookings[0].userId).toBe(101);
  });

  it('cancels a booking before event start and returns seatsAvailable', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-5',
      name: 'Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(101, event.id, 4);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(6);

    const cancelled = bookingService.cancelBooking(101, booking.id);
    expect(cancelled.status).toBe('cancelled');
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(10);
  });

  it('rejects cancelling another user booking', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-6',
      name: 'Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(101, event.id, 2);
    expect(() => bookingService.cancelBooking(999, booking.id)).toThrow(ForbiddenError);
  });

  it('rejects cancelling a booking after the event has started', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-7',
      name: 'Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(101, event.id, 2);
    // Simulate event having started
    vi.mocked(eventRepo.findById).mockReturnValueOnce({ ...event, dateTime: pastDate });

    expect(() => bookingService.cancelBooking(101, booking.id)).toThrow(BadRequestError);
  });

  it('rejects cancelling an already cancelled booking', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-8',
      name: 'Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(101, event.id, 2);
    bookingService.cancelBooking(101, booking.id);

    expect(() => bookingService.cancelBooking(101, booking.id)).toThrow(BadRequestError);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(10);
  });

  it('throws NotFoundError when booking or cancelling non-existent resources', () => {
    expect(() => bookingService.bookTickets(101, 999, 1)).toThrow(NotFoundError);
    expect(() => bookingService.cancelBooking(101, 999)).toThrow(NotFoundError);
  });

  it('handles repository edge failures during book and cancel', () => {
    const event = eventRepo.create({
      eventCode: 'CONC-EDGE',
      name: 'Edge Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    vi.mocked(eventRepo.adjustSeats).mockReturnValueOnce(null);
    expect(() => bookingService.bookTickets(101, event.id, 2)).toThrow(BadRequestError);

    const booking = bookingService.bookTickets(101, event.id, 2);

    vi.mocked(eventRepo.findById).mockReturnValueOnce(null);
    expect(() => bookingService.cancelBooking(101, booking.id)).toThrow(NotFoundError);

    vi.mocked(bookingRepo.markCancelled).mockReturnValueOnce(null);
    expect(() => bookingService.cancelBooking(101, booking.id)).toThrow(BadRequestError);
  });
});
