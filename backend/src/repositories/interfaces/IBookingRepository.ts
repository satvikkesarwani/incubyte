import { Booking } from '../../types/models';

export interface CreateBookingInput {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
}

export interface IBookingRepository {
  create(input: CreateBookingInput): Booking;
  findById(id: number): Booking | null;
  findByUserId(userId: number): Booking[];
  markCancelled(id: number): Booking | null;
}
