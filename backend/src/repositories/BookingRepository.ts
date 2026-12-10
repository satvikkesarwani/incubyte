import Database from 'better-sqlite3';
import { Booking, BookingStatus } from '../types/models';
import { CreateBookingInput, IBookingRepository } from './interfaces/IBookingRepository';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  e_id: number | null;
  e_event_code: string | null;
  e_name: string | null;
  e_venue: string | null;
  e_category: string | null;
  e_date_time: string | null;
  e_ticket_price: number | null;
  e_seats_available: number | null;
}

function mapRowToBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}

function mapJoinedRowToBooking(row: BookingWithEventRow): Booking {
  const base = mapRowToBooking(row);
  if (row.e_id !== null && row.e_name !== null && row.e_event_code !== null) {
    base.event = {
      id: row.e_id,
      eventCode: row.e_event_code,
      name: row.e_name,
      venue: row.e_venue ?? '',
      category: row.e_category ?? '',
      dateTime: row.e_date_time ?? '',
      ticketPrice: row.e_ticket_price ?? 0,
      seatsAvailable: row.e_seats_available ?? 0,
    };
  }
  return base;
}

/**
 * SQLite implementation of IBookingRepository.
 */
export class BookingRepository implements IBookingRepository {
  constructor(private readonly db: Database.Database) {}

  create(input: CreateBookingInput): Booking {
    const stmt = this.db.prepare(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES (?, ?, ?, ?, 'confirmed')`,
    );
    const result = stmt.run(input.userId, input.eventId, input.tickets, input.totalPrice);
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created booking');
    }
    return created;
  }

  findById(id: number): Booking | null {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? mapRowToBooking(row) : null;
  }

  findByUserId(userId: number): Booking[] {
    const rows = this.db
      .prepare(
        `SELECT b.*,
                e.id AS e_id,
                e.event_code AS e_event_code,
                e.name AS e_name,
                e.venue AS e_venue,
                e.category AS e_category,
                e.date_time AS e_date_time,
                e.ticket_price AS e_ticket_price,
                e.seats_available AS e_seats_available
         FROM bookings b
         LEFT JOIN events e ON b.event_id = e.id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as BookingWithEventRow[];
    return rows.map(mapJoinedRowToBooking);
  }

  markCancelled(id: number): Booking | null {
    const result = this.db
      .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
      .run(id);
    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }
}
