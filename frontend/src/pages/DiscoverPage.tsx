import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, RefreshCw, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getUpcomingEvents } from '../api/events';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { EventCard } from '../components/EventCard';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Event } from '../types';
import {
  formatEventDateTime,
  getCategoryTheme,
  isEventStarted,
  rankTopRecommendedEvents,
} from '../utils/recommendations';
import {
  getBookmarkedEventIds,
  getSearchSignals,
  getUserPreferences,
  recordSearchSignal,
  saveBookmarkedEventIds,
  toggleBookmarkId,
} from '../utils/storage';

const QUICK_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const DiscoverPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkIds, setBookmarkIds] = useState<number[]>(() =>
    user ? getBookmarkedEventIds(user.id) : [],
  );

  const loadEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getUpcomingEvents();
      setEvents(data);

      // Reconcile stale bookmarks if events were deleted or passed
      if (user) {
        const validSet = new Set(data.map((e) => e.id));
        const currentBookmarks = getBookmarkedEventIds(user.id);
        const filtered = currentBookmarks.filter((id) => validSet.has(id));
        if (filtered.length !== currentBookmarks.length) {
          saveBookmarkedEventIds(user.id, filtered);
        }
        setBookmarkIds(filtered);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load upcoming events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const prefs = useMemo(() => (user ? getUserPreferences(user.id) : null), [user]);
  const signals = useMemo(() => (user ? getSearchSignals(user.id) : []), [user]);

  const bookmarkedEvents = useMemo(
    () => events.filter((e) => bookmarkIds.includes(e.id)),
    [events, bookmarkIds],
  );

  const recommended = useMemo(
    () => rankTopRecommendedEvents(events, prefs, signals, 6),
    [events, prefs, signals],
  );

  const handleToggleBookmark = (eventId: number) => {
    if (!user) return;
    const next = toggleBookmarkId(user.id, eventId);
    setBookmarkIds(next);
    const added = next.includes(eventId);
    showToast(added ? 'Pinned to Bookmarked Events' : 'Removed from Bookmarks');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user && searchQuery.trim()) {
      recordSearchSignal(user.id, searchQuery.trim());
    }
    const q = searchQuery.trim();
    navigate(q ? `/events?name=${encodeURIComponent(q)}` : '/events');
  };

  const handleQuickCategory = (category: string) => {
    if (user) recordSearchSignal(user.id, category);
    navigate(`/events?category=${encodeURIComponent(category)}`);
  };

  return (
    <ArchitecturalShell rightTelemetry="DISCOVER // TOP 6">
      <Navbar bookmarkCount={bookmarkIds.length} />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-8 flex-1 space-y-9">
        {/* Search Gateway */}
        <form
          onSubmit={handleSearchSubmit}
          className="rounded-2xl p-3.5 border border-white/15 glass-card flex flex-col lg:flex-row items-stretch lg:items-center gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all upcoming events by name, artist, or venue..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-black/60 border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
            {QUICK_CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => handleQuickCategory(cat)}
                className="px-3 py-2 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-zinc-300 uppercase transition cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3 transition cursor-pointer"
          >
            SEARCH POOL →
          </button>
        </form>

        {/* Error State */}
        {error && (
          <div className="rounded-2xl p-6 border border-rose-500/40 bg-rose-500/10 flex items-center justify-between gap-4">
            <p className="text-sm text-rose-200">{error}</p>
            <button
              type="button"
              onClick={loadEvents}
              className="inline-flex items-center gap-2 rounded-full border border-rose-400/50 px-4 py-2 font-mono-tech text-xs text-rose-200 hover:bg-rose-500/20"
            >
              <RefreshCw className="w-3.5 h-3.5" /> RETRY
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 rounded-2xl border border-white/10 bg-[#111115]/70 animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Bookmarked Events Strip (only rendered when >= 1 bookmark exists) */}
        {!loading && bookmarkedEvents.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono-tech text-xs tracking-[0.18em] uppercase text-[#D4FF33]">
                ★ BOOKMARKED EVENTS • QUICK ACCESS
              </span>
              <span className="hidden sm:inline font-mono-tech text-[11px] text-zinc-500">
                SAVED FOR INSTANT BOOKING
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookmarkedEvents.map((ev) => {
                const theme = getCategoryTheme(ev.category);
                const disabled = ev.seatsAvailable <= 0 || isEventStarted(ev.dateTime);
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl p-4 border border-[#D4FF33]/40 bg-[#111115]/90 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-mono-tech text-[10px] tracking-widest uppercase block ${theme.text}`}
                      >
                        {theme.label} • {ev.eventCode}
                      </span>
                      <div className="font-display text-lg font-bold text-white truncate">
                        {ev.name}
                      </div>
                      <div className="font-mono-tech text-[11px] text-zinc-400 truncate">
                        {formatEventDateTime(ev.dateTime)} • ${ev.ticketPrice} •{' '}
                        {ev.seatsAvailable > 0 ? `${ev.seatsAvailable} LEFT` : 'SOLD OUT'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(ev.id)}
                        aria-label="Remove bookmark"
                        className="w-8 h-8 rounded-full bg-[#D4FF33]/15 text-[#D4FF33] flex items-center justify-center hover:bg-[#D4FF33]/25 transition"
                      >
                        <Bookmark className="w-3.5 h-3.5" fill="currentColor" />
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => navigate(`/events/${ev.id}/book`)}
                        className={
                          disabled
                            ? 'rounded-full bg-white/5 border border-white/10 text-zinc-500 font-mono-tech text-[11px] font-bold px-3.5 py-2 cursor-not-allowed'
                            : 'rounded-full bg-[#D4FF33] text-black font-mono-tech text-[11px] font-bold px-4 py-2 hover:bg-[#c5f022] transition cursor-pointer'
                        }
                      >
                        {disabled ? 'FULL' : 'BOOK'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Top 6 Recommendations */}
        {!loading && !error && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
              <div>
                <span className="font-mono-tech text-[11px] tracking-[0.2em] uppercase text-zinc-500 block mb-1">
                  01 // CURATED FROM YOUR TASTE &amp; SEARCH SIGNALS
                </span>
                <h1 className="font-display text-3xl font-bold uppercase text-white">
                  TOP 6 RECOMMENDED FOR YOU
                </h1>
              </div>

              <Link
                to="/events"
                className="font-mono-tech text-xs tracking-[0.16em] uppercase px-4 py-2 rounded-full border border-[#D4FF33]/40 text-[#D4FF33] hover:bg-[#D4FF33]/10 transition"
              >
                VIEW ENTIRE POOL →
              </Link>
            </div>

            {recommended.length === 0 ? (
              <div className="rounded-3xl p-10 border border-white/10 glass-card text-center">
                <h2 className="font-display text-2xl font-bold text-white mb-2">
                  No Upcoming Events Right Now
                </h2>
                <p className="text-sm text-zinc-400 mb-6">
                  Check back soon for new concerts, conferences, sports, and theatre shows.
                </p>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-block rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3"
                  >
                    + CREATE FIRST EVENT
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {recommended.map(({ event, reason }) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isBookmarked={bookmarkIds.includes(event.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onBook={(id) => navigate(`/events/${id}/book`)}
                    matchReason={reason}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </ArchitecturalShell>
  );
};
