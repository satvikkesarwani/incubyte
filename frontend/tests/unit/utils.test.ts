import { describe, expect, it, vi } from 'vitest';
import { Booking, Event, UserPreferences } from '../../src/types';
import {
  formatEventDateTime,
  getCategoryTheme,
  isEventStarted,
  rankTopRecommendedEvents,
} from '../../src/utils/recommendations';
import {
  clearPendingPreferences,
  getBookmarkedEventIds,
  getBookingReminder,
  getBookingSeats,
  getOrUpdateArenaCapacity,
  getPendingPreferences,
  getReminderCount,
  getSearchSignals,
  getUserPreferences,
  recordSearchSignal,
  saveBookmarkedEventIds,
  saveBookingReminder,
  saveBookingSeats,
  savePendingPreferences,
  saveUserPreferences,
  toggleBookmarkId,
} from '../../src/utils/storage';
import { downloadCalendarReminder, downloadTicketPass } from '../../src/utils/ticketPass';

const futureIso = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const pastIso = () => new Date(Date.now() - 86400000).toISOString();

describe('recommendations utils', () => {
  it('returns themed styles for known and unknown categories', () => {
    expect(getCategoryTheme('concert').label).toBe('CONCERT');
    expect(getCategoryTheme('conference').label).toBe('CONFERENCE');
    expect(getCategoryTheme('sports').label).toBe('SPORTS');
    expect(getCategoryTheme('theatre').label).toBe('THEATRE');
    expect(getCategoryTheme('custom').label).toBe('CUSTOM');
  });

  it('ranks upcoming events using category, budget, venue, timeHorizon, searchSignals, and soldOut penalty', () => {
    const events: Event[] = [
      {
        id: 1,
        eventCode: 'PAST',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: pastIso(),
        ticketPrice: 40,
        seatsAvailable: 20,
      },
      {
        id: 2,
        eventCode: 'SOLD',
        name: 'Sold Out Concert',
        venue: 'Grand Arena',
        category: 'concert',
        dateTime: futureIso(3),
        ticketPrice: 80,
        seatsAvailable: 0,
      },
      {
        id: 3,
        eventCode: 'TOP',
        name: 'Jazz Arena Night',
        venue: 'Grand Arena, Mumbai',
        category: 'concert',
        dateTime: futureIso(4),
        ticketPrice: 90,
        seatsAvailable: 8,
      },
      {
        id: 4,
        eventCode: 'LOW',
        name: 'Cheap Indie',
        venue: 'Club',
        category: 'theatre',
        dateTime: futureIso(20),
        ticketPrice: 30,
        seatsAvailable: 50,
      },
      {
        id: 5,
        eventCode: 'HIGH',
        name: 'VIP Gala',
        venue: 'Palace',
        category: 'conference',
        dateTime: futureIso(25),
        ticketPrice: 220,
        seatsAvailable: 40,
      },
    ];

    const prefs: UserPreferences = {
      categories: ['concert'],
      preferredVenue: 'Mumbai',
      timeHorizon: 'this_week',
      budgetTier: '50_150',
      completedAt: new Date().toISOString(),
    };

    const ranked = rankTopRecommendedEvents(events, prefs, ['jazz'], 6);
    expect(ranked).toHaveLength(4); // excludes PAST
    expect(ranked[0].event.eventCode).toBe('TOP');
    expect(ranked[ranked.length - 1].event.eventCode).toBe('SOLD');

    // Test under_50, over_150, this_month, and null prefs branches
    const under50 = rankTopRecommendedEvents(
      events,
      { ...prefs, budgetTier: 'under_50', timeHorizon: 'this_month' },
      [],
    );
    expect(under50.some((s) => s.reason === 'In budget')).toBe(true);

    const over150 = rankTopRecommendedEvents(
      events,
      { ...prefs, budgetTier: 'over_150', timeHorizon: 'any' },
      [],
    );
    expect(over150.some((s) => s.event.eventCode === 'HIGH')).toBe(true);

    const noPrefs = rankTopRecommendedEvents(events, null, []);
    expect(noPrefs.length).toBeGreaterThan(0);
  });

  it('formats dates and detects started events safely', () => {
    expect(formatEventDateTime('invalid-date')).toBe('invalid-date');
    expect(formatEventDateTime(futureIso(2))).toBeTruthy();
    expect(isEventStarted(pastIso())).toBe(true);
    expect(isEventStarted(futureIso(2))).toBe(false);
    expect(isEventStarted('invalid-date')).toBe(false);
  });
});

