import Database from 'better-sqlite3';
import { Booking } from '../types/models';
import { CreateBookingInput, IBookingRepository } from './interfaces/IBookingRepository';

/**
 * SQLite implementation of IBookingRepository.
 */
export class BookingRepository implements IBookingRepository {
  constructor(private readonly db: Database.Database) {}

  create(_input: CreateBookingInput): Booking {
    throw new Error('Not implemented');
  }

  findById(_id: number): Booking | null {
    throw new Error('Not implemented');
  }

  findByUserId(_userId: number): Booking[] {
    throw new Error('Not implemented');
  }

  markCancelled(_id: number): Booking | null {
    throw new Error('Not implemented');
  }
}
