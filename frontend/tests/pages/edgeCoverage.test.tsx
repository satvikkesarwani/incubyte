import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Navbar } from '../../src/components/Navbar';
import { AdminRoute, ProtectedRoute } from '../../src/components/RouteGuards';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { AdminEventsPage } from '../../src/pages/AdminEventsPage';
import { AuthPage } from '../../src/pages/AuthPage';
import { DiscoverPage } from '../../src/pages/DiscoverPage';
import { EventsPage } from '../../src/pages/EventsPage';
import { LandingPage } from '../../src/pages/LandingPage';
import { MyBookingsPage } from '../../src/pages/MyBookingsPage';
import { OnboardingPage } from '../../src/pages/OnboardingPage';
import { SeatBookingPage } from '../../src/pages/SeatBookingPage';
import { Booking, Event } from '../../src/types';
import { saveBookmarkedEventIds } from '../../src/utils/storage';

const futureIso = (days = 5) => new Date(Date.now() + days * 86400000).toISOString();
const pastIso = () => new Date(Date.now() - 86400000).toISOString();

function seedUser(role: 'user' | 'admin' = 'user') {
  localStorage.setItem('stagepass_token', 'tok');
  localStorage.setItem(
    'stagepass_user',
    JSON.stringify({ id: 1, name: 'Satvik', email: 'satvik@test.com', role }),
  );
}

describe('Navbar & RouteGuards full coverage', () => {
  it('clicks all desktop and mobile Navbar links for admin and handles ProtectedRoute redirect & AdminRoute pass', () => {
    // Unauthenticated ProtectedRoute redirects to /login
    const r0 = render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<div>Login Redirected</div>} />
              <Route
                path="/discover"
                element={
                  <ProtectedRoute>
                    <div>Protected</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText('Login Redirected')).toBeInTheDocument();
    r0.unmount();

    seedUser('admin');
    const r1 = render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<div>Landing</div>} />
              <Route path="/discover" element={<div>Discover</div>} />
              <Route path="/events" element={<div>Events</div>} />
              <Route path="/bookings" element={<div>Bookings</div>} />
              <Route path="/onboarding" element={<div>Onboarding</div>} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <Navbar bookmarkCount={1} />
                    <div>Admin Workspace</div>
                  </AdminRoute>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Workspace')).toBeInTheDocument();
    fireEvent.click(screen.getByText('STAGEPASS'));
    expect(screen.getByText('Discover')).toBeInTheDocument();
    r1.unmount();

    // Test all desktop & mobile nav buttons on /discover
    seedUser('admin');
    render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<div>Landing</div>} />
              <Route
                path="/discover"
                element={
                  <>
                    <Navbar />
                    <div>Discover</div>
                  </>
                }
              />
              <Route
                path="/events"
                element={
                  <>
                    <Navbar />
                    <div>Events</div>
                  </>
                }
              />
              <Route
                path="/bookings"
                element={
                  <>
                    <Navbar />
                    <div>Bookings</div>
                  </>
                }
              />
              <Route
                path="/admin"
                element={
                  <>
                    <Navbar />
                    <div>Admin</div>
                  </>
                }
              />
              <Route
                path="/onboarding"
                element={
                  <>
                    <Navbar />
                    <div>Onboarding</div>
                  </>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('ALL EVENTS'));
    expect(screen.getByText('Events')).toBeInTheDocument();
    fireEvent.click(screen.getByText('MY BOOKINGS'));
    expect(screen.getByText('Bookings')).toBeInTheDocument();
    fireEvent.click(screen.getByText('ADMIN PANEL'));
    expect(screen.getByText('Admin')).toBeInTheDocument();
    fireEvent.click(screen.getByText('EDIT PREFS'));
    expect(screen.getByText('Onboarding')).toBeInTheDocument();

    // Mobile drawer links
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getAllByText('DISCOVER')[1]);
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getAllByText('ALL EVENTS')[1]);
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getAllByText('MY BOOKINGS')[1]);
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getAllByText('ADMIN PANEL')[1]);
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getByText('EDIT PREFERENCES'));
    fireEvent.click(screen.getByText('LOGOUT'));
    expect(screen.getByText('Landing')).toBeInTheDocument();
  });
});

