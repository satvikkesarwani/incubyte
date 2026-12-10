import { Booking } from '../types';
import { apiFetch } from './client';

export function bookTickets(eventId: number, tickets: number): Promise<Booking> {
  return apiFetch<Booking>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export function getMyBookings(): Promise<Booking[]> {
  return apiFetch<Booking[]>('/bookings/me');
}

export function cancelBooking(bookingId: number): Promise<Booking> {
  return apiFetch<Booking>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