describe('storage utils', () => {
  it('handles pending and user preferences and malformed JSON safely', () => {
    const prefs: UserPreferences = {
      categories: ['concert'],
      preferredVenue: 'Arena',
      timeHorizon: 'this_week',
      budgetTier: '50_150',
      completedAt: new Date().toISOString(),
    };

    expect(getPendingPreferences()).toBeNull();
    savePendingPreferences(prefs);
    expect(getPendingPreferences()).toEqual(prefs);
    clearPendingPreferences();
    expect(getPendingPreferences()).toBeNull();

    saveUserPreferences(7, prefs);
    expect(getUserPreferences(7)).toEqual(prefs);

    localStorage.setItem('stagepass_prefs_99', '{bad json');
    expect(getUserPreferences(99)).toBeNull();
  });

  it('manages bookmarks, search signals, booking seats, reminders, and arena capacity', () => {
    expect(toggleBookmarkId(1, 10)).toEqual([10]);
    expect(toggleBookmarkId(1, 20)).toEqual([20, 10]);
    expect(toggleBookmarkId(1, 10)).toEqual([20]);
    expect(getBookmarkedEventIds(1)).toEqual([20]);
    saveBookmarkedEventIds(1, []);
    expect(getBookmarkedEventIds(1)).toEqual([]);

    recordSearchSignal(1, '   ');
    recordSearchSignal(1, 'Rock');
    recordSearchSignal(1, 'Jazz');
    recordSearchSignal(1, 'Rock');
    expect(getSearchSignals(1)).toEqual(['rock', 'jazz']);

    saveBookingSeats(1, 5, ['C4', 'C5']);
    expect(getBookingSeats(1, 5)).toEqual(['C4', 'C5']);
    expect(getBookingSeats(1, 999)).toEqual([]);

    saveBookingReminder(1, 5, true);
    saveBookingReminder(1, 6, false);
    expect(getBookingReminder(1, 5)).toBe(true);
    expect(getReminderCount(1)).toBe(1);

    expect(getOrUpdateArenaCapacity(42, 35)).toBe(40);
    expect(getOrUpdateArenaCapacity(42, 65)).toBe(70);
  });
});

describe('ticketPass utils', () => {
  it('downloads HTML ticket pass and .ics calendar reminder', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const booking: Booking = {
      id: 42,
      userId: 1,
      eventId: 10,
      tickets: 2,
      totalPrice: 170,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
    };

    downloadTicketPass({
      booking,
      eventName: 'Neon Nights',
      eventCode: 'EVT-101',
      venue: 'Grand Arena',
      dateTime: futureIso(5),
      seats: ['C4', 'C5'],
      holderName: 'Alice',
    });

    downloadTicketPass({
      booking,
      eventName: 'Neon Nights',
      eventCode: 'EVT-101',
      venue: 'Grand Arena',
      dateTime: futureIso(5),
      seats: [],
      holderName: 'Alice',
    });

    downloadCalendarReminder({
      bookingId: 42,
      eventName: 'Neon Nights',
      venue: 'Grand Arena',
      dateTime: futureIso(5),
      seats: ['C4', 'C5'],
    });

    downloadCalendarReminder({
      bookingId: 43,
      eventName: 'Neon Nights',
      venue: 'Grand Arena',
      dateTime: futureIso(5),
      seats: [],
    });

    expect(clickSpy).toHaveBeenCalledTimes(4);
  });
});
