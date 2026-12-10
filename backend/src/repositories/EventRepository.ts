import Database from 'better-sqlite3';
import { Event, EventSearchFilters } from '../types/models';
import { CreateEventInput, IEventRepository, UpdateEventInput } from './interfaces/IEventRepository';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function mapRowToEvent(row: EventRow): Event {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * SQLite implementation of IEventRepository.
 */
export class EventRepository implements IEventRepository {
  constructor(private readonly db: Database.Database) {}

  create(input: CreateEventInput): Event {
    const stmt = this.db.prepare(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const result = stmt.run(
      input.eventCode,
      input.name,
      input.venue,
      input.category,
      input.dateTime,
      input.ticketPrice,
      input.seatsAvailable,
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created event');
    }
    return created;
  }

  findById(id: number): Event | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? mapRowToEvent(row) : null;
  }

  findByCode(eventCode: string): Event | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ?')
      .get(eventCode) as EventRow | undefined;
    return row ? mapRowToEvent(row) : null;
  }

  findUpcoming(referenceIso: string): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time >= ? ORDER BY date_time ASC')
      .all(referenceIso) as EventRow[];
    return rows.map(mapRowToEvent);
  }

  search(filters: EventSearchFilters): Event[] {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters.name) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }
    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }
    if (filters.category) {
      clauses.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }
    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];
    return rows.map(mapRowToEvent);
  }

  update(id: number, input: UpdateEventInput): Event | null {
    const fieldMap: Record<keyof UpdateEventInput, string> = {
      eventCode: 'event_code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      ticketPrice: 'ticket_price',
      seatsAvailable: 'seats_available',
    };

    const setClauses: string[] = [];
    const params: unknown[] = [];

    for (const [key, column] of Object.entries(fieldMap)) {
      const value = input[key as keyof UpdateEventInput];
      if (value !== undefined) {
        setClauses.push(`${column} = ?`);
        params.push(value);
      }
    }

    if (setClauses.length === 0) {
      return this.findById(id);
    }

    setClauses.push("updated_at = datetime('now')");
    params.push(id);

    const result = this.db
      .prepare(`UPDATE events SET ${setClauses.join(', ')} WHERE id = ?`)
      .run(...params);

    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  adjustSeats(id: number, delta: number): Event | null {
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = datetime('now')
         WHERE id = ? AND seats_available + ? >= 0`,
      )
      .run(delta, id, delta);

    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }
}
