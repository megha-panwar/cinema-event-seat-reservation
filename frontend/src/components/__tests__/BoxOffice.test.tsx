import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuditoriumMap } from '../AuditoriumMap';
import { AuthModal } from '../AuthModal';
import { ShowtimesBrowser } from '../ShowtimesBrowser';
import { TicketStub } from '../TicketStub';
import { useCountdown } from '../../hooks/useCountdown';
import type { Booking, EventSummary, SeatItem } from '../../types/boxOffice';

const sampleEvent: EventSummary = {
  id: 1,
  slug: 'chhaava-audi1-1815',
  title: 'Chhaava',
  venue_name: 'Biglietti Cinema · Rajpur Road',
  city: 'Dehradun',
  screen_name: 'Audi 1 · Dolby Atmos',
  language: 'Hindi',
  format: '2D · Dolby Atmos',
  certificate: 'UA',
  duration_minutes: 161,
  stage_label: 'SCREEN · AUDI 1 DOLBY ATMOS',
  starts_at: '2026-12-15T12:45:00Z',
  rows_count: 6,
  seats_per_row: 10,
  total_seats_count: 60,
  available_seats_count: 54,
};

const sampleSeats: SeatItem[] = [
  {
    id: 1,
    row_label: 'A',
    seat_number: 1,
    seat_code: 'A01',
    tier: 'silver',
    price_cents: 18000,
    state: 'available',
    hold_expires_at: null,
  },
  {
    id: 2,
    row_label: 'C',
    seat_number: 1,
    seat_code: 'C01',
    tier: 'gold',
    price_cents: 26000,
    state: 'held_by_me',
    hold_expires_at: new Date(Date.now() + 300_000).toISOString(),
  },
  {
    id: 3,
    row_label: 'E',
    seat_number: 1,
    seat_code: 'E01',
    tier: 'platinum',
    price_cents: 38000,
    state: 'booked',
    hold_expires_at: null,
  },
];

