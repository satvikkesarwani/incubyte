import { UserPreferences } from '../types';

const PENDING_PREFS_KEY = 'stagepass_pending_prefs';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function savePendingPreferences(prefs: UserPreferences): void {
  sessionStorage.setItem(PENDING_PREFS_KEY, JSON.stringify(prefs));
}

export function getPendingPreferences(): UserPreferences | null {
  return safeParse<UserPreferences | null>(sessionStorage.getItem(PENDING_PREFS_KEY), null);
}

export function clearPendingPreferences(): void {
  sessionStorage.removeItem(PENDING_PREFS_KEY);
}

export function getUserPreferences(userId: number): UserPreferences | null {
  return safeParse<UserPreferences | null>(
    localStorage.getItem(`stagepass_prefs_${userId}`),
    null,
  );
}

export function saveUserPreferences(userId: number, prefs: UserPreferences): void {
  localStorage.setItem(`stagepass_prefs_${userId}`, JSON.stringify(prefs));
}

export function getBookmarkedEventIds(userId: number): number[] {
  return safeParse<number[]>(localStorage.getItem(`stagepass_bookmarks_${userId}`), []);
}

export function saveBookmarkedEventIds(userId: number, ids: number[]): void {
  localStorage.setItem(`stagepass_bookmarks_${userId}`, JSON.stringify(ids));
}

export function toggleBookmarkId(userId: number, eventId: number): number[] {
  const current = getBookmarkedEventIds(userId);
  const exists = current.includes(eventId);
  const next = exists ? current.filter((id) => id !== eventId) : [eventId, ...current];
  saveBookmarkedEventIds(userId, next);
  return next;
}

export function getSearchSignals(userId: number): string[] {
  return safeParse<string[]>(localStorage.getItem(`stagepass_signals_${userId}`), []);
}

export function recordSearchSignal(userId: number, term: string): void {
  const clean = term.trim().toLowerCase();
  if (!clean) return;
  const current = getSearchSignals(userId).filter((t) => t !== clean);
  const next = [clean, ...current].slice(0, 10);
  localStorage.setItem(`stagepass_signals_${userId}`, JSON.stringify(next));
}

export function saveBookingSeats(userId: number, bookingId: number, seats: string[]): void {
  const map = safeParse<Record<string, string[]>>(
    localStorage.getItem(`stagepass_booking_seats_${userId}`),
    {},
  );
  map[String(bookingId)] = seats;
  localStorage.setItem(`stagepass_booking_seats_${userId}`, JSON.stringify(map));
}

export function getBookingSeats(userId: number, bookingId: number): string[] {
  const map = safeParse<Record<string, string[]>>(
    localStorage.getItem(`stagepass_booking_seats_${userId}`),
    {},
  );
  return map[String(bookingId)] ?? [];
}

export function saveBookingReminder(userId: number, bookingId: number, enabled: boolean): void {
  const map = safeParse<Record<string, boolean>>(
    localStorage.getItem(`stagepass_reminders_${userId}`),
    {},
  );
  map[String(bookingId)] = enabled;
  localStorage.setItem(`stagepass_reminders_${userId}`, JSON.stringify(map));
}

export function getBookingReminder(userId: number, bookingId: number): boolean {
  const map = safeParse<Record<string, boolean>>(
    localStorage.getItem(`stagepass_reminders_${userId}`),
    {},
  );
  return Boolean(map[String(bookingId)]);
}

export function getReminderCount(userId: number): number {
  const map = safeParse<Record<string, boolean>>(
    localStorage.getItem(`stagepass_reminders_${userId}`),
    {},
  );
  return Object.values(map).filter(Boolean).length;
}

export function getOrUpdateArenaCapacity(eventId: number, seatsAvailable: number): number {
  const key = `stagepass_arena_cap_${eventId}`;
  const stored = Number(localStorage.getItem(key) || 0);
  const minimumLayout = Math.max(40, Math.ceil(seatsAvailable / 10) * 10);
  const next = Math.max(stored, minimumLayout, seatsAvailable);
  localStorage.setItem(key, String(next));
  return next;
}
