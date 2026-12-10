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
      .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY booked_at DESC, id DESC')
      .all(userId) as BookingRow[];
    return rows.map(mapRowToBooking);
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
