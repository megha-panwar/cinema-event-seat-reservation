import type { Booking } from '../types/boxOffice';
import { formatInr, formatShowDateTime } from '../utils/formatters';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';

interface MyTicketsModalProps {
  open: boolean;
  bookings: Booking[];
  loading: boolean;
  busy: boolean;
  onCancelBooking: (bookingId: number) => void;
  onClose: () => void;
}

const BOOKING_STATUS_CLASSES: Record<Booking['status'], string> = {
  confirmed: 'bg-[#EEF5F2] text-[#1B4D3E] border-[#1B4D3E]',
  pending: 'bg-[#F6E7CE] text-[#8F5610] border-[#B97319]',
  failed: 'bg-[#FDF2F0] text-[#8F241B] border-[#B43227]',
  expired: 'bg-[#EAE5DA] text-[#635E55] border-[#9A9284]',
  cancelled: 'bg-[#EAE5DA] text-[#635E55] border-[#9A9284]',
};

export function MyTicketsModal({
  open,
  bookings,
  loading,
  busy,
  onCancelBooking,
  onClose,
}: MyTicketsModalProps) {
  return (
    <Modal
      open={open}
      eyebrow="BIGLIETTI DEHRADUN"
      title="My Bookings & Tickets"
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-[#635E55] py-6 text-center">Loading your tickets...</p>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No tickets booked yet"
            description="Pick a showtime and lock seats to see your admission passes here."
          />
        ) : (
          bookings.map((b) => {
            const showTime = b.event ? formatShowDateTime(b.event.starts_at) : '';

            return (
              <div
                key={b.id}
                className="p-4 rounded border border-[#D8D1C4] bg-[#F5F2EB]/50 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#181614]">
                    {b.reference}
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase px-2 py-0.5 rounded border ${BOOKING_STATUS_CLASSES[b.status]}`}
                  >
                    {b.status}
                  </span>
                </div>

                <div>
                  <h4 className="font-editorial text-lg font-medium text-[#181614]">
                    {b.event?.title ?? 'Movie Ticket'}
                  </h4>
                  <p className="font-mono text-xs text-[#635E55]">
                    {b.event?.screen_name ?? 'Audi'} · {b.event?.venue_name ?? 'Biglietti Cinema'} ·{' '}
                    {showTime}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {b.seats.map((s) => (
                    <span
                      key={s.id}
                      className="font-mono text-xs px-2 py-0.5 rounded bg-[#FFFDF9] border border-[#D8D1C4] text-[#181614]"
                    >
                      {s.seat_code} · {s.tier.toUpperCase()}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#EAE5DA] flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[#635E55] mr-2">
                      {b.status === 'confirmed' ? 'Total Paid' : 'Total Amount'}
                    </span>
                    <span className="font-mono font-semibold text-[#181614]">
                      {formatInr(b.total_cents)}
                    </span>
                  </div>

                  {b.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onCancelBooking(b.id)}
                      className="px-2.5 py-1 rounded border border-[#D8D1C4] hover:border-[#B43227] text-[#8F241B] font-medium disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
}
