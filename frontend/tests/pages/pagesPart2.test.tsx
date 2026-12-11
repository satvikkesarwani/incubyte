import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { AdminEventsPage } from '../../src/pages/AdminEventsPage';
import { MyBookingsPage } from '../../src/pages/MyBookingsPage';
import { SeatBookingPage } from '../../src/pages/SeatBookingPage';
import { Booking, Event } from '../../src/types';

const futureIso = (days = 5) => new Date(Date.now() + days * 86400000).toISOString();
const pastIso = () => new Date(Date.now() - 86400000).toISOString();

function seedUser(role: 'user' | 'admin' = 'user') {
  localStorage.setItem('stagepass_token', 'tok');
  localStorage.setItem(
    'stagepass_user',
    JSON.stringify({ id: 1, name: 'Satvik', email: 'satvik@test.com', role }),
  );
}

describe('SeatBookingPage', () => {
  const sampleEvent: Event = {
    id: 1,
    eventCode: 'EVT-101',
    name: 'Neon Symphony',
    venue: 'Grand Arena',
    category: 'concert',
    dateTime: futureIso(5),
    ticketPrice: 85,
    seatsAvailable: 35,
  };

  it('handles auto-pick, zoom, leave guard, seat-drop 400 recovery, booking, reminder, and ticket download', async () => {
    seedUser('user');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fetchMock = vi
      .fn()
      // initial load
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvent })
      // first book fails with 400 concurrent seat drop
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: 'Only 2 seats remain' }),
      })
      // refresh event after 400
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...sampleEvent, seatsAvailable: 2 }),
      })
      // second book succeeds
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          id: 42,
          userId: 1,
          eventId: 1,
          tickets: 2,
          totalPrice: 170,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
        }),
      })
      // refresh event after 201
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...sampleEvent, seatsAvailable: 0 }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/events/1/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id/book" element={<SeatBookingPage />} />
              <Route path="/discover" element={<div>Discover Home</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText(/Neon Symphony — Grand Arena/)).toBeInTheDocument());

    // Zoom controls
    fireEvent.click(screen.getByLabelText('Zoom in'));
    expect(screen.getByText('110%')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Zoom out'));
    expect(screen.getByText('100%')).toBeInTheDocument();

    // Auto-pick 3 seats
    fireEvent.click(screen.getByLabelText('Increase auto-pick count'));
    expect(screen.getByText('SELECTED (3)')).toBeInTheDocument();

    // Test leave guard modal (Stay & Finish)
    fireEvent.click(screen.getByText('← LEAVE BOOKING'));
    expect(screen.getByText('Leave Seat Selection?')).toBeInTheDocument();
    fireEvent.click(screen.getByText('STAY & FINISH'));
    expect(screen.queryByText('Leave Seat Selection?')).not.toBeInTheDocument();

    // Trigger 400 seat drop recovery
    fireEvent.click(screen.getByText(/CONFIRM & BOOK/));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Only 2 seats remain'));

    // Auto-pick 2 remaining seats and confirm booking
    fireEvent.click(screen.getByLabelText('Decrease auto-pick count'));
    fireEvent.click(screen.getByText(/CONFIRM & BOOK/));

    await waitFor(() => expect(screen.getByText('Your Seats Are Locked!')).toBeInTheDocument());

    // Save reminder preference & download .ics + ticket without closing popup
    fireEvent.click(screen.getByText('SAVE PREFERENCES'));
    expect(screen.getByText('SAVED ✓')).toBeInTheDocument();
    fireEvent.click(screen.getByText('ADD TO CALENDAR (.ICS)'));

    fireEvent.click(screen.getByText('DOWNLOAD TICKET'));
    expect(screen.getByText('DOWNLOADED ✓')).toBeInTheDocument();
    expect(screen.getByText('Your Seats Are Locked!')).toBeInTheDocument();

    // Explicit return to home
    fireEvent.click(screen.getByText('RETURN TO HOME PAGE →'));
    expect(screen.getByText('Discover Home')).toBeInTheDocument();
  });

  it('shows unavailable/sold-out/invalid-id states cleanly', async () => {
    seedUser('user');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...sampleEvent, seatsAvailable: 0 }),
      }),
    );

    const r1 = render(
      <MemoryRouter initialEntries={['/events/1/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id/book" element={<SeatBookingPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('All Seats Are Sold Out')).toBeInTheDocument());
    r1.unmount();

    render(
      <MemoryRouter initialEntries={['/events/invalid/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id/book" element={<SeatBookingPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('Invalid event identifier.')).toBeInTheDocument());
  });
});

describe('MyBookingsPage & AdminEventsPage & App', () => {
  it('MyBookingsPage handles upcoming/archive tabs, ticket download, and booking cancellation', async () => {
    seedUser('user');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const bookings: Booking[] = [
      {
        id: 1,
        userId: 1,
        eventId: 10,
        tickets: 2,
        totalPrice: 170,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: {
          id: 10,
          eventCode: 'EVT-10',
          name: 'Upcoming Show',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(6),
          ticketPrice: 85,
          seatsAvailable: 10,
        },
      },
      {
        id: 2,
        userId: 1,
        eventId: 11,
        tickets: 1,
        totalPrice: 50,
        bookedAt: pastIso(),
        status: 'cancelled',
        event: {
          id: 11,
          eventCode: 'EVT-11',
          name: 'Old Show',
          venue: 'Club',
          category: 'theatre',
          dateTime: pastIso(),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => bookings })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ ...bookings[0], status: 'cancelled' }),
        }),
    );

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <AuthProvider>
          <ToastProvider>
            <MyBookingsPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Upcoming Show')).toBeInTheDocument());
    fireEvent.click(screen.getByText('TICKET'));

    fireEvent.click(screen.getByText('CANCEL BOOKING'));
    expect(screen.getByText('Cancel This Booking?')).toBeInTheDocument();
    fireEvent.click(screen.getByText('YES, CANCEL'));

    await waitFor(() => expect(screen.getByText('No Upcoming Bookings')).toBeInTheDocument());
    fireEvent.click(screen.getByText(/PAST & CANCELLED/));
    expect(screen.getByText('Old Show')).toBeInTheDocument();
  });

  it('AdminEventsPage handles create, edit, add-seats, and delete event flows', async () => {
    seedUser('admin');
    const ev: Event = {
      id: 1,
      eventCode: 'EVT-1',
      name: 'Launch Gala',
      venue: 'Expo',
      category: 'conference',
      dateTime: futureIso(10),
      ticketPrice: 100,
      seatsAvailable: 50,
    };
    const createdEv: Event = { ...ev, id: 2, eventCode: 'EVT-2', name: 'New Event' };

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [ev] })
        .mockResolvedValueOnce({ ok: true, status: 201, json: async () => createdEv })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...ev, seatsAvailable: 75 }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...ev, name: 'Edited Gala' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ message: 'deleted' }) }),
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <ToastProvider>
            <AdminEventsPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Launch Gala')).toBeInTheDocument());

    // Create event
    fireEvent.click(screen.getByText('+ CREATE EVENT'));
    fireEvent.change(screen.getByPlaceholderText('EVT-101'), { target: { value: 'EVT-2' } });
    fireEvent.change(screen.getByPlaceholderText('Neon Nights Symphony'), {
      target: { value: 'New Event' },
    });
    fireEvent.change(screen.getByPlaceholderText('Grand Arena, Mumbai'), {
      target: { value: 'Main Hall' },
    });
    const numInputs = document.querySelectorAll('input[type="number"]');
    fireEvent.change(numInputs[0], { target: { value: '75' } });
    fireEvent.change(numInputs[1], { target: { value: '40' } });
    const dtInput = document.querySelector('input[type="datetime-local"]')!;
    fireEvent.change(dtInput, { target: { value: '2027-05-10T18:00' } });
    fireEvent.click(screen.getByText('CREATE EVENT'));
    await waitFor(() => expect(screen.getByText('New Event')).toBeInTheDocument());

    // Add seats
    fireEvent.click(screen.getAllByText('+ SEATS')[0]);
    fireEvent.click(screen.getByText('ADD SEATS'));
    await waitFor(() => expect(screen.getByText('75')).toBeInTheDocument());

    // Edit event
    fireEvent.click(screen.getAllByText('EDIT')[0]);
    fireEvent.change(screen.getByPlaceholderText('Neon Nights Symphony'), {
      target: { value: 'Edited Gala' },
    });
    fireEvent.click(screen.getByText('SAVE CHANGES'));
    await waitFor(() => expect(screen.getByText('Edited Gala')).toBeInTheDocument());

    // Delete event
    fireEvent.click(screen.getAllByText('DELETE')[0]);
    fireEvent.click(screen.getByText('DELETE', { selector: 'button.bg-rose-500' }));
    await waitFor(() => expect(screen.queryByText('Edited Gala')).not.toBeInTheDocument());
  });

  it('App renders landing route cleanly', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(screen.getByText('FIND EVENTS NEAR YOU →')).toBeInTheDocument();
  });
});
