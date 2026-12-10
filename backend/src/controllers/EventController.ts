import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { BadRequestError } from '../errors/AppError';
import { EventService } from '../services/EventService';
import { parseIdParam } from '../utils/parseId';

const createEventSchema = z.object({
  eventCode: z.string().min(1, 'Event code is required'),
  name: z.string().min(1, 'Event name is required'),
  venue: z.string().min(1, 'Venue is required'),
  category: z.string().min(1, 'Category is required'),
  dateTime: z.string().min(1, 'Date and time is required'),
  ticketPrice: z.number().nonnegative('Ticket price must be non-negative'),
  seatsAvailable: z.number().int().nonnegative('Seats available must be a non-negative integer'),
});

const updateEventSchema = createEventSchema.partial();

const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Seats must be at least 1'),
});

/**
 * HTTP handlers for event CRUD, search, and seat management endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = createEventSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new BadRequestError(parsed.error.issues[0]?.message ?? 'Invalid event data');
      }

      const event = this.eventService.createEvent(parsed.data);
      res.status(201).json(event);
    } catch (error) {
      next(error);
    }
  };

  listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = this.eventService.listUpcomingEvents();
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseIdParam(req.params.id, 'event');
      const event = this.eventService.getEventById(id);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;

      const parsedMinPrice =
        minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined;
      const parsedMaxPrice =
        maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined;

      if (parsedMinPrice !== undefined && (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0)) {
        throw new BadRequestError('Invalid minPrice filter');
      }
      if (parsedMaxPrice !== undefined && (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0)) {
        throw new BadRequestError('Invalid maxPrice filter');
      }

      const events = this.eventService.searchEvents({
        name: typeof name === 'string' && name.trim() ? name.trim() : undefined,
        venue: typeof venue === 'string' && venue.trim() ? venue.trim() : undefined,
        category: typeof category === 'string' && category.trim() ? category.trim() : undefined,
        startDate: typeof startDate === 'string' && startDate.trim() ? startDate.trim() : undefined,
        endDate: typeof endDate === 'string' && endDate.trim() ? endDate.trim() : undefined,
        minPrice: parsedMinPrice,
        maxPrice: parsedMaxPrice,
      });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseIdParam(req.params.id, 'event');
      const parsed = updateEventSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new BadRequestError(parsed.error.issues[0]?.message ?? 'Invalid update data');
      }

      const event = this.eventService.updateEvent(id, parsed.data);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseIdParam(req.params.id, 'event');
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseIdParam(req.params.id, 'event');
      const parsed = addSeatsSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new BadRequestError(parsed.error.issues[0]?.message ?? 'Invalid seat count');
      }

      const event = this.eventService.addSeats(id, parsed.data.seats);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };
}
