import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Download, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../api/bookings';
import { ApiError } from '../api/client';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Booking } from '../types';
import { formatEventDateTime, isEventStarted } from '../utils/recommendations';
import { getBookingReminder, getBookingSeats, getReminderCount } from '../utils/storage';
import { downloadTicketPass } from '../utils/ticketPass';

type BookingTab = 'upcoming' | 'archive';

export const MyBookingsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<BookingTab>('upcoming');

  const [confirmCancelTarget, setConfirmCancelTarget] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const upcomingBookings = useMemo(
    () =>
      bookings.filter((b) => {
        if (b.status !== 'confirmed') return false;
        if (b.event?.dateTime && isEventStarted(b.event.dateTime)) return false;
        return true;
      }),
    [bookings],
  );

  const archivedBookings = useMemo(
    () => bookings.filter((b) => !upcomingBookings.some((u) => u.id === b.id)),
    [bookings, upcomingBookings],
  );

  const displayed = tab === 'upcoming' ? upcomingBookings : archivedBookings;
  const activeReminders = user ? getReminderCount(user.id) : 0;

  const handleConfirmCancel = async () => {
    if (!confirmCancelTarget) return;
    const targetId = confirmCancelTarget.id;
    setCancellingId(targetId);
    try {
      const updated = await cancelBooking(targetId);
      setBookings((prev) =>
        prev.map((b) => (b.id === targetId ? { ...b, status: updated.status } : b)),
      );
      setConfirmCancelTarget(null);
      showToast('Booking cancelled and seats returned to pool');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to cancel booking',
        'error',
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <ArchitecturalShell rightTelemetry="WALLET // MY BOOKINGS">
      <Navbar />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Pass Wallet Rail */}
          <aside className="lg:col-span-3 rounded-3xl p-6 border border-white/15 glass-card space-y-5">
            <div>
              <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33]">
                PASS WALLET
              </span>
              <h2 className="font-display text-2xl font-bold text-white mt-1">Booking Summary</h2>
            </div>
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
              <span className="font-mono-tech text-[10px] text-zinc-500 block">
                UPCOMING PASSES
              </span>
              <span className="font-display text-3xl font-bold text-[#D4FF33]">
                {upcomingBookings.length}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
              <span className="font-mono-tech text-[10px] text-zinc-500 block">
                ACTIVE REMINDERS
              </span>
              <span className="font-display text-3xl font-bold text-white">{activeReminders}</span>
            </div>
            <div className="text-xs text-zinc-400 leading-relaxed pt-2 border-t border-white/10">
              Download your pass anytime or cancel confirmed bookings before the event starts.
            </div>
          </aside>

          {/* Right Bookings Stack */}
          <section className="lg:col-span-9">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white">
                MY BOOKINGS
              </h1>
              <div className="flex gap-1.5 p-1 rounded-full border border-white/15 bg-[#111115] font-mono-tech text-xs">
                <button
                  type="button"
                  onClick={() => setTab('upcoming')}
                  className={`px-4 py-1.5 rounded-full transition cursor-pointer ${
                    tab === 'upcoming' ? 'bg-[#D4FF33] text-black font-bold' : 'text-zinc-400'
                  }`}
                >
                  UPCOMING ({upcomingBookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('archive')}
                  className={`px-4 py-1.5 rounded-full transition cursor-pointer ${
                    tab === 'archive' ? 'bg-[#D4FF33] text-black font-bold' : 'text-zinc-400'
                  }`}
                >
                  PAST &amp; CANCELLED ({archivedBookings.length})
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl p-5 mb-6 border border-rose-500/40 bg-rose-500/10 flex items-center justify-between">
                <span className="text-sm text-rose-200">{error}</span>
                <button
                  type="button"
                  onClick={loadBookings}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 px-4 py-1.5 font-mono-tech text-xs text-rose-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> RETRY
                </button>
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 rounded-2xl border border-white/10 bg-[#111115]/70 animate-pulse"
                  />
                ))}
              </div>
            ) : displayed.length === 0 ? (
              <div className="rounded-3xl p-10 border border-white/10 glass-card text-center">
                <h2 className="font-display text-2xl font-bold text-white mb-2">
                  {tab === 'upcoming' ? 'No Upcoming Bookings' : 'No Past or Cancelled Bookings'}
                </h2>
                <p className="text-sm text-zinc-400 mb-6">
                  {tab === 'upcoming'
                    ? 'Ready for a live night out? Explore upcoming events and lock your seats.'
                    : 'Your past shows and cancelled passes will appear here.'}
                </p>
                {tab === 'upcoming' && (
                  <Link
                    to="/discover"
                    className="inline-block rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3"
                  >
                    DISCOVER EVENTS →
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {displayed.map((booking) => {
                  const seats = user ? getBookingSeats(user.id, booking.id) : [];
                  const hasReminder = user ? getBookingReminder(user.id, booking.id) : false;
                  const eventName = booking.event?.name ?? `Event #${booking.eventId}`;
                  const eventCode = booking.event?.eventCode ?? `EVT-${booking.eventId}`;
                  const venue = booking.event?.venue ?? 'Venue';
                  const dateTime = booking.event?.dateTime ?? booking.bookedAt;
                  const canCancel =
                    booking.status === 'confirmed' &&
                    (!booking.event?.dateTime || !isEventStarted(booking.event.dateTime));

                  return (
                    <article
                      key={booking.id}
                      className={`rounded-2xl p-6 border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        booking.status === 'cancelled'
                          ? 'border-white/10 bg-[#111115]/60 opacity-65'
                          : 'border-white/15 glass-card'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5 mb-2">
                          <span
                            className={`font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full border ${
                              booking.status === 'confirmed'
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            }`}
                          >
                            ● {booking.status.toUpperCase()}
                          </span>
                          {hasReminder && booking.status === 'confirmed' && (
                            <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full bg-[#D4FF33]/10 text-[#D4FF33] border border-[#D4FF33]/30">
                              <Bell className="w-3 h-3" /> REMINDER ON
                            </span>
                          )}
                          <span className="font-mono-tech text-xs text-zinc-500">
                            #BK-{String(booking.id).padStart(4, '0')} • {eventCode}
                          </span>
                        </div>

                        <h3 className="font-display text-2xl font-bold text-white mb-1">
                          {eventName}
                        </h3>
                        <p className="font-mono-tech text-xs text-zinc-400">
                          {venue} • {formatEventDateTime(dateTime)} •{' '}
                          {seats.length > 0
                            ? `SEATS: ${seats.join(', ')} (${booking.tickets} TICKET${booking.tickets > 1 ? 'S' : ''})`
                            : `${booking.tickets} TICKET${booking.tickets > 1 ? 'S' : ''}`}{' '}
                          • ${booking.totalPrice.toFixed(2)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        {booking.status === 'confirmed' && user && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadTicketPass({
                                booking,
                                eventName,
                                eventCode,
                                venue,
                                dateTime,
                                seats,
                                holderName: user.name,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 hover:border-white/45 text-white font-mono-tech text-xs tracking-wider uppercase px-5 py-2.5 transition cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" /> TICKET
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            disabled={cancellingId === booking.id}
                            onClick={() => setConfirmCancelTarget(booking)}
                            className="rounded-full border border-rose-500/40 hover:bg-rose-500/10 text-rose-400 font-mono-tech text-xs tracking-wider uppercase px-5 py-2.5 transition cursor-pointer disabled:opacity-50"
                          >
                            {cancellingId === booking.id ? 'CANCELLING...' : 'CANCEL BOOKING'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Cancel Confirmation Dialog */}
      {confirmCancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-5">
          <div className="max-w-md w-full rounded-3xl p-7 border border-rose-500/35 glass-modal">
            <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-rose-400">
              CONFIRM CANCELLATION
            </span>
            <h2 className="font-display text-2xl font-bold text-white mt-1 mb-2">
              Cancel This Booking?
            </h2>
            <p className="text-sm text-zinc-300 mb-6">
              Cancel {confirmCancelTarget.tickets} ticket
              {confirmCancelTarget.tickets > 1 ? 's' : ''} for{' '}
              <strong>{confirmCancelTarget.event?.name ?? `Event #${confirmCancelTarget.eventId}`}</strong>
              ? Your seats will be released back to the pool. This action cannot be undone.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmCancelTarget(null)}
                className="rounded-full border border-white/25 text-zinc-200 font-mono-tech text-xs uppercase py-3"
              >
                KEEP PASS
              </button>
              <button
                type="button"
                disabled={cancellingId !== null}
                onClick={handleConfirmCancel}
                className="rounded-full bg-rose-500 hover:bg-rose-400 text-white font-mono-tech text-xs font-bold uppercase py-3"
              >
                {cancellingId !== null ? 'CANCELLING...' : 'YES, CANCEL'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ArchitecturalShell>
  );
};
