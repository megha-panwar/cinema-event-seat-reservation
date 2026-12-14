export type SeatState = 'available' | 'held_by_me' | 'held_by_other' | 'booked';
export type SeatTier = 'silver' | 'gold' | 'platinum';

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface EventSummary {
  id: number;
  slug: string;
  title: string;
  venue_name: string;
  city: string;
  screen_name: string;
  language: string;
  format: string;
  certificate: string;
  duration_minutes: number;
  stage_label: string;
  starts_at: string;
  rows_count: number;
  seats_per_row: number;
  total_seats_count: number;
  available_seats_count: number;
  is_past?: boolean;
}

export interface SeatItem {
  id: number;
  row_label: string;
  seat_number: number;
  seat_code: string;
  tier: SeatTier;
  price_cents: number;
  state: SeatState;
  hold_expires_at: string | null;
}

export interface SeatMapResponse {
  event: EventSummary;
  hold_expires_at: string | null;
  hold_ttl_seconds?: number;
  max_seats_per_booking?: number;
  booking_fee_cents: number;
  seats: SeatItem[];
}

export interface Booking {
  id: number;
  reference: string;
  status: 'pending' | 'confirmed' | 'failed' | 'expired' | 'cancelled';
  subtotal_cents: number;
  fee_cents: number;
  total_cents: number;
  payment_intent_id: string | null;
  expires_at?: string | null;
  confirmed_at: string | null;
  created_at: string;
  event: {
    id: number;
    title: string;
    venue_name: string;
    city?: string;
    screen_name?: string;
    starts_at: string;
  } | null;
  seats: Array<{
    id: number;
    seat_code: string;
    row_label: string;
    seat_number: number;
    tier: SeatTier;
    price_cents: number;
  }>;
}
