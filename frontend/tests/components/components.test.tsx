import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ArchitecturalShell } from '../../src/components/ArchitecturalShell';
import { CustomSelect } from '../../src/components/CustomSelect';
import { EventCard } from '../../src/components/EventCard';
import { Navbar } from '../../src/components/Navbar';
import { AdminRoute, ProtectedRoute } from '../../src/components/RouteGuards';
import { AuthProvider, useAuth } from '../../src/context/AuthContext';
import { ToastProvider, useToast } from '../../src/context/ToastContext';
import { Event } from '../../src/types';
import { savePendingPreferences } from '../../src/utils/storage';

const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();
const pastIso = new Date(Date.now() - 7 * 86400000).toISOString();

describe('EventCard', () => {
  const baseEvent: Event = {
    id: 1,
    eventCode: 'EVT-1',
    name: 'Neon Symphony',
    venue: 'Grand Arena',
    category: 'concert',
    dateTime: futureIso,
    ticketPrice: 85.5,
    seatsAvailable: 42,
  };

  it('renders available, filling fast, sold out, and started states properly', () => {
    const onBookmark = vi.fn();
    const onBook = vi.fn();

    const { rerender } = render(
      <EventCard
        event={baseEvent}
        isBookmarked={false}
        onToggleBookmark={onBookmark}
        onBook={onBook}
        matchReason="Matches concert"
      />,
    );

    expect(screen.getByText(/Neon Symphony/)).toBeInTheDocument();
    expect(screen.getByText(/42 SEATS LEFT/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Bookmark event'));
    expect(onBookmark).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByText('BOOK →'));
    expect(onBook).toHaveBeenCalledWith(1);

    // Filling fast + bookmarked
    rerender(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 5 }}
        isBookmarked={true}
        onToggleBookmark={onBookmark}
        onBook={onBook}
        matchReason="Filling fast"
      />,
    );
    expect(screen.getByText(/ONLY 5 LEFT/)).toBeInTheDocument();
    expect(screen.getByLabelText('Remove bookmark')).toBeInTheDocument();

    // Sold out disabled
    rerender(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        isBookmarked={false}
        onToggleBookmark={onBookmark}
        onBook={onBook}
      />,
    );
    expect(screen.getByRole('button', { name: 'SOLD OUT' })).toBeDisabled();

    // Started disabled
    rerender(
      <EventCard
        event={{ ...baseEvent, dateTime: pastIso }}
        isBookmarked={false}
        onToggleBookmark={onBookmark}
        onBook={onBook}
      />,
    );
    expect(screen.getByRole('button', { name: 'STARTED' })).toBeDisabled();
  });
});

describe('CustomSelect', () => {
  it('opens dropdown, selects option, and closes on Escape or outside click', () => {
    const onChange = vi.fn();
    render(
      <div>
        <div data-testid="outside">Outside</div>
        <CustomSelect
          value=""
          onChange={onChange}
          variant="pill"
          ariaLabel="Category filter"
          options={[
            { value: '', label: 'All Categories' },
            { value: 'concert', label: 'Concert', dotClass: 'bg-purple-400' },
          ]}
        />
      </div>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Category filter' }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: 'Concert' }).querySelector('button')!);
    expect(onChange).toHaveBeenCalledWith('concert');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Open and close with Escape
    fireEvent.click(screen.getByRole('button', { name: 'Category filter' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Open and close with outside click
    fireEvent.click(screen.getByRole('button', { name: 'Category filter' }));
    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

describe('AuthContext, ToastContext, Navbar, ArchitecturalShell & RouteGuards', () => {
  it('throws when useAuth or useToast are used outside providers', () => {
    const BadAuth = () => {
      useAuth();
      return null;
    };
    const BadToast = () => {
      useToast();
      return null;
    };
    expect(() => render(<BadAuth />)).toThrow('useAuth must be used inside AuthProvider');
    expect(() => render(<BadToast />)).toThrow('useToast must be used within ToastProvider');
  });

  it('merges pending prefs on login, handles malformed stored user, and auto-dismisses toasts', async () => {
    vi.useFakeTimers();
    localStorage.setItem('stagepass_user', '{broken');
    savePendingPreferences({
      categories: ['concert'],
      preferredVenue: '',
      timeHorizon: 'any',
      budgetTier: 'any',
      completedAt: new Date().toISOString(),
    });

    const Harness = () => {
      const { user, loginSuccess, logout, hasCompletedOnboarding } = useAuth();
      const { showToast } = useToast();
      return (
        <div>
          <span data-testid="user">{user?.email ?? 'none'}</span>
          <span data-testid="onboarded">{String(hasCompletedOnboarding)}</span>
          <button
            type="button"
            onClick={() => {
              loginSuccess({
                token: 'tok',
                user: { id: 10, name: 'Admin', email: 'admin@test.com', role: 'admin' },
              });
              showToast('Logged in', 'success');
              showToast('Err toast', 'error');
            }}
          >
            DoLogin
          </button>
          <button type="button" onClick={logout}>
            DoLogout
          </button>
        </div>
      );
    };

    render(
      <AuthProvider>
        <ToastProvider>
          <Harness />
        </ToastProvider>
      </AuthProvider>,
    );

    expect(screen.getByTestId('user')).toHaveTextContent('none');
    fireEvent.click(screen.getByText('DoLogin'));
    expect(screen.getByTestId('user')).toHaveTextContent('admin@test.com');
    expect(screen.getByTestId('onboarded')).toHaveTextContent('true');
    expect(screen.getByText('Logged in')).toBeInTheDocument();
    expect(screen.getByText('Err toast')).toBeInTheDocument();

    // Dismiss one toast manually and let the other auto-dismiss
    const dismissButtons = screen.getAllByLabelText('Dismiss notification');
    fireEvent.click(dismissButtons[0]);
    expect(screen.queryByText('Logged in')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByText('Err toast')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('DoLogout'));
    expect(screen.getByTestId('user')).toHaveTextContent('none');
    vi.useRealTimers();
  });

  it('renders Navbar, ArchitecturalShell, and enforces ProtectedRoute and AdminRoute', async () => {
    // 1. Unauthenticated -> redirects to /login
    const first = render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<div>Login Screen</div>} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <div>Admin Secret</div>
                  </AdminRoute>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    first.unmount();

    // 2. Authenticated standard user -> 403 on AdminRoute + ProtectedRoute allows access
    localStorage.setItem('stagepass_token', 'tok');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 2, name: 'Bob', email: 'bob@test.com', role: 'user' }),
    );

    const second = render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <div>Admin Secret</div>
                  </AdminRoute>
                }
              />
              <Route
                path="/discover"
                element={
                  <ProtectedRoute>
                    <ArchitecturalShell>
                      <Navbar bookmarkCount={2} />
                      <div>Discover OK</div>
                    </ArchitecturalShell>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Privileges Required')).toBeInTheDocument();
    fireEvent.click(screen.getByText('RETURN TO DISCOVER →'));
    await waitFor(() => expect(screen.getByText('Discover OK')).toBeInTheDocument());
    second.unmount();

    // Mobile drawer + navigation guard block
    const guardSpy = vi.fn(() => false);
    render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <Navbar onGuardNavigate={guardSpy} />
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText('Toggle navigation menu'));
    const mobileLogout = screen.getByText(/LOGOUT \(Bob\)/);
    fireEvent.click(mobileLogout);
    expect(guardSpy).toHaveBeenCalledWith('/');
    cleanup();
  });
});
