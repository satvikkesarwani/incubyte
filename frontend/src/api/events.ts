import { Event, EventSearchFilters } from '../types';
import { apiFetch } from './client';

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export function getUpcomingEvents(): Promise<Event[]> {
  return apiFetch<Event[]>('/events');
}

export function getEventById(id: number): Promise<Event> {
  return apiFetch<Event>(`/events/${id}`);
}

export function searchEvents(filters: EventSearchFilters): Promise<Event[]> {
  const params = new URLSearchParams();
  if (filters.name) params.set('name', filters.name);
  if (filters.venue) params.set('venue', filters.venue);
  if (filters.category) params.set('category', filters.category);
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));

  const query = params.toString();
  return apiFetch<Event[]>(query ? `/events/search?${query}` : '/events/search');
}

export function createEvent(payload: EventMutationPayload): Promise<Event> {
  return apiFetch<Event>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(
  id: number,
  payload: Partial<EventMutationPayload>,
): Promise<Event> {
  return apiFetch<Event>(`/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(id: number): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/events/${id}`, {
    method: 'DELETE',
  });
}

export function addSeatsToEvent(id: number, seats: number): Promise<Event> {
  return apiFetch<Event>(`/events/${id}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
}
