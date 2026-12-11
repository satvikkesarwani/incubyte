import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError, NotFoundError } from '../../src/errors/AppError';
import {
  CreateEventInput,
  IEventRepository,
  UpdateEventInput,
} from '../../src/repositories/interfaces/IEventRepository';
import { EventService } from '../../src/services/EventService';
import { Event, EventSearchFilters } from '../../src/types/models';

function createMockEventRepo(): IEventRepository {
  const events: Event[] = [];
  let nextId = 1;

  return {
    create: vi.fn((input: CreateEventInput): Event => {
      const now = new Date().toISOString();
      const event: Event = {
        id: nextId++,
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      events.push(event);
      return event;
    }),
    findById: vi.fn((id: number): Event | null => {
      return events.find((e) => e.id === id) ?? null;
    }),
    findByCode: vi.fn((eventCode: string): Event | null => {
      return events.find((e) => e.eventCode === eventCode) ?? null;
    }),
    findUpcoming: vi.fn((referenceIso: string): Event[] => {
      return events.filter((e) => e.dateTime >= referenceIso);
    }),
    search: vi.fn((filters: EventSearchFilters): Event[] => {
      return events.filter((e) => {
        if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
        if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) return false;
        if (filters.category && e.category.toLowerCase() !== filters.category.toLowerCase()) return false;
        if (filters.startDate && e.dateTime < filters.startDate) return false;
        if (filters.endDate && e.dateTime > filters.endDate) return false;
        if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) return false;
        if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) return false;
        return true;
      });
    }),
    update: vi.fn((id: number, input: UpdateEventInput): Event | null => {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      events[idx] = { ...events[idx], ...input, updatedAt: new Date().toISOString() };
      return events[idx];
    }),
    delete: vi.fn((id: number): boolean => {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return false;
      events.splice(idx, 1);
      return true;
    }),
    adjustSeats: vi.fn((id: number, delta: number): Event | null => {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      events[idx] = {
        ...events[idx],
        seatsAvailable: events[idx].seatsAvailable + delta,
        updatedAt: new Date().toISOString(),
      };
      return events[idx];
    }),
  };
}

describe('EventService', () => {
  let eventRepo: IEventRepository;
  let eventService: EventService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    eventRepo = createMockEventRepo();
    eventService = new EventService(eventRepo);
  });

  it('creates an event with a unique event code', () => {
    const event = eventService.createEvent({
      eventCode: 'EVT-001',
      name: 'Rock Concert',
      venue: 'Madison Square Garden',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 99.5,
      seatsAvailable: 200,
    });

    expect(event.id).toBe(1);
    expect(event.eventCode).toBe('EVT-001');
  });

  it('rejects creating an event with a duplicate event code', () => {
    eventService.createEvent({
      eventCode: 'EVT-001',
      name: 'Rock Concert',
      venue: 'MSG',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 99.5,
      seatsAvailable: 200,
    });

    expect(() =>
      eventService.createEvent({
        eventCode: 'EVT-001',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 100,
      }),
    ).toThrow(ConflictError);
  });

  it('rejects updating an event to an already existing event code', () => {
    const e1 = eventService.createEvent({
      eventCode: 'EVT-001',
      name: 'Event 1',
      venue: 'Venue 1',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    const e2 = eventService.createEvent({
      eventCode: 'EVT-002',
      name: 'Event 2',
      venue: 'Venue 2',
      category: 'sports',
      dateTime: futureDate,
      ticketPrice: 75,
      seatsAvailable: 150,
    });

    expect(() =>
      eventService.updateEvent(e2.id, { eventCode: e1.eventCode }),
    ).toThrow(ConflictError);
  });

  it('lists only upcoming events', () => {
    eventService.createEvent({
      eventCode: 'EVT-PAST',
      name: 'Past Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: pastDate,
      ticketPrice: 30,
      seatsAvailable: 50,
    });
    eventService.createEvent({
      eventCode: 'EVT-FUTURE',
      name: 'Future Show',
      venue: 'New Hall',
      category: 'theatre',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 50,
    });

    const upcoming = eventService.listUpcomingEvents();
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].eventCode).toBe('EVT-FUTURE');
  });

  it('searches events by filters', () => {
    eventService.createEvent({
      eventCode: 'EVT-1',
      name: 'Tech Conf',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 120,
      seatsAvailable: 500,
    });
    eventService.createEvent({
      eventCode: 'EVT-2',
      name: 'Indie Concert',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 45,
      seatsAvailable: 100,
    });

    const results = eventService.searchEvents({ category: 'conference', minPrice: 100 });
    expect(results).toHaveLength(1);
    expect(results[0].eventCode).toBe('EVT-1');
  });

  it('adds seats to an existing event and rejects invalid seat counts', () => {
    const event = eventService.createEvent({
      eventCode: 'EVT-1',
      name: 'Tech Conf',
      venue: 'Center',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 120,
      seatsAvailable: 10,
    });

    const updated = eventService.addSeats(event.id, 50);
    expect(updated.seatsAvailable).toBe(60);

    expect(() => eventService.addSeats(event.id, 0)).toThrow(BadRequestError);
    expect(() => eventService.addSeats(event.id, -5)).toThrow(BadRequestError);
    expect(() => eventService.addSeats(event.id, 2.5)).toThrow(BadRequestError);
    expect(() => eventService.addSeats(999, 10)).toThrow(NotFoundError);
  });

  it('deletes an event and throws NotFoundError if missing', () => {
    const event = eventService.createEvent({
      eventCode: 'EVT-DEL',
      name: 'Temp Event',
      venue: 'Hall',
      category: 'sports',
      dateTime: futureDate,
      ticketPrice: 20,
      seatsAvailable: 30,
    });

    eventService.deleteEvent(event.id);
    expect(() => eventService.deleteEvent(event.id)).toThrow(NotFoundError);
  });

  it('throws NotFoundError for missing events on get, update, and repository null responses', () => {
    expect(() => eventService.getEventById(999)).toThrow(NotFoundError);
    expect(() => eventService.updateEvent(999, { name: 'Nope' })).toThrow(NotFoundError);

    const created = eventService.createEvent({
      eventCode: 'EVT-NULL',
      name: 'Null Test',
      venue: 'Hall',
      category: 'theatre',
      dateTime: futureDate,
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    vi.mocked(eventRepo.update).mockReturnValueOnce(null);
    expect(() => eventService.updateEvent(created.id, { name: 'X' })).toThrow(NotFoundError);

    vi.mocked(eventRepo.adjustSeats).mockReturnValueOnce(null);
    expect(() => eventService.addSeats(created.id, 5)).toThrow(NotFoundError);
  });
});
