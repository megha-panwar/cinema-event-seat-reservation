import { useCountdown } from '../hooks/useCountdown';
import type { Booking, EventSummary, SeatItem, User } from '../types/boxOffice';
import { TIER_LABELS, formatInr, formatShowDateTime } from '../utils/formatters';
import { EmptyState } from './ui/EmptyState';

interface TicketStubProps {
  event: EventSummary | null;
  user: User | null;
  myHeldSeats: SeatItem[];
  holdExpiresAt: string | null;
  holdTtlSeconds: number;
  maxSeatsPerBooking: number;
  bookingFeeCents: number;
  pendingBooking: Booking | null;
  confirmedBooking: Booking | null;
  busy: boolean;
  onHoldExpired: () => void;
  onReleaseSeat: (seatId: number) => void;
  onReleaseAll: () => void;
  onCreateBooking: () => void;
  onCancelBooking: (bookingId: number) => void;
  onSimulatePayment: () => void;
  onResetConfirmed: () => void;
  onOpenAuthModal: () => void;
}

export function TicketStub({
  event,
  user,
  myHeldSeats,
  holdExpiresAt,
  holdTtlSeconds,
  maxSeatsPerBooking,
  bookingFeeCents,
  pendingBooking,
  confirmedBooking,
  busy,
  onHoldExpired,
  onReleaseSeat,
  onReleaseAll,
  onCreateBooking,
  onCancelBooking,
  onSimulatePayment,
  onResetConfirmed,
  onOpenAuthModal,
}: TicketStubProps) {
  const { formatted, progressPct, secondsLeft } = useCountdown(
    holdExpiresAt,
    holdTtlSeconds,
    onHoldExpired
  );
  const holdMinutes = Math.max(1, Math.round(holdTtlSeconds / 60));
  const subtotal = myHeldSeats.reduce((sum, s) => sum + s.price_cents, 0);
  const total = subtotal + bookingFeeCents;
  const showtimeText = event ? formatShowDateTime(event.starts_at) : '';

  return (
    <aside className="lg:col-span-5 lg:sticky lg:top-20">
      <div className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md relative">
        <div className="p-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-[#635E55]">
              ADMISSION STUB
            </span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EAE5DA] text-[#181614]">
              {user ? user.name : 'Guest'}
            </span>
          </div>

          <h2 className="font-editorial text-xl font-medium text-[#181614] mt-1">
            {event?.title ?? 'Box Office'}
          </h2>
          <p className="font-mono text-xs text-[#635E55] mt-0.5">
            {event ? `${event.screen_name} · ${showtimeText}` : ''}
          </p>

          {!confirmedBooking && myHeldSeats.length > 0 && secondsLeft > 0 && (
            <div className="mt-4 p-3 rounded bg-[#F5F2EB] border border-[#D8D1C4]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#635E55] font-medium">Seat Lock Expires In</span>
                <span className="font-mono tabular-nums font-semibold text-[#1B4D3E]">
                  {formatted}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#DDD7CC] overflow-hidden">
                <div
                  className="h-full bg-[#1B4D3E] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="px-5 pb-4">
          {confirmedBooking ? (
            <div className="mt-2 p-4 rounded bg-[#EEF5F2] border border-[#1B4D3E]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B4D3E]">
                  CONFIRMED PASS
                </span>
                <span className="font-mono text-xs font-semibold text-[#181614]">
                  {confirmedBooking.reference}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {confirmedBooking.seats.map((s) => (
                  <span
                    key={s.id}
                    className="font-mono text-xs px-2 py-1 rounded bg-[#1B4D3E] text-[#FFFDF9]"
                  >
                    {s.seat_code} · {TIER_LABELS[s.tier]}
                  </span>
                ))}
              </div>
              <p className="font-mono text-xs text-[#635E55] mt-3 break-all">
                Intent: {confirmedBooking.payment_intent_id}
              </p>
            </div>
          ) : myHeldSeats.length === 0 ? (
            <EmptyState
              title="No seats selected"
              description={
                user
                  ? `Select Silver, Gold, or Platinum seats on the floorplan to lock them for ${holdMinutes} minute${holdMinutes === 1 ? '' : 's'}.`
                  : 'Sign in or create an account to lock seats and book your tickets.'
              }
              className="mt-2"
            />
          ) : (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs text-[#635E55] mb-2">
                <span className="font-mono uppercase tracking-wider">
                  YOUR SELECTION ({myHeldSeats.length}/{maxSeatsPerBooking})
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onReleaseAll}
                  className="underline hover:text-[#181614]"
                >
                  Release all
                </button>
              </div>
              <ul className="divide-y divide-[#EAE5DA] border-t border-b border-[#EAE5DA]">
                {myHeldSeats.map((s) => (
                  <li key={s.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-[#181614]">
                        {s.seat_code}
                      </span>
                      <span className="text-[#635E55] ml-2">{TIER_LABELS[s.tier]}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono tabular-nums text-[#181614]">
                        {formatInr(s.price_cents)}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onReleaseSeat(s.id)}
                        className="w-5 h-5 rounded hover:bg-[#EAE5DA] text-[#635E55] hover:text-[#181614] font-mono"
                        aria-label={`Release seat ${s.seat_code}`}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="relative flex items-center my-1" aria-hidden="true">
          <div className="w-4 h-4 rounded-full bg-[#F5F2EB] border-r border-[#D8D1C4] -ml-2 shrink-0" />
          <div className="flex-1 border-t border-dashed border-[#D8D1C4]" />
          <div className="w-4 h-4 rounded-full bg-[#F5F2EB] border-l border-[#D8D1C4] -mr-2 shrink-0" />
        </div>

        <div className="p-5 pt-4">
          {confirmedBooking ? (
            <>
              <div className="flex items-center justify-between text-xs text-[#635E55]">
                <span>Total Paid</span>
                <span className="font-mono tabular-nums text-base font-semibold text-[#181614]">
                  {formatInr(confirmedBooking.total_cents)}
                </span>
              </div>
              <button
                type="button"
                onClick={onResetConfirmed}
                className="mt-4 w-full py-2.5 px-4 rounded border border-[#181614] text-xs font-medium text-[#181614] hover:bg-[#EAE5DA] transition-colors"
              >
                Book More Seats
              </button>
            </>
          ) : !user ? (
            <>
              <div className="flex items-center justify-between text-xs text-[#635E55]">
                <span>Total</span>
                <span className="font-mono tabular-nums text-base font-semibold text-[#9A9284]">
                  ₹0
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="mt-4 w-full py-2.5 px-4 rounded bg-[#181614] hover:bg-[#312D29] text-[#FFFDF9] text-xs font-medium transition-colors"
              >
                Sign in / Sign up to Book
              </button>
            </>
          ) : myHeldSeats.length === 0 ? (
            <>
              <div className="flex items-center justify-between text-xs text-[#635E55]">
                <span>Total</span>
                <span className="font-mono tabular-nums text-base font-semibold text-[#9A9284]">
                  ₹0
                </span>
              </div>
              <button
                type="button"
                disabled
                className="mt-4 w-full py-2.5 px-4 rounded bg-[#E2DDD3] text-[#9A9284] text-xs font-medium cursor-not-allowed"
              >
                Select Seats to Continue
              </button>
            </>
          ) : !pendingBooking ? (
            <>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#635E55]">
                  <span>Tickets ({myHeldSeats.length})</span>
                  <span className="font-mono tabular-nums text-[#181614]">
                    {formatInr(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#635E55]">
                  <span>Convenience Fee</span>
                  <span className="font-mono tabular-nums text-[#181614]">
                    {formatInr(bookingFeeCents)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#EAE5DA] text-sm font-semibold text-[#181614]">
                  <span>Total Payable</span>
                  <span className="font-mono tabular-nums">{formatInr(total)}</span>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onCreateBooking}
                className="mt-4 w-full py-2.5 px-4 rounded bg-[#B43227] hover:bg-[#96271E] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors disabled:opacity-60"
              >
                {busy ? 'Creating Reservation...' : 'Proceed to Pay →'}
              </button>
            </>
          ) : (
            <>
              <div className="p-3 rounded bg-[#F5F2EB] border border-[#D8D1C4] text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#181614]">Pending Payment</span>
                  <span className="font-mono text-[#635E55] truncate">
                    {pendingBooking.payment_intent_id}
                  </span>
                </div>
                <p className="text-[#635E55]">
                  Booking <span className="font-mono text-[#181614]">{pendingBooking.reference}</span>{' '}
                  ready. Confirm via test Stripe payment:
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onSimulatePayment}
                className="mt-3 w-full py-2.5 px-4 rounded bg-[#1B4D3E] hover:bg-[#143B2F] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors disabled:opacity-60"
              >
                {busy
                  ? 'Confirming Payment...'
                  : `Pay ${formatInr(pendingBooking.total_cents)} (Test Stripe Webhook)`}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCancelBooking(pendingBooking.id)}
                className="mt-2 w-full py-2 px-4 rounded border border-[#D8D1C4] hover:border-[#B43227] text-[#635E55] hover:text-[#8F241B] text-xs font-medium transition-colors disabled:opacity-60"
              >
                Cancel Reservation
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