describe('Additional Page Edge Coverage', () => {
  const sampleEvents: Event[] = [
    {
      id: 1,
      eventCode: 'EVT-101',
      name: 'Neon Nights',
      venue: 'Grand Arena',
      category: 'concert',
      dateTime: futureIso(4),
      ticketPrice: 85,
      seatsAvailable: 20,
    },
  ];

  it('LandingPage secondary button, OnboardingPage authenticated finish, and AuthPage edge validations', async () => {
    const r1 = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<div>Login View</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('SIGN IN TO BOOK'));
    expect(screen.getByText('Login View')).toBeInTheDocument();
    r1.unmount();

    seedUser('user');
    const r2 = render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/discover" element={<div>Discover Saved</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('CONTINUE TO VENUE →'));
    fireEvent.click(screen.getByText('CONTINUE TO BUDGET →'));
    fireEvent.click(screen.getByText('SEE MY TOP 6 PICKS →'));
    expect(screen.getByText('Discover Saved')).toBeInTheDocument();
    r2.unmount();

    // AuthPage blank name, invalid email, and successful login with redirect
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          token: 'tok-ok',
          user: { id: 1, name: 'Satvik', email: 'satvik@test.com', role: 'user' },
        }),
      }),
    );

    const r3 = render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/register" element={<AuthPage mode="register" />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('FULL NAME'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'Password123!' } });
    fireEvent.submit(screen.getByLabelText('FULL NAME').closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter your full name.');

    fireEvent.change(screen.getByLabelText('FULL NAME'), { target: { value: 'Test' } });
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'bad-email' } });
    fireEvent.submit(screen.getByLabelText('FULL NAME').closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a valid email address.');
    r3.unmount();

    render(
      <MemoryRouter initialEntries={['/login?redirect=/bookings']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/bookings" element={<div>Bookings Target</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'satvik@test.com' } });
    fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'Password123!' } });
    fireEvent.submit(screen.getByLabelText('EMAIL ADDRESS').closest('form')!);
    await waitFor(() => expect(screen.getByText('Bookings Target')).toBeInTheDocument());
  });

  it('DiscoverPage quick category, bookmark toggle, and EventsPage date validation & zero results', async () => {
    seedUser('user');
    saveBookmarkedEventIds(1, [1]);

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [] }),
    );

    const r1 = render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/events" element={<div>Events Filtered</div>} />
              <Route path="/events/:id/book" element={<div>Book Route</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText(/BOOKMARKED EVENTS/)).toBeInTheDocument());
    fireEvent.click(screen.getAllByLabelText('Remove bookmark')[0]);
    expect(screen.queryByText(/BOOKMARKED EVENTS/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'concert' }));
    expect(screen.getByText('Events Filtered')).toBeInTheDocument();
    r1.unmount();

    // EventsPage startDate > endDate & zero results
    render(
      <MemoryRouter initialEntries={['/events?venue=Arena&category=concert&minPrice=10&maxPrice=90&startDate=2027-01-01&endDate=2027-12-31']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events" element={<EventsPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('No Events Match Your Filters')).toBeInTheDocument());

    // Remove each chip
    fireEvent.click(screen.getByText(/VENUE: Arena/i));
    fireEvent.click(screen.getByText(/CATEGORY: concert/i));
    fireEvent.click(screen.getByText(/MINPRICE: 10/i));
    fireEvent.click(screen.getByText(/MAXPRICE: 90/i));
    fireEvent.click(screen.getByText(/STARTDATE:/i));
    fireEvent.click(screen.getByText(/ENDDATE:/i));

    const dateInputs = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2027-12-31' } });
    fireEvent.change(dateInputs[1], { target: { value: '2027-01-01' } });
    fireEvent.click(screen.getByText('APPLY FILTERS →'));
    await waitFor(() =>
      expect(screen.getByText('Start date cannot be after end date.')).toBeInTheDocument(),
    );
  });

  it('SeatBookingPage manual seat click, clear, leave page, and started event banner', async () => {
    seedUser('user');
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents[0] })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents[0] })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ ...sampleEvents[0], dateTime: pastIso() }),
        }),
    );

    const r1 = render(
      <MemoryRouter initialEntries={['/events/1/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id/book" element={<SeatBookingPage />} />
              <Route path="/discover" element={<div>Left To Discover</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText(/Neon Nights — Grand Arena/)).toBeInTheDocument());

    // Click an available seat directly, then clear selection
    const availableSeat = screen.getAllByRole('button', { name: /available$/i })[0];
    fireEvent.click(availableSeat);
    expect(screen.getByText('SELECTED (1)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('CLEAR SELECTION'));
    expect(screen.getByText('SELECTED (0)')).toBeInTheDocument();

    // Select again, trigger refresh, trigger leave guard -> LEAVE PAGE
    fireEvent.click(availableSeat);
    fireEvent.click(screen.getByLabelText('Refresh seat availability'));
    fireEvent.click(screen.getByText('← LEAVE BOOKING'));
    fireEvent.click(screen.getByText('LEAVE PAGE'));
    expect(screen.getByText('Left To Discover')).toBeInTheDocument();
    r1.unmount();

    // Past / Started event state
    render(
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
    await waitFor(() => expect(screen.getByText('Booking Window Closed')).toBeInTheDocument());
  });

  it('MyBookingsPage error retry, keep pass, and AdminEventsPage validation & cancel branches', async () => {
    seedUser('admin');
    const booking: Booking = {
      id: 1,
      userId: 1,
      eventId: 1,
      tickets: 1,
      totalPrice: 85,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      event: sampleEvents[0],
    };

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ error: 'DB down' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [booking] })
        .mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({ error: 'Cannot cancel' }) }),
    );

    const r1 = render(
      <MemoryRouter initialEntries={['/bookings']}>
        <AuthProvider>
          <ToastProvider>
            <MyBookingsPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('DB down')).toBeInTheDocument());
    fireEvent.click(screen.getByText('RETRY'));
    await waitFor(() => expect(screen.getByText('Neon Nights')).toBeInTheDocument());

    fireEvent.click(screen.getByText('CANCEL BOOKING'));
    fireEvent.click(screen.getByText('KEEP PASS'));
    expect(screen.queryByText('Cancel This Booking?')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('CANCEL BOOKING'));
    fireEvent.click(screen.getByText('YES, CANCEL'));
    await waitFor(() => expect(screen.getByText('Cannot cancel')).toBeInTheDocument());
    r1.unmount();

    // AdminEventsPage validation errors and cancel modal buttons
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents })
        .mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({ error: 'Duplicate code' }) }),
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

    await waitFor(() => expect(screen.getByText('Neon Nights')).toBeInTheDocument());

    // Open Create -> submit invalid blank fields -> close
    fireEvent.click(screen.getByText('+ CREATE EVENT'));
    fireEvent.submit(screen.getByText('CREATE EVENT').closest('form')!);
    expect(screen.getByText('All event fields are required.')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('EVT-101'), { target: { value: 'EVT-101' } });
    fireEvent.change(screen.getByPlaceholderText('Neon Nights Symphony'), { target: { value: 'Dup' } });
    fireEvent.change(screen.getByPlaceholderText('Grand Arena, Mumbai'), { target: { value: 'Hall' } });
    const numInputs = document.querySelectorAll('input[type="number"]');
    fireEvent.change(numInputs[0], { target: { value: '50' } });
    fireEvent.change(numInputs[1], { target: { value: '10' } });
    fireEvent.change(document.querySelector('input[type="datetime-local"]')!, {
      target: { value: '2027-05-10T18:00' },
    });
    fireEvent.submit(screen.getByText('CREATE EVENT').closest('form')!);
    await waitFor(() => expect(screen.getByText('Duplicate code')).toBeInTheDocument());
    fireEvent.click(screen.getByText('CANCEL'));

    // Open Add Seats -> invalid 0 -> cancel
    fireEvent.click(screen.getByText('+ SEATS'));
    fireEvent.change(document.querySelector('input[type="number"]')!, { target: { value: '0' } });
    fireEvent.submit(screen.getByText('ADD SEATS').closest('form')!);
    expect(screen.getByText('Enter a whole number of at least 1.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('CANCEL'));

    // Open Delete -> cancel
    fireEvent.click(screen.getByText('DELETE'));
    fireEvent.click(screen.getByText('CANCEL'));
    expect(screen.queryByText(/Delete EVT-101\?/)).not.toBeInTheDocument();
  });

  it('covers remaining Navbar unauth mobile menu, Discover book click, EventsPage bookmark/book/clear, SeatBooking edge, and Admin negative validations', async () => {
    // 1. Unauthenticated mobile Navbar links
    const rUnauth = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<Navbar />} />
              <Route path="/login" element={<div>Login Mobile</div>} />
              <Route path="/register" element={<div>Register Mobile</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getAllByText('SIGN IN')[1]);
    expect(screen.getByText('Login Mobile')).toBeInTheDocument();
    rUnauth.unmount();

    // 2. DiscoverPage BOOK click on bookmark strip + EventCard BOOK click
    seedUser('user');
    saveBookmarkedEventIds(1, [1]);
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [] })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents }),
    );

    const rDisc = render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/events/1/book" element={<div>Seat Map Reached</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('BOOK')).toBeInTheDocument());
    fireEvent.click(screen.getByText('BOOK'));
    expect(screen.getByText('Seat Map Reached')).toBeInTheDocument();
    rDisc.unmount();

    // 3. EventsPage bookmark toggle, onBook, and CLEAR ALL FILTERS
    const rEv = render(
      <MemoryRouter initialEntries={['/events']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/1/book" element={<div>Book From Catalog</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('1 MATCHING EVENT')).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Remove bookmark'));
    fireEvent.click(screen.getByText('BOOK →'));
    expect(screen.getByText('Book From Catalog')).toBeInTheDocument();
    rEv.unmount();

    const rEvEmpty = render(
      <MemoryRouter initialEntries={['/events?name=NoMatch']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events" element={<EventsPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('CLEAR ALL FILTERS')).toBeInTheDocument());
    fireEvent.click(screen.getByText('CLEAR ALL FILTERS'));
    await waitFor(() => expect(screen.getByText('1 MATCHING EVENT')).toBeInTheDocument());
    rEvEmpty.unmount();

    // 4. SeatBookingPage: focus refresh, beforeunload, sold-out BROWSE SIMILAR, reminder toggle No
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...sampleEvents[0], seatsAvailable: 0 }) }),
    );
    const rSold = render(
      <MemoryRouter initialEntries={['/events/1/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id/book" element={<SeatBookingPage />} />
              <Route path="/discover" element={<div>Discover After Sold</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('BROWSE SIMILAR EVENTS →')).toBeInTheDocument());
    fireEvent.click(screen.getByText('BROWSE SIMILAR EVENTS →'));
    expect(screen.getByText('Discover After Sold')).toBeInTheDocument();
    rSold.unmount();

    // 5. AdminEventsPage: negative price/seats validation + category CustomSelect + delete error
    seedUser('admin');
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => sampleEvents })
        .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ error: 'Delete failed' }) }),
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
    await waitFor(() => expect(screen.getByText('Neon Nights')).toBeInTheDocument());

    fireEvent.click(screen.getByText('+ CREATE EVENT'));
    fireEvent.click(screen.getByRole('button', { name: 'Event category' }));
    fireEvent.click(screen.getByRole('option', { name: 'Sports' }).querySelector('button')!);
    fireEvent.change(screen.getByPlaceholderText('EVT-101'), { target: { value: 'EVT-NEG' } });
    fireEvent.change(screen.getByPlaceholderText('Neon Nights Symphony'), { target: { value: 'Neg' } });
    fireEvent.change(screen.getByPlaceholderText('Grand Arena, Mumbai'), { target: { value: 'Hall' } });
    const nums = document.querySelectorAll('input[type="number"]');
    fireEvent.change(nums[0], { target: { value: '-5' } });
    fireEvent.change(nums[1], { target: { value: '10' } });
    fireEvent.change(document.querySelector('input[type="datetime-local"]')!, {
      target: { value: '2027-05-10T18:00' },
    });
    fireEvent.submit(screen.getByText('CREATE EVENT').closest('form')!);
    expect(screen.getByText('Ticket price must be 0 or higher.')).toBeInTheDocument();

    fireEvent.change(nums[0], { target: { value: '20' } });
    fireEvent.change(nums[1], { target: { value: '-1' } });
    fireEvent.submit(screen.getByText('CREATE EVENT').closest('form')!);
    expect(screen.getByText('Seats available must be a whole number >= 0.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('CANCEL'));

    fireEvent.click(screen.getByText('DELETE'));
    fireEvent.click(screen.getByText('DELETE', { selector: 'button.bg-rose-500' }));
    await waitFor(() => expect(screen.getByText('Delete failed')).toBeInTheDocument());
  });

  it('pushes EventsPage, SeatBookingPage, and Navbar to 97-98%+ coverage', async () => {
    // 1. Navbar: mobile CREATE ACCOUNT + desktop onGuardNavigate blocking
    const rNav1 = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<Navbar />} />
              <Route path="/register" element={<div>Reg Mobile</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    fireEvent.click(screen.getAllByText('CREATE ACCOUNT')[1]);
    expect(screen.getByText('Reg Mobile')).toBeInTheDocument();
    rNav1.unmount();

    seedUser('user');
    const guardBlock = vi.fn(() => false);
    const rNav2 = render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <Navbar onGuardNavigate={guardBlock} />
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('DISCOVER'));
    expect(guardBlock).toHaveBeenCalledWith('/discover');
    rNav2.unmount();

    // 2. EventsPage: submit full filter form + price_asc & seats_desc sorts
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [
          { ...sampleEvents[0], id: 1, ticketPrice: 100, seatsAvailable: 5 },
          { ...sampleEvents[0], id: 2, ticketPrice: 40, seatsAvailable: 50 },
        ],
      }),
    );

    const rEv = render(
      <MemoryRouter initialEntries={['/events']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events" element={<EventsPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('2 MATCHING EVENTS')).toBeInTheDocument());

    fireEvent.change(screen.getByPlaceholderText('Concert, Summit...'), { target: { value: 'Neon' } });
    fireEvent.change(screen.getByPlaceholderText('Arena, Stadium...'), { target: { value: 'Grand' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filter by category' }));
    fireEvent.click(screen.getByRole('option', { name: 'Concert' }).querySelector('button')!);
    fireEvent.change(screen.getByPlaceholderText('0'), { target: { value: '10' } });
    fireEvent.change(screen.getByPlaceholderText('500'), { target: { value: '200' } });
    const dates = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dates[0], { target: { value: '2027-01-01' } });
    fireEvent.change(dates[1], { target: { value: '2027-12-31' } });
    fireEvent.click(screen.getByText('APPLY FILTERS →'));

    fireEvent.click(screen.getByRole('button', { name: 'Sort events' }));
    fireEvent.click(screen.getByRole('option', { name: 'SORT: PRICE LOW → HIGH' }).querySelector('button')!);
    fireEvent.click(screen.getByRole('button', { name: 'Sort events' }));
    fireEvent.click(screen.getByRole('option', { name: 'SORT: MOST SEATS' }).querySelector('button')!);
    rEv.unmount();

    // 3. SeatBookingPage: >260 seats (R27 label), focus & beforeunload, reminder unchecked
    const hugeEvent: Event = { ...sampleEvents[0], id: 99, seatsAvailable: 270 };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => hugeEvent })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => hugeEvent })
        .mockResolvedValueOnce({
          ok: true,
          status: 201,
          json: async () => ({
            id: 77,
            userId: 1,
            eventId: 99,
            tickets: 1,
            totalPrice: 85,
            bookedAt: new Date().toISOString(),
            status: 'confirmed',
          }),
        })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => hugeEvent }),
    );

    render(
      <MemoryRouter initialEntries={['/events/99/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id/book" element={<SeatBookingPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('R27')).toBeInTheDocument());
    window.dispatchEvent(new window.Event('focus'));
    fireEvent.click(screen.getAllByRole('button', { name: /available$/i })[0]);
    window.dispatchEvent(new window.Event('beforeunload'));
    fireEvent.click(screen.getByText(/CONFIRM & BOOK/));
    await waitFor(() => expect(screen.getByText('Your Seats Are Locked!')).toBeInTheDocument());

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox); // uncheck -> NO REMINDER
    fireEvent.click(screen.getByText('SAVE PREFERENCES'));
    expect(screen.getByText('NO REMINDER')).toBeInTheDocument();
  });
});
