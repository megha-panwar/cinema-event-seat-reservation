import { formatInr } from '../api/client';
import type { Booking } from '../types/boxOffice';

interface MyTicketsModalProps {
  open: boolean;
  bookings: Booking[];
  loading: boolean;
  onClose: () => void;
}

export function MyTicketsModal({ open, bookings, loading, onClose }: MyTicketsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#181614]/45 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-6 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[#D8D1C4]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#635E55]">
              BIGLIETTI DEHRADUN
            </p>
            <h3 className="font-editorial text-xl font-medium text-[#181614]">My Bookings & Tickets</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-base text-[#635E55] hover:text-[#181614] px-2"
          >
            ×
          </button>
        </div>

        <div className="mt-4 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <p className="text-xs text-[#635E55] py-6 text-center">Loading your tickets...</p>
          ) : bookings.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#D8D1C4] rounded bg-[#F5F2EB]/60">
              <p className="text-xs font-medium text-[#181614]">No tickets booked yet</p>
              <p className="text-xs text-[#635E55] mt-1">
                Pick a showtime and lock seats to see your admission passes here.
              </p>
            </div>
          ) : (
            bookings.map((b) => {
              const showTime = b.event
                ? new Date(b.event.starts_at).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })
                : '';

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
                      className={
                        b.status === 'confirmed'
                          ? 'font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-[#EEF5F2] text-[#1B4D3E] border border-[#1B4D3E]'
                          : 'font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-[#F6E7CE] text-[#8F5610] border border-[#B97319]'
                      }
                    >
                      {b.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-editorial text-lg font-medium text-[#181614]">
                      {b.event?.title ?? 'Movie Ticket'}
                    </h4>
                    <p className="font-mono text-xs text-[#635E55]">
                      {b.event?.screen_name ?? 'Audi'} · {b.event?.venue_name ?? 'Biglietti Cinema'} · {showTime}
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

                  <div className="pt-2 border-t border-[#EAE5DA] flex items-center justify-between text-xs">
                    <span className="text-[#635E55]">Total Paid</span>
                    <span className="font-mono font-semibold text-[#181614]">
                      {formatInr(b.total_cents)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
