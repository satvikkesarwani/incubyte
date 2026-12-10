import React from 'react';
import { Bookmark } from 'lucide-react';
import { Event } from '../types';
import { formatEventDateTime, getCategoryTheme, isEventStarted } from '../utils/recommendations';

interface EventCardProps {
  event: Event;
  isBookmarked: boolean;
  onToggleBookmark: (eventId: number) => void;
  onBook: (eventId: number) => void;
  matchReason?: string;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  isBookmarked,
  onToggleBookmark,
  onBook,
  matchReason,
}) => {
  const theme = getCategoryTheme(event.category);
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventStarted(event.dateTime);
  const disabled = soldOut || started;

  const seatsFillPercent = soldOut
    ? 0
    : Math.min(100, Math.max(12, Math.round((event.seatsAvailable / 100) * 100)));

  return (
    <article
      className={`relative rounded-2xl p-5 border bg-[#111115]/95 overflow-hidden flex flex-col justify-between transition duration-200 ${
        disabled
          ? 'border-white/10 opacity-75'
          : 'border-white/15 hover:border-white/30 hover:-translate-y-0.5'
      }`}
      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)' }}
    >
      {!disabled && (
        <div
          className={`pointer-events-none absolute -bottom-12 -right-12 w-40 h-40 rounded-full blur-2xl ${theme.glow}`}
        />
      )}

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`font-mono-tech text-[10px] tracking-[0.14em] uppercase px-2.5 py-1 rounded-full border ${theme.bg} ${theme.text} ${theme.border}`}
          >
            {theme.label} • {event.eventCode}
          </span>
          <button
            type="button"
            onClick={() => onToggleBookmark(event.id)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark event'}
            className={`p-1.5 rounded-full transition ${
              isBookmarked
                ? 'text-[#D4FF33] bg-[#D4FF33]/10'
                : 'text-zinc-500 hover:text-white hover:bg-white/5'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
        </div>

        <h3 className="font-display text-xl font-bold text-white mb-1 leading-snug">
          {event.name}
        </h3>
        <p className="text-xs text-zinc-400 mb-3">
          {event.venue} • {formatEventDateTime(event.dateTime)}
        </p>

        {/* Availability Bar */}
        <div className="w-full h-1 bg-white/10 rounded-full mb-2 overflow-hidden">
          <div
            className={`h-full rounded-full ${
              soldOut || started
                ? 'bg-rose-500/40'
                : event.seatsAvailable <= 10
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
            style={{ width: `${seatsFillPercent}%` }}
          />
        </div>

        <div className="font-mono-tech text-[11px] mb-4">
          {started ? (
            <span className="text-rose-400">● EVENT STARTED</span>
          ) : soldOut ? (
            <span className="text-rose-400">● SOLD OUT • 0 SEATS</span>
          ) : event.seatsAvailable <= 10 ? (
            <span className="text-amber-400">
              ● ONLY {event.seatsAvailable} LEFT{matchReason ? ` • ${matchReason.toUpperCase()}` : ''}
            </span>
          ) : (
            <span className="text-emerald-400">
              ● {event.seatsAvailable} SEATS LEFT{matchReason ? ` • ${matchReason.toUpperCase()}` : ''}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between pt-3.5 border-t border-white/10">
        <div>
          <span className="font-mono-tech text-[9px] tracking-widest uppercase text-zinc-500 block">
            PER SEAT
          </span>
          <span className="font-display text-2xl font-bold text-white">
            ${event.ticketPrice.toFixed(event.ticketPrice % 1 === 0 ? 0 : 2)}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event.id)}
          className={
            disabled
              ? 'rounded-full bg-white/5 border border-white/10 text-zinc-500 font-mono-tech text-xs font-bold tracking-[0.12em] uppercase px-5 py-2.5 cursor-not-allowed'
              : 'rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.12em] uppercase px-5 py-2.5 transition shadow-[0_0_24px_rgba(212,255,51,0.18)]'
          }
        >
          {started ? 'STARTED' : soldOut ? 'SOLD OUT' : 'BOOK →'}
        </button>
      </div>
    </article>
  );
};
