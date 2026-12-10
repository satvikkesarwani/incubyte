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

  createEvent(_input: CreateEventInput): Event {
    throw new Error('Not implemented');
  }

  listUpcomingEvents(): Event[] {
    throw new Error('Not implemented');
  }

  searchEvents(_filters: EventSearchFilters): Event[] {
    throw new Error('Not implemented');
  }

  updateEvent(_id: number, _input: UpdateEventInput): Event {
    throw new Error('Not implemented');
  }

  deleteEvent(_id: number): void {
    throw new Error('Not implemented');
  }

  addSeats(_id: number, _seats: number): Event {
    throw new Error('Not implemented');
  }
}
