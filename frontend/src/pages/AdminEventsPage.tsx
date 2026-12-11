import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../api/client';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  getUpcomingEvents,
  updateEvent,
} from '../api/events';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { CustomSelect, SelectOption } from '../components/CustomSelect';
import { Navbar } from '../components/Navbar';
import { useToast } from '../context/ToastContext';
import { Event } from '../types';
import { formatEventDateTime, getCategoryTheme } from '../utils/recommendations';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const ADMIN_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'concert', label: 'Concert', dotClass: 'bg-[#9B7BFF]' },
  { value: 'conference', label: 'Conference', dotClass: 'bg-[#E5A94C]' },
  { value: 'sports', label: 'Sports', dotClass: 'bg-[#56C2F0]' },
  { value: 'theatre', label: 'Theatre', dotClass: 'bg-rose-400' },
];

const EMPTY_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toLocalDatetimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const AdminEventsPage: React.FC = () => {
  const { showToast } = useToast();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState<Event | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [seatsError, setSeatsError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getUpcomingEvents();
      setEvents(data);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const stats = useMemo(() => {
    const totalSeats = events.reduce((acc, e) => acc + e.seatsAvailable, 0);
    const soldOut = events.filter((e) => e.seatsAvailable === 0).length;
    const avgPrice =
      events.length > 0
        ? Math.round(events.reduce((acc, e) => acc + e.ticketPrice, 0) / events.length)
        : 0;
    return { totalSeats, soldOut, avgPrice };
  }, [events]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (ev: Event) => {
    setEditingEvent(ev);
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTime: toLocalDatetimeInput(ev.dateTime),
      ticketPrice: String(ev.ticketPrice),
      seatsAvailable: String(ev.seatsAvailable),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const price = Number(form.ticketPrice);
    const seats = Number(form.seatsAvailable);
    if (!form.eventCode.trim() || !form.name.trim() || !form.venue.trim() || !form.dateTime) {
      setFormError('All event fields are required.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Ticket price must be 0 or higher.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setFormError('Seats available must be a whole number >= 0.');
      return;
    }

    setSubmitting(true);
    try {
      const isoDate = new Date(form.dateTime).toISOString();
      if (editingEvent) {
        const updated = await updateEvent(editingEvent.id, {
          eventCode: form.eventCode.trim(),
          name: form.name.trim(),
          venue: form.venue.trim(),
          category: form.category,
          dateTime: isoDate,
          ticketPrice: price,
          seatsAvailable: seats,
        });
        setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        showToast(`Updated ${updated.eventCode}`);
      } else {
        const created = await createEvent({
          eventCode: form.eventCode.trim(),
          name: form.name.trim(),
          venue: form.venue.trim(),
          category: form.category,
          dateTime: isoDate,
          ticketPrice: price,
          seatsAvailable: seats,
        });
        setEvents((prev) => [...prev, created]);
        showToast(`Created ${created.eventCode}`);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatsTarget) return;
    setSeatsError(null);

    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count < 1) {
      setSeatsError('Enter a whole number of at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await addSeatsToEvent(seatsTarget.id, count);
      setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      showToast(`Added ${count} seats to ${updated.name}`);
      setSeatsTarget(null);
    } catch (err) {
      setSeatsError(err instanceof ApiError ? err.message : 'Failed to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteEvent(deleteTarget.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      showToast(`Deleted ${deleteTarget.eventCode}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete event', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ArchitecturalShell rightTelemetry="ADMIN // OPERATIONS">
      <Navbar />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-8 flex-1">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <span className="font-mono-tech text-[11px] tracking-[0.2em] uppercase text-[#D4FF33]">
              ROLE-GUARDED OPERATIONS
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white">
              EVENT MANAGEMENT CONSOLE
            </h1>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3.5 shadow-[0_0_25px_rgba(212,255,51,0.22)] transition cursor-pointer"
          >
            + CREATE EVENT
          </button>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          <div className="rounded-2xl p-5 border border-white/15 glass-card">
            <span className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400">
              UPCOMING EVENTS
            </span>
            <div className="font-display text-3xl font-bold text-white mt-1">{events.length}</div>
          </div>
          <div className="rounded-2xl p-5 border border-white/15 glass-card">
            <span className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400">
              AVAILABLE SEATS
            </span>
            <div className="font-display text-3xl font-bold text-[#D4FF33] mt-1">
              {stats.totalSeats}
            </div>
          </div>
          <div className="rounded-2xl p-5 border border-white/15 glass-card">
            <span className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400">
              AVG TICKET PRICE
            </span>
            <div className="font-display text-3xl font-bold text-white mt-1">
              ${stats.avgPrice}
            </div>
          </div>
          <div className="rounded-2xl p-5 border border-white/15 glass-card">
            <span className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400">
              SOLD OUT
            </span>
            <div className="font-display text-3xl font-bold text-rose-400 mt-1">
              {stats.soldOut}
            </div>
          </div>
        </div>

        {/* Events Table */}
        <div className="rounded-2xl border border-white/15 glass-card overflow-x-auto">
          <table className="w-full text-left min-w-[760px]">
            <thead className="border-b border-white/10 bg-white/[0.03] font-mono-tech text-[11px] tracking-widest uppercase text-zinc-400">
              <tr>
                <th className="py-4 px-6">CODE</th>
                <th className="py-4 px-6">EVENT &amp; VENUE</th>
                <th className="py-4 px-6">CATEGORY</th>
                <th className="py-4 px-6">PRICE</th>
                <th className="py-4 px-6">SEATS LEFT</th>
                <th className="py-4 px-6 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-400 font-mono-tech text-xs">
                    LOADING EVENTS...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-400 font-mono-tech text-xs">
                    NO UPCOMING EVENTS YET. CLICK "+ CREATE EVENT" TO ADD ONE.
                  </td>
                </tr>
              ) : (
                events.map((ev) => {
                  const theme = getCategoryTheme(ev.category);
                  return (
                    <tr key={ev.id} className="hover:bg-white/[0.02]">
                      <td className="py-4 px-6 font-mono-tech text-xs text-zinc-400">
                        {ev.eventCode}
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-white">{ev.name}</div>
                        <div className="text-xs text-zinc-400">
                          {ev.venue} • {formatEventDateTime(ev.dateTime)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`font-mono-tech text-[10px] px-2.5 py-1 rounded-full ${theme.bg} ${theme.text}`}
                        >
                          {theme.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-mono-tech">${ev.ticketPrice}</td>
                      <td
                        className={`py-4 px-6 font-mono-tech ${
                          ev.seatsAvailable === 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {ev.seatsAvailable}
                      </td>
                      <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsTarget(ev);
                            setSeatsToAdd('25');
                            setSeatsError(null);
                          }}
                          className="font-mono-tech text-[11px] px-3 py-1.5 rounded-full border border-[#D4FF33]/40 text-[#D4FF33] hover:bg-[#D4FF33]/10 cursor-pointer"
                        >
                          + SEATS
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          className="font-mono-tech text-[11px] px-3 py-1.5 rounded-full border border-white/20 text-zinc-200 hover:border-white/40 cursor-pointer"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="font-mono-tech text-[11px] px-3 py-1.5 rounded-full border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          DELETE
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-5">
          <form
            onSubmit={handleSaveEvent}
            className="max-w-lg w-full rounded-3xl p-7 border border-white/20 glass-modal space-y-4"
          >
            <div>
              <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33]">
                {editingEvent ? 'EDIT EVENT' : 'NEW EVENT'}
              </span>
              <h2 className="font-display text-2xl font-bold text-white">
                {editingEvent ? `Update ${editingEvent.eventCode}` : 'Create Upcoming Event'}
              </h2>
            </div>

            {formError && (
              <div className="rounded-xl px-4 py-2.5 border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                  EVENT CODE
                </label>
                <input
                  type="text"
                  value={form.eventCode}
                  onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                  placeholder="EVT-101"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                  CATEGORY
                </label>
                <CustomSelect
                  ariaLabel="Event category"
                  value={form.category}
                  onChange={(val) => setForm({ ...form, category: val })}
                  options={ADMIN_CATEGORY_OPTIONS}
                />
              </div>
            </div>

            <div>
              <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                EVENT NAME
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Neon Nights Symphony"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>

            <div>
              <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                VENUE
              </label>
              <input
                type="text"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Grand Arena, Mumbai"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-3 sm:col-span-1">
                <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                  PRICE ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.ticketPrice}
                  onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                  SEATS
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.seatsAvailable}
                  onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                  DATE &amp; TIME
                </label>
                <input
                  type="datetime-local"
                  value={form.dateTime}
                  onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white [color-scheme:dark]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-full border border-white/25 text-zinc-200 font-mono-tech text-xs uppercase py-3"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold uppercase py-3 disabled:opacity-60"
              >
                {submitting ? 'SAVING...' : editingEvent ? 'SAVE CHANGES' : 'CREATE EVENT'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatsTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-5">
          <form
            onSubmit={handleAddSeats}
            className="max-w-sm w-full rounded-3xl p-7 border border-[#D4FF33]/35 glass-modal space-y-4"
          >
            <div>
              <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33]">
                CAPACITY EXPANSION
              </span>
              <h2 className="font-display text-2xl font-bold text-white mt-1">
                Add Seats — {seatsTarget.eventCode}
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Current available seats: {seatsTarget.seatsAvailable}
              </p>
            </div>

            {seatsError && (
              <div className="rounded-xl px-4 py-2 border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs">
                {seatsError}
              </div>
            )}

            <div>
              <label className="font-mono-tech text-[10px] uppercase text-zinc-400 block mb-1">
                SEATS TO ADD
              </label>
              <input
                type="number"
                min="1"
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSeatsTarget(null)}
                className="rounded-full border border-white/25 text-zinc-200 font-mono-tech text-xs uppercase py-3"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold uppercase py-3"
              >
                {submitting ? 'ADDING...' : 'ADD SEATS'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-5">
          <div className="max-w-sm w-full rounded-3xl p-7 border border-rose-500/35 glass-modal">
            <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-rose-400">
              CONFIRM DELETE
            </span>
            <h2 className="font-display text-2xl font-bold text-white mt-1 mb-2">
              Delete {deleteTarget.eventCode}?
            </h2>
            <p className="text-sm text-zinc-300 mb-6">
              This will permanently delete <strong>{deleteTarget.name}</strong> and cannot be
              undone.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-white/25 text-zinc-200 font-mono-tech text-xs uppercase py-3"
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteEvent}
                className="rounded-full bg-rose-500 text-white font-mono-tech text-xs font-bold uppercase py-3"
              >
                {submitting ? 'DELETING...' : 'DELETE'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ArchitecturalShell>
  );
};
