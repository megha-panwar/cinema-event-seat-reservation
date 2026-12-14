import type { Booking, EventSummary, SeatMapResponse, User } from '../types/boxOffice';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly conflictingSeats: string[] = []
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiRequestError(
      data.message || `Request failed (${res.status})`,
      res.status,
      Array.isArray(data.conflicting_seats) ? data.conflicting_seats : []
    );
  }

  return data as T;
}

export { formatInr } from '../utils/formatters';

export const api = {
  login(email: string, password: string) {
    return request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register(name: string, email: string, password: string) {
    return request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name,
        email,
        password,
        password_confirmation: password,
      }),
    });
  },

  logout(token: string) {
    return request<{ message: string }>('/auth/logout', { method: 'POST' }, token);
  },

  me(token: string) {
    return request<User>('/auth/user', {}, token);
  },

  getEvents() {
    return request<{ events: EventSummary[] }>('/events?per_page=50');
  },

  getSeatMap(eventId: number, token?: string | null) {
    return request<SeatMapResponse>(`/events/${eventId}/seats`, {}, token);
  },

  acquireHold(eventId: number, seatIds: number[], token: string) {
    return request<{
      message: string;
      hold: { seat_ids: number[]; seat_codes: string[]; expires_at: string };
    }>(
      `/events/${eventId}/holds`,
      {
        method: 'POST',
        body: JSON.stringify({ seat_ids: seatIds }),
      },
      token
    );
  },

  releaseHold(eventId: number, seatIds: number[], token: string) {
    return request<{ message: string }>(
      `/events/${eventId}/holds`,
      {
        method: 'DELETE',
        body: JSON.stringify(seatIds.length > 0 ? { seat_ids: seatIds } : {}),
      },
      token
    );
  },

  getBookings(token: string) {
    return request<{ bookings: Booking[] }>('/bookings', {}, token);
  },

  createBooking(eventId: number, seatIds: number[], token: string) {
    return request<{ message: string; booking: Booking }>(
      `/events/${eventId}/bookings`,
      {
        method: 'POST',
        body: JSON.stringify({ seat_ids: seatIds }),
      },
      token
    );
  },

  simulatePayment(bookingId: number, token: string) {
    return request<{ message: string; booking: Booking }>(
      `/bookings/${bookingId}/simulate-payment`,
      { method: 'POST' },
      token
    );
  },

  cancelBooking(bookingId: number, token: string) {
    return request<{ message: string; booking: Booking }>(
      `/bookings/${bookingId}`,
      { method: 'DELETE' },
      token
    );
  },
};
