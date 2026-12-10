import { Event, EventSearchFilters } from '../../types/models';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface IEventRepository {
  create(input: CreateEventInput): Event;
  findById(id: number): Event | null;
  findByCode(eventCode: string): Event | null;
  findUpcoming(referenceIso: string): Event[];
  search(filters: EventSearchFilters): Event[];
  update(id: number, input: UpdateEventInput): Event | null;
  delete(id: number): boolean;
  adjustSeats(id: number, delta: number): Event | null;
}
