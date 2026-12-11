import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { searchEvents } from '../api/events';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { CustomSelect, SelectOption } from '../components/CustomSelect';
import { EventCard } from '../components/EventCard';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Event } from '../types';
import { isEventStarted } from '../utils/recommendations';
import { getBookmarkedEventIds, recordSearchSignal, toggleBookmarkId } from '../utils/storage';

type SortOrder = 'soonest' | 'price_asc' | 'price_desc' | 'seats_desc';

const CATEGORY_OPTIONS: SelectOption[] = [
  { value: '', label: 'All Categories' },
  { value: 'concert', label: 'Concert', dotClass: 'bg-[#9B7BFF]' },
  { value: 'conference', label: 'Conference', dotClass: 'bg-[#E5A94C]' },
  { value: 'sports', label: 'Sports', dotClass: 'bg-[#56C2F0]' },
  { value: 'theatre', label: 'Theatre', dotClass: 'bg-rose-400' },
];

const SORT_OPTIONS: SelectOption[] = [
  { value: 'soonest', label: 'SORT: SOONEST FIRST' },
  { value: 'price_asc', label: 'SORT: PRICE LOW → HIGH' },
  { value: 'price_desc', label: 'SORT: PRICE HIGH → LOW' },
  { value: 'seats_desc', label: 'SORT: MOST SEATS' },
];

