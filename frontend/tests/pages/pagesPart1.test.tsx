import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { AuthPage } from '../../src/pages/AuthPage';
import { DiscoverPage } from '../../src/pages/DiscoverPage';
import { EventsPage } from '../../src/pages/EventsPage';
import { LandingPage } from '../../src/pages/LandingPage';
import { OnboardingPage } from '../../src/pages/OnboardingPage';
import { Event } from '../../src/types';
import { saveBookmarkedEventIds, saveUserPreferences } from '../../src/utils/storage';

const futureIso = (days = 5) => new Date(Date.now() + days * 86400000).toISOString();

function seedUser(role: 'user' | 'admin' = 'user') {
  localStorage.setItem('stagepass_token', 'tok');
  localStorage.setItem(
    'stagepass_user',
    JSON.stringify({ id: 1, name: 'Satvik', email: 'satvik@test.com', role }),
  );
}

describe('Landing, Auth & Onboarding Pages', () => {
  it('LandingPage routes guest to /onboarding and onboarded user to /discover', () => {
    const r1 = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/onboarding" element={<div>Onboarding View</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('FIND EVENTS NEAR YOU →'));
    expect(screen.getByText('Onboarding View')).toBeInTheDocument();
    r1.unmount();

    seedUser();
    saveUserPreferences(1, {
      categories: ['concert'],
      preferredVenue: '',
      timeHorizon: 'any',
      budgetTier: 'any',
      completedAt: new Date().toISOString(),
    });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/discover" element={<div>Discover View</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('GO TO DISCOVER →'));
    expect(screen.getByText('Discover View')).toBeInTheDocument();
  });

  it('OnboardingPage walks through 3 steps, back, skip, and saves pending preferences for guest', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/register" element={<div>Register Screen</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('Concerts'));
    fireEvent.click(screen.getByText('CONTINUE TO VENUE →'));

    fireEvent.change(screen.getByPlaceholderText(/Grand Arena/i), { target: { value: 'Mumbai' } });
    fireEvent.click(screen.getByText('This Week'));
    fireEvent.click(screen.getByText('← BACK'));
    expect(screen.getByText('WHAT VIBES ARE YOU INTO?')).toBeInTheDocument();

    fireEvent.click(screen.getByText('CONTINUE TO VENUE →'));
    fireEvent.click(screen.getByText('CONTINUE TO BUDGET →'));
    fireEvent.click(screen.getByText('$50 – $150'));
    fireEvent.click(screen.getByText('UNLOCK MY TOP 6 PICKS →'));
    expect(screen.getByText('Register Screen')).toBeInTheDocument();
    unmount();

    // Authenticated skip goes straight to /discover
    seedUser();
    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/discover" element={<div>Discover View</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('SKIP FOR NOW →'));
    expect(screen.getByText('Discover View')).toBeInTheDocument();
  });

  it('AuthPage handles validation, password toggle, registration, and login errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: async () => ({ error: 'Invalid credentials' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 201,
          json: async () => ({
            token: 'jwt-new',
            user: { id: 5, name: 'New User', email: 'new@test.com', role: 'admin' },
          }),
        }),
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={['/login?redirect=/events/1/book']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<AuthPage mode="login" />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const emailInput = screen.getByLabelText('EMAIL ADDRESS');
    const passInput = screen.getByLabelText('PASSWORD');
    fireEvent.click(screen.getByLabelText('Show password'));
    expect(passInput).toHaveAttribute('type', 'text');

    fireEvent.change(emailInput, { target: { value: 'a@b.com' } });
    fireEvent.change(passInput, { target: { value: '123' } });
    fireEvent.submit(emailInput.closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 6 characters');

    fireEvent.change(passInput, { target: { value: 'Password123!' } });
    fireEvent.submit(emailInput.closest('form')!);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials'));
    unmount();

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/register" element={<AuthPage mode="register" />} />
              <Route path="/onboarding" element={<div>Onboarding Next</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('FULL NAME'), { target: { value: 'New User' } });
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'new@test.com' } });
    fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByText('EVENT ADMIN'));
    fireEvent.submit(screen.getByLabelText('FULL NAME').closest('form')!);
    await waitFor(() => expect(screen.getByText('Onboarding Next')).toBeInTheDocument());
  });
});

describe('DiscoverPage & EventsPage', () => {
  const sampleEvents: Event[] = [
    {
      id: 1,
      eventCode: 'EVT-101',
      name: 'Neon Nights',
      venue: 'Grand Arena',
      category: 'concert',
      dateTime: futureIso(4),
      ticketPrice: 85,
      seatsAvailable: 40,
    },
    {
      id: 2,
      eventCode: 'EVT-202',
      name: 'Finals',
      venue: 'Stadium',
      category: 'sports',
      dateTime: futureIso(8),
      ticketPrice: 120,
      seatsAvailable: 0,
    },
  ];

  it('DiscoverPage handles error retry, bookmarks strip, recommendations, search, and admin empty state', async () => {
    seedUser('admin');
    saveBookmarkedEventIds(1, [1, 999]); // 999 gets reconciled

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Server error' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleEvents,
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [],
      });
    vi.stubGlobal('fetch', fetchMock);

    const r1 = render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/events" element={<div>Events Catalog</div>} />
              <Route path="/events/:id/book" element={<div>Seat Map</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Server error')).toBeInTheDocument());
    fireEvent.click(screen.getByText('RETRY'));

    await waitFor(() => expect(screen.getByText(/BOOKMARKED EVENTS/)).toBeInTheDocument());
    expect(screen.getAllByText('Neon Nights').length).toBeGreaterThan(0);

    // Search gateway
    fireEvent.change(screen.getByPlaceholderText(/Search all upcoming events/i), {
      target: { value: 'Neon' },
    });
    fireEvent.click(screen.getByText('SEARCH POOL →'));
    expect(screen.getByText('Events Catalog')).toBeInTheDocument();
    r1.unmount();

    // Empty state for admin
    render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <ToastProvider>
            <DiscoverPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText('No Upcoming Events Right Now')).toBeInTheDocument());
    expect(screen.getByText('+ CREATE FIRST EVENT')).toBeInTheDocument();
  });

  it('EventsPage filters, validates price/date ranges, sorts, hides sold out, and resets chips', async () => {
    seedUser('user');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => sampleEvents,
      }),
    );

    render(
      <MemoryRouter initialEntries={['/events?name=Neon']}>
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

    // Hide sold out checkbox
    fireEvent.click(screen.getByLabelText('Hide sold-out events'));
    expect(screen.getByText('1 MATCHING EVENT')).toBeInTheDocument();

    // Sort dropdown
    fireEvent.click(screen.getByRole('button', { name: 'Sort events' }));
    fireEvent.click(screen.getByRole('option', { name: 'SORT: PRICE HIGH → LOW' }).querySelector('button')!);

    // Remove active chip
    fireEvent.click(screen.getByText(/NAME: Neon/i));

    // Invalid minPrice > maxPrice check
    fireEvent.change(screen.getByPlaceholderText('0'), { target: { value: '200' } });
    fireEvent.change(screen.getByPlaceholderText('500'), { target: { value: '50' } });
    fireEvent.click(screen.getByText('APPLY FILTERS →'));
    await waitFor(() =>
      expect(screen.getByText('Minimum price cannot exceed maximum price.')).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByText('RESET ALL'));
    await waitFor(() => expect(screen.getByText('2 MATCHING EVENTS')).toBeInTheDocument());
  });
});
