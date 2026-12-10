import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventInput,
  IEventRepository,
  UpdateEventInput,
} from '../repositories/interfaces/IEventRepository';
import { Event, EventSearchFilters } from '../types/models';

/**
 * Handles event management, upcoming listings, search, and seat additions.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  createEvent(input: CreateEventInput): Event {
    const normalizedCode = input.eventCode.trim();
    const existing = this.eventRepository.findByCode(normalizedCode);
    if (existing) {
      throw new ConflictError(`Event code '${normalizedCode}' already exists`);
    }

    return this.eventRepository.create({
      ...input,
      eventCode: normalizedCode,
    });
  }

  listUpcomingEvents(): Event[] {
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  getEventById(id: number): Event {
    const event = this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  searchEvents(filters: EventSearchFilters): Event[] {
    return this.eventRepository.search(filters);
  }

  updateEvent(id: number, input: UpdateEventInput): Event {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim();
      const duplicate = this.eventRepository.findByCode(normalizedCode);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(`Event code '${normalizedCode}' already exists`);
      }
      input = { ...input, eventCode: normalizedCode };
    }

    const updated = this.eventRepository.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  addSeats(id: number, seats: number): Event {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats to add must be a whole number of at least 1');
    }

    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updated = this.eventRepository.adjustSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }
}
