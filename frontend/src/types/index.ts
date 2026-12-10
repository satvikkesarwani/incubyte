export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Event {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event?: Omit<Event, 'createdAt' | 'updatedAt'>;
}

export type BudgetTier = 'any' | 'under_50' | '50_150' | 'over_150';
export type TimeHorizon = 'any' | 'this_week' | 'this_month';

export interface UserPreferences {
  categories: string[];
  preferredVenue: string;
  timeHorizon: TimeHorizon;
  budgetTier: BudgetTier;
  completedAt: string;
}
