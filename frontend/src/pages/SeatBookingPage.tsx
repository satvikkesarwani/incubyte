import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarPlus, Check, Download, RefreshCw, ZoomIn, ZoomOut } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { bookTickets } from '../api/bookings';
import { ApiError } from '../api/client';
import { getEventById } from '../api/events';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Booking, Event } from '../types';
import { formatEventDateTime, getCategoryTheme, isEventStarted } from '../utils/recommendations';
import {
  getOrUpdateArenaCapacity,
  saveBookingReminder,
  saveBookingSeats,
} from '../utils/storage';
import { downloadCalendarReminder, downloadTicketPass } from '../utils/ticketPass';

interface SeatCell {
  id: string;
  row: string;
  num: number;
  occupied: boolean;
}

const SEATS_PER_ROW = 10;

function rowLabel(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (index < letters.length) return letters[index];
  return `R${index + 1}`;
}

function buildSeatRows(event: Event): SeatCell[][] {
  const capacity = getOrUpdateArenaCapacity(event.id, event.seatsAvailable);
  const totalRows = Math.max(4, Math.ceil(capacity / SEATS_PER_ROW));
  const totalSeats = totalRows * SEATS_PER_ROW;
  const occupiedTarget = Math.max(0, totalSeats - event.seatsAvailable);

  const allSeats: SeatCell[] = [];
  for (let r = 0; r < totalRows; r++) {
    const rName = rowLabel(r);
    for (let n = 1; n <= SEATS_PER_ROW; n++) {
      allSeats.push({
        id: `${rName}${n}`,
        row: rName,
        num: n,
        occupied: false,
      });
    }
  }

  // Deterministic pseudo-random permutation so occupied seats remain stable
  const indices = allSeats.map((_, i) => i);
  let seed = event.id * 2654435761 + 1013904223;
  for (let i = indices.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  for (let k = 0; k < Math.min(occupiedTarget, allSeats.length); k++) {
    allSeats[indices[k]].occupied = true;
  }

  const rows: SeatCell[][] = [];
  for (let r = 0; r < totalRows; r++) {
    rows.push(allSeats.slice(r * SEATS_PER_ROW, (r + 1) * SEATS_PER_ROW));
  }
  return rows;
}

export const SeatBookingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const eventId = Number(id);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inlineAlert, setInlineAlert] = useState<string | null>(null);

  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [autoPickCount, setAutoPickCount] = useState(2);
  const [zoom, setZoom] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Leave guard modal state
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState<string | null>(null);

  // Persistent confirmation modal state
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [confirmedSeats, setConfirmedSeats] = useState<string[]>([]);
  const [wantsReminder, setWantsReminder] = useState(true);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [ticketDownloaded, setTicketDownloaded] = useState(false);

  const fetchEvent = useCallback(async () => {
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setLoadError('Invalid event identifier.');
      setLoading(false);
      return;
    }

    try {
      const data = await getEventById(eventId);
      setEvent(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load event details.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  // Refresh seats when tab regains focus
  useEffect(() => {
    const onFocus = () => {
      if (!confirmedBooking) {
        fetchEvent();
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchEvent, confirmedBooking]);

  // Warn user before closing/refreshing tab with unsaved seat selections
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (selectedSeats.length > 0 && !confirmedBooking) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [selectedSeats.length, confirmedBooking]);

  const seatRows = useMemo(() => (event ? buildSeatRows(event) : []), [event]);

  const toggleSeat = (seat: SeatCell) => {
    if (seat.occupied || !event || isEventStarted(event.dateTime) || event.seatsAvailable <= 0) {
      return;
    }
    setInlineAlert(null);
    setSelectedSeats((prev) =>
      prev.includes(seat.id) ? prev.filter((s) => s !== seat.id) : [...prev, seat.id],
    );
  };

  const applyAutoPick = (targetCount: number) => {
    if (!event || event.seatsAvailable <= 0) return;
    const clamped = Math.max(1, Math.min(targetCount, event.seatsAvailable));
    setAutoPickCount(clamped);

    // Try to find `clamped` contiguous available seats in a single row first
    for (const row of seatRows) {
      let streak: string[] = [];
      for (const seat of row) {
        if (!seat.occupied) {
          streak.push(seat.id);
          if (streak.length === clamped) {
            setSelectedSeats(streak);
            setInlineAlert(null);
            return;
          }
        } else {
          streak = [];
        }
      }
    }

    // Fallback: pick first `clamped` available seats across rows
    const fallback = seatRows
      .flat()
      .filter((s) => !s.occupied)
      .slice(0, clamped)
      .map((s) => s.id);
    setSelectedSeats(fallback);
    setInlineAlert(null);
  };

  const handleGuardNavigate = (target: string): boolean => {
    if (selectedSeats.length > 0 && !confirmedBooking) {
      setPendingLeaveTarget(target);
      return false;
    }
    return true;
  };

  const handleConfirmBooking = async () => {
    if (!event || !user || selectedSeats.length === 0) return;
    if (isEventStarted(event.dateTime)) {
      setInlineAlert('This event has already started — booking is closed.');
      return;
    }

    setSubmitting(true);
    setInlineAlert(null);
    try {
      const booking = await bookTickets(event.id, selectedSeats.length);
      saveBookingSeats(user.id, booking.id, selectedSeats);
      setConfirmedBooking(booking);
      setConfirmedSeats(selectedSeats);
      setSelectedSeats([]);
      setPrefsSaved(false);
      setTicketDownloaded(false);
      await fetchEvent();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Booking failed. Please try again.';
      setInlineAlert(message);
      setSelectedSeats([]);
      await fetchEvent();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReminderPrefs = () => {
    if (!user || !confirmedBooking) return;
    saveBookingReminder(user.id, confirmedBooking.id, wantsReminder);
    setPrefsSaved(true);
    showToast(wantsReminder ? 'Event reminder preference saved' : 'Reminder disabled');
  };

  const handleDownloadTicket = () => {
    if (!event || !user || !confirmedBooking) return;
    downloadTicketPass({
      booking: confirmedBooking,
      eventName: event.name,
      eventCode: event.eventCode,
      venue: event.venue,
      dateTime: event.dateTime,
      seats: confirmedSeats,
      holderName: user.name,
    });
    setTicketDownloaded(true);
    showToast('Ticket pass downloaded (modal remains open)');
  };

  const theme = event ? getCategoryTheme(event.category) : null;
  const started = event ? isEventStarted(event.dateTime) : false;
  const soldOut = event ? event.seatsAvailable <= 0 : false;
  const totalAmount = event ? event.ticketPrice * selectedSeats.length : 0;

  return (
    <ArchitecturalShell rightTelemetry="STADIUM // SEAT MAP">
      <Navbar onGuardNavigate={handleGuardNavigate} />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-6 flex-1">
        {loading && (
          <div className="h-96 rounded-3xl border border-white/10 bg-[#111115]/70 animate-pulse" />
        )}

        {!loading && (loadError || !event) && (
          <div className="max-w-lg mx-auto my-12 rounded-3xl p-8 border border-white/15 glass-card text-center">
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              Event Unavailable
            </h1>
            <p className="text-sm text-zinc-400 mb-6">{loadError || 'Event not found.'}</p>
            <button
              type="button"
              onClick={() => navigate('/discover')}
              className="rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3"
            >
              RETURN TO DISCOVER →
            </button>
          </div>
        )}

        {!loading && event && theme && (
          <>
            {/* Top Event & Controls Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-white/10">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (handleGuardNavigate('/discover')) navigate('/discover');
                  }}
                  className="font-mono-tech text-xs tracking-wider uppercase px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-zinc-200 hover:border-white/35 transition"
                >
                  ← LEAVE BOOKING
                </button>
                <div>
                  <span
                    className={`font-mono-tech text-[10px] tracking-[0.18em] uppercase ${theme.text}`}
                  >
                    {theme.label} • {event.eventCode} • {formatEventDateTime(event.dateTime)}
                  </span>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {event.name} — {event.venue}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!soldOut && !started && (
                  <div className="flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/15 bg-[#111115] font-mono-tech text-xs">
                    <span className="text-zinc-400">AUTO-PICK:</span>
                    <button
                      type="button"
                      onClick={() => applyAutoPick(Math.max(1, autoPickCount - 1))}
                      className="px-1.5 text-zinc-300 hover:text-white"
                      aria-label="Decrease auto-pick count"
                    >
                      −
                    </button>
                    <span className="text-[#D4FF33] font-bold w-4 text-center">{autoPickCount}</span>
                    <button
                      type="button"
                      onClick={() => applyAutoPick(autoPickCount + 1)}
                      className="px-1.5 text-zinc-300 hover:text-white"
                      aria-label="Increase auto-pick count"
                    >
                      +
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1 px-3 py-2 rounded-full border border-white/15 bg-[#111115] font-mono-tech text-xs text-zinc-300">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                    className="p-0.5 hover:text-white"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="px-2 text-zinc-400 hover:text-white"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                    className="p-0.5 hover:text-white"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={fetchEvent}
                  className="p-2 rounded-full border border-white/15 bg-[#111115] text-zinc-400 hover:text-white"
                  aria-label="Refresh seat availability"
                  title="Refresh live seats"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {inlineAlert && (
              <div
                role="alert"
                className="rounded-2xl px-5 py-3.5 mb-6 border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs font-medium"
              >
                {inlineAlert}
              </div>
            )}

            {(soldOut || started) && !confirmedBooking ? (
              <div className="rounded-3xl p-10 border border-rose-500/30 glass-card text-center max-w-xl mx-auto my-8">
                <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-rose-400">
                  {started ? 'EVENT STARTED' : 'HOUSE FULL'}
                </span>
                <h2 className="font-display text-3xl font-bold text-white mt-2 mb-2">
                  {started ? 'Booking Window Closed' : 'All Seats Are Sold Out'}
                </h2>
                <p className="text-sm text-zinc-400 mb-6">
                  {started
                    ? 'This event has already started and can no longer be booked.'
                    : 'There are currently 0 seats available. Check back later in case seats open up.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/discover')}
                  className="rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3"
                >
                  BROWSE SIMILAR EVENTS →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left/Center 3D Perspective Stadium Arena */}
                <section className="lg:col-span-8 rounded-3xl p-5 sm:p-7 border border-white/15 glass-card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-center gap-6 mb-6 font-mono-tech text-[11px] tracking-wider uppercase text-zinc-400">
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded border border-white/30 bg-[#14141A]" />
                      AVAILABLE ({event.seatsAvailable})
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded bg-[#D4FF33] shadow-[0_0_12px_rgba(212,255,51,0.6)]" />
                      SELECTED ({selectedSeats.length})
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded bg-white/5 border border-white/10 text-[9px] flex items-center justify-center text-zinc-600">
                        ×
                      </span>
                      OCCUPIED
                    </div>
                  </div>

                  {/* 3D Curved Stage */}
                  <div className="relative max-w-xl mx-auto mb-8 text-center" style={{ perspective: '700px' }}>
                    <div
                      className="h-12 rounded-t-[100%] border-t-2 border-[#D4FF33]/90 bg-gradient-to-b from-[#D4FF33]/25 to-transparent flex items-center justify-center"
                      style={{ transform: 'rotateX(22deg)' }}
                    >
                      <span className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.3em] uppercase text-[#D4FF33] font-bold">
                        MAIN STAGE — EYES THIS WAY
                      </span>
                    </div>
                  </div>

                  {/* Scrollable & Zoomable Seat Grid */}
                  <div className="overflow-x-auto pb-2">
                    <div
                      className="space-y-2.5 min-w-[460px] origin-top transition-transform"
                      style={{ transform: `scale(${zoom})` }}
                    >
                      {seatRows.map((row) => (
                        <div key={row[0].row} className="flex items-center justify-center gap-2">
                          <span className="w-6 font-mono-tech text-xs text-zinc-500 font-bold text-right pr-1">
                            {row[0].row}
                          </span>
                          {row.map((seat, idx) => {
                            const isSelected = selectedSeats.includes(seat.id);
                            return (
                              <React.Fragment key={seat.id}>
                                {idx === 5 && <div className="w-6 sm:w-8" aria-hidden="true" />}
                                <button
                                  type="button"
                                  disabled={seat.occupied}
                                  onClick={() => toggleSeat(seat)}
                                  title={
                                    seat.occupied
                                      ? `${seat.id} — Occupied`
                                      : `Row ${seat.row} • Seat ${seat.num} • $${event.ticketPrice}`
                                  }
                                  aria-label={`Seat ${seat.id} ${seat.occupied ? 'occupied' : isSelected ? 'selected' : 'available'}`}
                                  className={
                                    isSelected
                                      ? 'w-9 h-8 rounded-lg bg-[#D4FF33] text-black font-mono-tech text-xs font-bold flex items-center justify-center shadow-[0_0_15px_rgba(212,255,51,0.5)] cursor-pointer transition'
                                      : seat.occupied
                                      ? 'w-9 h-8 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-600 font-mono-tech text-xs flex items-center justify-center cursor-not-allowed'
                                      : 'w-9 h-8 rounded-lg bg-[#16161D] border border-white/20 hover:border-[#D4FF33]/70 text-zinc-300 font-mono-tech text-xs flex items-center justify-center cursor-pointer transition'
                                  }
                                >
                                  {seat.occupied ? '×' : seat.num}
                                </button>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Right Live Order Summary Panel */}
                <aside className="lg:col-span-4 rounded-3xl p-6 border border-white/15 glass-card lg:sticky lg:top-6">
                  <div className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33] mb-1">
                    ORDER SUMMARY
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white mb-4">
                    Your Seat Selection
                  </h2>

                  <div className="rounded-2xl p-4 bg-black/50 border border-white/10 mb-5">
                    <div className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-500 mb-2">
                      SELECTED SEATS ({selectedSeats.length})
                    </div>
                    {selectedSeats.length === 0 ? (
                      <p className="text-xs text-zinc-400">
                        Click seats on the arena map or use Auto-Pick above.
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {selectedSeats.map((seatId) => (
                            <span
                              key={seatId}
                              className="font-mono-tech text-xs font-bold px-3 py-1 rounded-full bg-[#D4FF33] text-black"
                            >
                              {seatId}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedSeats([])}
                          className="font-mono-tech text-[10px] text-zinc-400 hover:text-white underline"
                        >
                          CLEAR SELECTION
                        </button>
                      </>
                    )}
                  </div>

                  <div className="space-y-2.5 text-sm border-t border-white/10 pt-4 mb-6">
                    <div className="flex justify-between text-zinc-400">
                      <span>
                        Ticket Price (× {selectedSeats.length})
                      </span>
                      <span className="font-mono-tech text-white">${totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Arena Fee</span>
                      <span className="font-mono-tech text-emerald-400">$0.00</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-white pt-2 border-t border-white/10">
                      <span>Total</span>
                      <span className="font-display text-2xl text-[#D4FF33]">
                        ${totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={selectedSeats.length === 0 || submitting}
                    onClick={handleConfirmBooking}
                    className="w-full rounded-full bg-[#D4FF33] hover:bg-[#c5f022] disabled:bg-white/5 disabled:text-zinc-500 disabled:border disabled:border-white/10 text-black font-mono-tech text-xs font-bold tracking-[0.16em] uppercase py-4 shadow-[0_0_35px_rgba(212,255,51,0.25)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed mb-3"
                  >
                    {submitting
                      ? 'LOCKING SEATS...'
                      : selectedSeats.length === 0
                      ? 'SELECT AT LEAST 1 SEAT'
                      : `CONFIRM & BOOK $${totalAmount.toFixed(2)} →`}
                  </button>
                  <p className="font-mono-tech text-[10px] text-center text-zinc-500">
                    Seats lock immediately upon confirmation.
                  </p>
                </aside>
              </div>
            )}
          </>
        )}
      </main>

      {/* Leave Seat Selection Guard Modal */}
      {pendingLeaveTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-5">
          <div className="max-w-md w-full rounded-3xl p-7 border border-white/20 glass-modal">
            <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-amber-400">
              UNSAVED SELECTION
            </span>
            <h2 className="font-display text-2xl font-bold text-white mt-1 mb-2">
              Leave Seat Selection?
            </h2>
            <p className="text-sm text-zinc-300 mb-6">
              You have {selectedSeats.length} seat{selectedSeats.length > 1 ? 's' : ''} selected (
              {selectedSeats.join(', ')}). Seats are not reserved until you confirm your booking.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPendingLeaveTarget(null)}
                className="rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold uppercase py-3"
              >
                STAY &amp; FINISH
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = pendingLeaveTarget;
                  setPendingLeaveTarget(null);
                  setSelectedSeats([]);
                  navigate(dest);
                }}
                className="rounded-full border border-white/25 text-zinc-200 font-mono-tech text-xs uppercase py-3"
              >
                LEAVE PAGE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Frosted Glassmorphic Confirmation Modal OVER the Live Seat Map */}
      {confirmedBooking && event && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-md flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-confirmed-title"
        >
          <div className="relative max-w-lg w-full rounded-3xl p-7 sm:p-8 border border-white/25 glass-modal overflow-hidden">
            <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#D4FF33]/20 blur-3xl" />

            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#D4FF33] text-black flex items-center justify-center font-bold shadow-[0_0_25px_rgba(212,255,51,0.45)]">
                  <Check className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33] block">
                    BOOKING CONFIRMED
                  </span>
                  <h2 id="booking-confirmed-title" className="font-display text-2xl font-bold text-white">
                    Your Seats Are Locked!
                  </h2>
                </div>
              </div>
              <span className="font-mono-tech text-xs px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white">
                #BK-{String(confirmedBooking.id).padStart(4, '0')}
              </span>
            </div>

            {/* Ticket Stub */}
            <div className="rounded-2xl p-5 bg-black/45 border border-white/15 mb-5 relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className={`font-mono-tech text-[10px] tracking-[0.16em] uppercase ${theme?.text}`}>
                  {theme?.label} • {event.eventCode}
                </span>
                <span className="font-mono-tech text-[10px] text-emerald-400">● CONFIRMED</span>
              </div>
              <div className="font-display text-xl font-bold text-white mb-1">{event.name}</div>
              <div className="text-xs text-zinc-300 mb-4">
                {event.venue} • {formatEventDateTime(event.dateTime)}
              </div>
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-dashed border-white/20 font-mono-tech">
                <div>
                  <span className="text-[9px] text-zinc-400 block">SEATS</span>
                  <span className="text-sm font-bold text-[#D4FF33]">
                    {confirmedSeats.join(', ')}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-zinc-400 block">TICKETS</span>
                  <span className="text-sm font-bold text-white">{confirmedBooking.tickets}</span>
                </div>
                <div>
                  <span className="text-[9px] text-zinc-400 block">TOTAL PAID</span>
                  <span className="text-sm font-bold text-white">
                    ${confirmedBooking.totalPrice.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Reminder Checkbox + Small Save Preferences Button */}
            <div className="rounded-2xl p-4 bg-white/[0.06] border border-white/15 mb-6 relative z-10 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantsReminder}
                    onChange={(e) => {
                      setWantsReminder(e.target.checked);
                      setPrefsSaved(false);
                    }}
                    className="accent-[#D4FF33] w-4 h-4 rounded"
                  />
                  <div>
                    <span className="text-sm font-medium text-white block">
                      Add a reminder for this event
                    </span>
                    <span className="font-mono-tech text-[10px] text-zinc-300">
                      {wantsReminder ? 'YES • REMIND ME BEFORE SHOWTIME' : 'NO REMINDER'}
                    </span>
                  </div>
                </label>

                <button
                  type="button"
                  onClick={handleSaveReminderPrefs}
                  className="font-mono-tech text-[10px] tracking-[0.14em] uppercase px-3.5 py-2 rounded-full border border-[#D4FF33]/60 text-[#D4FF33] bg-[#D4FF33]/15 hover:bg-[#D4FF33]/25 whitespace-nowrap transition cursor-pointer"
                >
                  {prefsSaved ? 'SAVED ✓' : 'SAVE PREFERENCES'}
                </button>
              </div>

              {prefsSaved && wantsReminder && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCalendarReminder({
                      bookingId: confirmedBooking.id,
                      eventName: event.name,
                      venue: event.venue,
                      dateTime: event.dateTime,
                      seats: confirmedSeats,
                    })
                  }
                  className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] tracking-wider uppercase text-[#D4FF33] hover:underline"
                >
                  <CalendarPlus className="w-3.5 h-3.5" /> ADD TO CALENDAR (.ICS)
                </button>
              )}
            </div>

            {/* Two Primary Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-10">
              <button
                type="button"
                onClick={handleDownloadTicket}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 hover:bg-white/15 text-white font-mono-tech text-xs font-bold tracking-[0.14em] uppercase py-3.5 px-4 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {ticketDownloaded ? 'DOWNLOADED ✓' : 'DOWNLOAD TICKET'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase py-3.5 px-4 shadow-[0_0_25px_rgba(212,255,51,0.3)] transition cursor-pointer"
              >
                RETURN TO HOME PAGE →
              </button>
            </div>
            <p className="text-center font-mono-tech text-[10px] text-zinc-300/80 mt-3 relative z-10">
              Popup stays open after download so you never lose your pass.
            </p>
          </div>
        </div>
      )}
    </ArchitecturalShell>
  );
};
