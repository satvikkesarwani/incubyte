import { describe, it } from 'vitest';

describe('BookingService', () => {
  it.todo('books tickets, calculates totalPrice, and decreases seatsAvailable');
  it.todo('rejects non-integer or < 1 ticket counts without changing seatsAvailable');
  it.todo('rejects booking more tickets than seatsAvailable without changing seatsAvailable');
  it.todo('rejects booking an event whose dateTime has already passed');
  it.todo('lists only the logged-in user bookings');
  it.todo('cancels a booking before event start and returns seatsAvailable');
  it.todo('rejects cancelling another user booking');
  it.todo('rejects cancelling a booking after the event has started');
  it.todo('rejects cancelling an already cancelled booking');
});