export const EventsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(searchParams.get('name') ?? '');
  const [venue, setVenue] = useState(searchParams.get('venue') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') ?? '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') ?? '');
  const [hideSoldOut, setHideSoldOut] = useState(false);
  const [sortBy, setSortBy] = useState<SortOrder>('soonest');

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [bookmarkIds, setBookmarkIds] = useState<number[]>(() =>
    user ? getBookmarkedEventIds(user.id) : [],
  );

  const fetchFiltered = useCallback(
    async (params: URLSearchParams) => {
      setLoading(true);
      setFilterError(null);
      try {
        const min = params.get('minPrice');
        const max = params.get('maxPrice');
        const start = params.get('startDate');
        const end = params.get('endDate');

        if (min && max && Number(min) > Number(max)) {
          setFilterError('Minimum price cannot exceed maximum price.');
          setLoading(false);
          return;
        }
        if (start && end && start > end) {
          setFilterError('Start date cannot be after end date.');
          setLoading(false);
          return;
        }

        const results = await searchEvents({
          name: params.get('name') || undefined,
          venue: params.get('venue') || undefined,
          category: params.get('category') || undefined,
          minPrice: min ? Number(min) : undefined,
          maxPrice: max ? Number(max) : undefined,
          startDate: start ? new Date(start).toISOString() : undefined,
          endDate: end ? new Date(`${end}T23:59:59`).toISOString() : undefined,
        });
        setEvents(results);
      } catch (err) {
        setFilterError(err instanceof ApiError ? err.message : 'Failed to search events.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchFiltered(searchParams);
  }, [searchParams, fetchFiltered]);

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    const next = new URLSearchParams();
    if (name.trim()) {
      next.set('name', name.trim());
      if (user) recordSearchSignal(user.id, name.trim());
    }
    if (venue.trim()) {
      next.set('venue', venue.trim());
      if (user) recordSearchSignal(user.id, venue.trim());
    }
    if (category) {
      next.set('category', category);
      if (user) recordSearchSignal(user.id, category);
    }
    if (minPrice.trim()) next.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) next.set('maxPrice', maxPrice.trim());
    if (startDate) next.set('startDate', startDate);
    if (endDate) next.set('endDate', endDate);
    setSearchParams(next);
  };

  const resetAll = () => {
    setName('');
    setVenue('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
    setHideSoldOut(false);
    setSearchParams(new URLSearchParams());
  };

  const removeParam = (key: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete(key);
    if (key === 'name') setName('');
    if (key === 'venue') setVenue('');
    if (key === 'category') setCategory('');
    if (key === 'minPrice') setMinPrice('');
    if (key === 'maxPrice') setMaxPrice('');
    if (key === 'startDate') setStartDate('');
    if (key === 'endDate') setEndDate('');
    setSearchParams(next);
  };

  const visibleEvents = useMemo(() => {
    const list = events.filter((ev) => {
      if (isEventStarted(ev.dateTime)) return false;
      if (hideSoldOut && ev.seatsAvailable <= 0) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.ticketPrice - b.ticketPrice;
      if (sortBy === 'price_desc') return b.ticketPrice - a.ticketPrice;
      if (sortBy === 'seats_desc') return b.seatsAvailable - a.seatsAvailable;
      return new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
    });
  }, [events, hideSoldOut, sortBy]);

  const activeChips = Array.from(searchParams.entries());

  const handleToggleBookmark = (eventId: number) => {
    if (!user) return;
    const next = toggleBookmarkId(user.id, eventId);
    setBookmarkIds(next);
    showToast(next.includes(eventId) ? 'Pinned to Bookmarked Events' : 'Removed from Bookmarks');
  };

  return (
    <ArchitecturalShell rightTelemetry="CATALOG // SEARCH & FILTER">
      <Navbar bookmarkCount={bookmarkIds.length} />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sidebar Filter Rail */}
          <aside className="lg:col-span-3 rounded-3xl p-6 border border-white/15 glass-card">
            <div className="flex items-center justify-between mb-5">
              <span className="font-mono-tech text-xs tracking-[0.18em] uppercase text-[#D4FF33]">
                FILTERS
              </span>
              <button
                type="button"
                onClick={resetAll}
                className="font-mono-tech text-[10px] text-zinc-400 hover:text-white underline"
              >
                RESET ALL
              </button>
            </div>

            <form onSubmit={applyFilters} className="space-y-4">
              <div>
                <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                  EVENT NAME
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Concert, Summit..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
                />
              </div>

              <div>
                <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                  VENUE / CITY
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Arena, Stadium..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-category"
                  className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5"
                >
                  CATEGORY
                </label>
                <CustomSelect
                  id="filter-category"
                  ariaLabel="Filter by category"
                  value={category}
                  onChange={setCategory}
                  options={CATEGORY_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                    MIN $
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4FF33]"
                  />
                </div>
                <div>
                  <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                    MAX $
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="500"
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4FF33]"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                  FROM DATE
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-zinc-300 [color-scheme:dark] focus:outline-none focus:border-[#D4FF33]"
                />
              </div>

              <div>
                <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                  TO DATE
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-zinc-300 [color-scheme:dark] focus:outline-none focus:border-[#D4FF33]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={hideSoldOut}
                  onChange={(e) => setHideSoldOut(e.target.checked)}
                  className="accent-[#D4FF33] w-4 h-4 rounded"
                />
                Hide sold-out events
              </label>

              <button
                type="submit"
                className="w-full rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase py-3 transition cursor-pointer"
              >
                APPLY FILTERS →
              </button>
            </form>
          </aside>

          {/* Right Results Grid */}
          <section className="lg:col-span-9">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
              <div>
                <span className="font-mono-tech text-[11px] tracking-[0.2em] uppercase text-zinc-500">
                  FULL UPCOMING CATALOG
                </span>
                <h1 className="font-display text-3xl font-bold uppercase text-white">
                  {loading ? 'SEARCHING...' : `${visibleEvents.length} MATCHING EVENT${visibleEvents.length === 1 ? '' : 'S'}`}
                </h1>
              </div>

              <CustomSelect
                ariaLabel="Sort events"
                variant="pill"
                value={sortBy}
                onChange={(val) => setSortBy(val as SortOrder)}
                options={SORT_OPTIONS}
              />
            </div>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {activeChips.map(([k, v]) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => removeParam(k)}
                    className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-3 py-1 rounded-full bg-[#D4FF33]/15 text-[#D4FF33] border border-[#D4FF33]/35 hover:bg-[#D4FF33]/25 transition"
                  >
                    {k.toUpperCase()}: {v}
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            {filterError && (
              <div className="rounded-2xl p-4 mb-6 border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-medium">
                {filterError}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-56 rounded-2xl border border-white/10 bg-[#111115]/70 animate-pulse"
                  />
                ))}
              </div>
            ) : visibleEvents.length === 0 ? (
              <div className="rounded-3xl p-10 border border-white/10 glass-card text-center">
                <h2 className="font-display text-2xl font-bold text-white mb-2">
                  No Events Match Your Filters
                </h2>
                <p className="text-sm text-zinc-400 mb-6">
                  Try widening your price range, clearing dates, or switching categories.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3"
                >
                  CLEAR ALL FILTERS
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {visibleEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isBookmarked={bookmarkIds.includes(event.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onBook={(id) => navigate(`/events/${id}/book`)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </ArchitecturalShell>
  );
};
