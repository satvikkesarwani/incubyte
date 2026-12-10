import { Event, UserPreferences } from '../types';

export interface CategoryTheme {
  label: string;
  text: string;
  bg: string;
  border: string;
  glow: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  concert: {
    label: 'CONCERT',
    text: 'text-[#9B7BFF]',
    bg: 'bg-[#9B7BFF]/15',
    border: 'border-[#9B7BFF]/35',
    glow: 'bg-[#9B7BFF]/15',
  },
  conference: {
    label: 'CONFERENCE',
    text: 'text-[#E5A94C]',
    bg: 'bg-[#E5A94C]/15',
    border: 'border-[#E5A94C]/35',
    glow: 'bg-[#E5A94C]/15',
  },
  sports: {
    label: 'SPORTS',
    text: 'text-[#56C2F0]',
    bg: 'bg-[#56C2F0]/15',
    border: 'border-[#56C2F0]/35',
    glow: 'bg-[#56C2F0]/15',
  },
  theatre: {
    label: 'THEATRE',
    text: 'text-rose-400',
    bg: 'bg-rose-500/15',
    border: 'border-rose-500/35',
    glow: 'bg-rose-500/15',
  },
};

export function getCategoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase();
  return (
    CATEGORY_THEMES[key] ?? {
      label: category.toUpperCase(),
      text: 'text-[#D4FF33]',
      bg: 'bg-[#D4FF33]/15',
      border: 'border-[#D4FF33]/35',
      glow: 'bg-[#D4FF33]/10',
    }
  );
}

export interface ScoredEvent {
  event: Event;
  score: number;
  reason: string;
}

export function rankTopRecommendedEvents(
  events: Event[],
  prefs: UserPreferences | null,
  searchSignals: string[],
  limit = 6,
): ScoredEvent[] {
  const now = Date.now();
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  const oneMonthMs = 30 * 24 * 60 * 60 * 1000;

  const scored: ScoredEvent[] = events
    .filter((ev) => new Date(ev.dateTime).getTime() > now)
    .map((event) => {
      let score = 0;
      const reasons: string[] = [];
      const catLower = event.category.toLowerCase();

      if (prefs && prefs.categories.length > 0 && prefs.categories.includes(catLower)) {
        score += 40;
        reasons.push(`Matches ${event.category}`);
      }

      if (prefs) {
        const price = event.ticketPrice;
        if (
          (prefs.budgetTier === 'under_50' && price < 50) ||
          (prefs.budgetTier === '50_150' && price >= 50 && price <= 150) ||
          (prefs.budgetTier === 'over_150' && price > 150)
        ) {
          score += 25;
          reasons.push('In budget');
        }

        if (
          prefs.preferredVenue.trim() &&
          (event.venue.toLowerCase().includes(prefs.preferredVenue.trim().toLowerCase()) ||
            event.name.toLowerCase().includes(prefs.preferredVenue.trim().toLowerCase()))
        ) {
          score += 25;
          reasons.push('Near preferred venue');
        }

        const delta = new Date(event.dateTime).getTime() - now;
        if (prefs.timeHorizon === 'this_week' && delta <= oneWeekMs) {
          score += 15;
        } else if (prefs.timeHorizon === 'this_month' && delta <= oneMonthMs) {
          score += 15;
        }
      }

      for (const signal of searchSignals) {
        if (
          event.name.toLowerCase().includes(signal) ||
          event.venue.toLowerCase().includes(signal) ||
          catLower.includes(signal)
        ) {
          score += 20;
          if (!reasons.includes('Matches your searches')) {
            reasons.push('Matches your searches');
          }
          break;
        }
      }

      if (event.seatsAvailable > 0 && event.seatsAvailable <= 10) {
        score += 10;
        reasons.push('Filling fast');
      }

      if (event.seatsAvailable === 0) {
        score -= 100;
      }

      return {
        event,
        score,
        reason: reasons[0] ?? 'Upcoming near you',
      };
    });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return new Date(a.event.dateTime).getTime() - new Date(b.event.dateTime).getTime();
  });

  return scored.slice(0, limit);
}

export function formatEventDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function isEventStarted(iso: string): boolean {
  const time = new Date(iso).getTime();
  return !Number.isNaN(time) && time <= Date.now();
}