describe('ShowtimesBrowser', () => {
  it('renders loading, error retry, and event selection states', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <ShowtimesBrowser
        events={[]}
        loading={true}
        error={null}
        onRetry={onRetry}
        onSelectShowtime={vi.fn()}
      />
    );
    expect(screen.getByText(/Loading Dehradun showtimes/i)).toBeInTheDocument();

    rerender(
      <ShowtimesBrowser
        events={[]}
        loading={false}
        error="Unable to reach Laravel API."
        onRetry={onRetry}
        onSelectShowtime={vi.fn()}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to reach Laravel API.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('filters movies by search query and clears filters cleanly', () => {
    const onSelect = vi.fn();
    render(
      <ShowtimesBrowser
        events={[sampleEvent]}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onSelectShowtime={onSelect}
      />
    );

    const search = screen.getByLabelText('Search movies');
    fireEvent.change(search, { target: { value: 'Interstellar' } });
    expect(screen.getByText('No shows found')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('heading', { name: 'Chhaava' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /54 seats/i }));
    expect(onSelect).toHaveBeenCalledWith(sampleEvent);
  });
});

describe('AuditoriumMap', () => {
  it('renders dynamic tier dividers and accessible seat labels', () => {
    const onSeatClick = vi.fn();
    render(
      <AuditoriumMap
        event={sampleEvent}
        seats={sampleSeats}
        shakingSeats={[]}
        banner={null}
        onBackToShowtimes={vi.fn()}
        onDismissBanner={vi.fn()}
        onSeatClick={onSeatClick}
      />
    );

    expect(screen.getByText('SILVER · ₹180 (FRONT)')).toBeInTheDocument();
    expect(screen.getByText('GOLD · ₹260 (EXECUTIVE)')).toBeInTheDocument();
    expect(screen.getByText('PLATINUM · ₹380 (RECLINER)')).toBeInTheDocument();

    const heldSeat = screen.getByRole('button', { name: 'Seat C01, Gold, held by me' });
    expect(heldSeat).toBeInTheDocument();

    const bookedSeat = screen.getByRole('button', { name: 'Seat E01, Platinum, booked' });
    expect(bookedSeat).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Seat A01, Silver, available' }));
    expect(onSeatClick).toHaveBeenCalledWith(sampleSeats[0]);
  });
});

describe('TicketStub', () => {
  it('computes server-provided fee and allows cancelling a pending booking', () => {
    const onCreateBooking = vi.fn();
    const onCancelBooking = vi.fn();
    const { rerender } = render(
      <TicketStub
        event={sampleEvent}
        user={{ id: 1, name: 'Aarav Rawat', email: 'alice@example.com' }}
        myHeldSeats={[sampleSeats[1]]}
        holdExpiresAt={sampleSeats[1].hold_expires_at}
        holdTtlSeconds={600}
        maxSeatsPerBooking={6}
        bookingFeeCents={2500}
        pendingBooking={null}
        confirmedBooking={null}
        busy={false}
        onHoldExpired={vi.fn()}
        onReleaseSeat={vi.fn()}
        onReleaseAll={vi.fn()}
        onCreateBooking={onCreateBooking}
        onCancelBooking={onCancelBooking}
        onSimulatePayment={vi.fn()}
        onResetConfirmed={vi.fn()}
        onOpenAuthModal={vi.fn()}
      />
    );

    expect(screen.getByText('YOUR SELECTION (1/6)')).toBeInTheDocument();
    expect(screen.getByText('₹285')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Pay/i }));
    expect(onCreateBooking).toHaveBeenCalledTimes(1);

    const pendingBooking: Booking = {
      id: 99,
      reference: 'BGL-TEST99',
      status: 'pending',
      subtotal_cents: 26000,
      fee_cents: 2500,
      total_cents: 28500,
      payment_intent_id: 'pi_test_123',
      confirmed_at: null,
      created_at: new Date().toISOString(),
      event: null,
      seats: [],
    };

    rerender(
      <TicketStub
        event={sampleEvent}
        user={{ id: 1, name: 'Aarav Rawat', email: 'alice@example.com' }}
        myHeldSeats={[sampleSeats[1]]}
        holdExpiresAt={sampleSeats[1].hold_expires_at}
        holdTtlSeconds={600}
        maxSeatsPerBooking={6}
        bookingFeeCents={2500}
        pendingBooking={pendingBooking}
        confirmedBooking={null}
        busy={false}
        onHoldExpired={vi.fn()}
        onReleaseSeat={vi.fn()}
        onReleaseAll={vi.fn()}
        onCreateBooking={onCreateBooking}
        onCancelBooking={onCancelBooking}
        onSimulatePayment={vi.fn()}
        onResetConfirmed={vi.fn()}
        onOpenAuthModal={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Reservation' }));
    expect(onCancelBooking).toHaveBeenCalledWith(99);
  });
});

describe('AuthModal', () => {
  it('toggles password visibility and clears error when switching auth mode', () => {
    const onClearError = vi.fn();
    render(
      <AuthModal
        open={true}
        initialMode="login"
        busy={false}
        error="Invalid credentials"
        onClose={vi.fn()}
        onClearError={onClearError}
        onLogin={vi.fn()}
        onRegister={vi.fn()}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Customer Sign In' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials');

    const pwdInput = screen.getByLabelText('Password');
    expect(pwdInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(pwdInput).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByRole('button', { name: /New customer\? Create an account/i }));
    expect(onClearError).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'Create Guest Account' })).toBeInTheDocument();
  });
});

function CountdownHarness({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
  const { formatted } = useCountdown(expiresAt, 600, onExpire);
  return <span>{formatted}</span>;
}

describe('useCountdown', () => {
  it('invokes onExpire once when hold countdown reaches zero', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const expiresAt = new Date(Date.now() + 2000).toISOString();

    render(<CountdownHarness expiresAt={expiresAt} onExpire={onExpire} />);
    expect(onExpire).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
