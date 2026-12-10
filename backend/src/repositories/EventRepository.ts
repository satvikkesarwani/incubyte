import Database from 'better-sqlite3';
import { Event, EventSearchFilters } from '../types/models';
import { CreateEventInput, IEventRepository, UpdateEventInput } from './interfaces/IEventRepository';

/**
 * SQLite implementation of IEventRepository.
 */
export class EventRepository implements IEventRepository {
  constructor(private readonly db: Database.Database) {}

  create(_input: CreateEventInput): Event {
    throw new Error('Not implemented');
  }

  findById(_id: number): Event | null {
    throw new Error('Not implemented');
  }

  findByCode(_eventCode: string): Event | null {
    throw new Error('Not implemented');
  }

  findUpcoming(_referenceIso: string): Event[] {
    throw new Error('Not implemented');
  }

  search(_filters: EventSearchFilters): Event[] {
    throw new Error('Not implemented');
  }

  update(_id: number, _input: UpdateEventInput): Event | null {
    throw new Error('Not implemented');
  }

  delete(_id: number): boolean {
    throw new Error('Not implemented');
  }

  adjustSeats(_id: number, _delta: number): Event | null {
    throw new Error('Not implemented');
  }
}
