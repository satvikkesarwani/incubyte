import { describe, expect, it, vi } from 'vitest';
import { loginUser, registerUser } from '../../src/api/auth';
import { bookTickets, cancelBooking, getMyBookings } from '../../src/api/bookings';
import { ApiError, apiFetch, setUnauthorizedHandler } from '../../src/api/client';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  getEventById,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../../src/api/events';

describe('API client and resource modules', () => {
  it('attaches JWT token, handles 401 unauthorized handler, non-JSON error, and network failure', async () => {
    localStorage.setItem('stagepass_token', 'jwt-123');
    const unauthSpy = vi.fn();
    setUnauthorizedHandler(unauthSpy);

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Token expired' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/events')).rejects.toThrow(ApiError);
    expect(unauthSpy).toHaveBeenCalledTimes(1);
    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-123');

    // Non-JSON error response fallback
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 502,
        json: async () => {
          throw new Error('bad json');
        },
      }),
    );
    await expect(apiFetch('/events')).rejects.toThrow('Request failed with status 502');

    // Network failure
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('offline')));
    await expect(apiFetch('/events')).rejects.toThrow('Unable to reach the server');

    setUnauthorizedHandler(null);
  });

  it('calls auth, events, and bookings API endpoints with expected paths and payloads', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await registerUser({ name: 'A', email: 'a@b.com', password: 'Password123!' });
    await loginUser({ email: 'a@b.com', password: 'Password123!' });
    await getUpcomingEvents();
    await getEventById(1);
    await searchEvents({
      name: 'Rock',
      venue: 'Arena',
      category: 'concert',
      startDate: '2027-01-01',
      endDate: '2027-12-31',
      minPrice: 10,
      maxPrice: 200,
    });
    await searchEvents({});
    await createEvent({
      eventCode: 'E1',
      name: 'Show',
      venue: 'Hall',
      category: 'concert',
      dateTime: '2027-01-01T10:00:00Z',
      ticketPrice: 50,
      seatsAvailable: 10,
    });
    await updateEvent(1, { name: 'Updated' });
    await deleteEvent(1);
    await addSeatsToEvent(1, 20);
    await bookTickets(1, 2);
    await getMyBookings();
    await cancelBooking(5);

    expect(fetchMock).toHaveBeenCalledTimes(13);
    expect(fetchMock.mock.calls[4][0]).toContain('/events/search?name=Rock');
    expect(fetchMock.mock.calls[5][0]).toBe('/api/events/search');
  });
});
