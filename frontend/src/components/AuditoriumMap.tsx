import type { EventSummary, SeatItem } from '../types/boxOffice';
import { SeatButton } from './SeatButton';

interface AuditoriumMapProps {
  event: EventSummary | null;
  seats: SeatItem[];
  shakingSeats: string[];
  banner: { text: string; tone: 'error' | 'success' } | null;
  onBackToShowtimes: () => void;
  onDismissBanner: () => void;
  onSeatClick: (seat: SeatItem) => void;
}

export function AuditoriumMap({
  event,
  seats,
  shakingSeats,
  banner,
  onBackToShowtimes,
  onDismissBanner,
  onSeatClick,
}: AuditoriumMapProps) {
  const rows = Array.from(new Set(seats.map((s) => s.row_label))).sort();

  const formattedDate = event
    ? new Date(event.starts_at).toLocaleString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : '';

  return (
    <section className="lg:col-span-7 bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-4 sm:p-6">
      <div className="mb-3">
        <button
          type="button"
          onClick={onBackToShowtimes}
          className="font-mono text-xs text-[#635E55] hover:text-[#181614] inline-flex items-center gap-1"
        >
          ← Back to Dehradun Showtimes
        </button>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#D8D1C4]">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#B43227]">
            {event ? `${event.screen_name} · ${event.venue_name}, ${event.city}` : 'Loading screen...'}
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#181614] mt-0.5">
            {event?.title ?? 'Loading movie...'}
          </h1>
        </div>
        {event && (
          <div className="text-left sm:text-right">
            <p className="font-mono tabular-nums text-xs text-[#181614] font-medium uppercase">
              {formattedDate}
            </p>
            <p className="text-xs text-[#635E55] mt-0.5">
              {event.available_seats_count} of {event.total_seats_count} seats available
            </p>
          </div>
        )}
      </div>

      {banner && (
        <div
          className={
            banner.tone === 'success'
              ? 'mt-4 px-3 py-2 rounded border text-xs flex items-center justify-between gap-2 bg-[#EEF5F2] border-[#1B4D3E] text-[#1B4D3E]'
              : 'mt-4 px-3 py-2 rounded border text-xs flex items-center justify-between gap-2 bg-[#FDF2F0] border-[#B43227] text-[#8F241B]'
          }
          role="status"
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={onDismissBanner}
            className="font-mono text-xs opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Cinema Screen Proscenium */}
      <div className="mt-5 mb-6 flex flex-col items-center">
        <svg className="w-full max-w-md h-10 text-[#9A9284]" viewBox="0 0 400 40" fill="none" aria-hidden="true">
          <path d="M24 32 Q200 4 376 32" stroke="currentColor" strokeWidth="2" />
          <path d="M24 32 Q200 4 376 32 L364 39 Q200 14 36 39 Z" fill="#EAE5DA" />
        </svg>
        <span className="font-mono text-xs tracking-widest uppercase text-[#635E55] -mt-2">
          {event?.stage_label ?? 'SCREEN THIS WAY'}
        </span>
      </div>

      {/* Seat Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[460px] flex flex-col items-center gap-2">
          {rows.map((rowLabel) => {
            const rowSeats = seats
              .filter((s) => s.row_label === rowLabel)
              .sort((a, b) => a.seat_number - b.seat_number);

            return (
              <div key={rowLabel} className="w-full flex flex-col items-center">
                {rowLabel === 'A' && <TierDivider label="SILVER · ₹180 (FRONT)" />}
                {rowLabel === 'C' && <TierDivider label="GOLD · ₹260 (EXECUTIVE)" className="mt-3" />}
                {rowLabel === 'E' && <TierDivider label="PLATINUM · ₹380 (RECLINER)" className="mt-3" />}

                <div className="flex items-center gap-1.5">
                  <span className="w-5 text-center font-mono text-xs text-[#635E55]">
                    {rowLabel}
                  </span>

                  {rowSeats.map((seat) => (
                    <div key={seat.id} className="flex items-center">
                      {seat.seat_number === 6 && <div className="w-5 shrink-0" />}
                      <SeatButton
                        seat={seat}
                        shaking={shakingSeats.includes(seat.seat_code)}
                        onSelect={onSeatClick}
                      />
                    </div>
                  ))}

                  <span className="w-5 text-center font-mono text-xs text-[#635E55]">
                    {rowLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-[#D8D1C4] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#635E55]">
        <LegendSwatch boxClass="bg-[#FFFDF9] border-[#9A9284] border-b-[3px]" label="Silver (₹180)" />
        <LegendSwatch boxClass="bg-[#FFF8EB] border-[#9E7B3B] border-b-[3px]" label="Gold (₹260)" />
        <LegendSwatch boxClass="bg-[#F9F2F4] border-[#6B2D3D] border-b-[3px]" label="Platinum (₹380)" />
        <LegendSwatch boxClass="bg-[#1B4D3E] border-[#1B4D3E]" label="Selected" />
        <LegendSwatch boxClass="bg-[#F6E7CE] border-dashed border-[#B97319]" label="Held (Other)" />
        <LegendSwatch boxClass="seat-booked-hatch border-[#B8B1A3]" label="Sold" />
      </div>
    </section>
  );
}

function TierDivider({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div className={`w-full flex items-center gap-3 px-6 mb-2 ${className}`}>
      <span className="flex-1 h-px bg-[#D8D1C4]" />
      <span className="font-mono text-xs tracking-wider text-[#635E55]">{label}</span>
      <span className="flex-1 h-px bg-[#D8D1C4]" />
    </div>
  );
}

function LegendSwatch({ boxClass, label }: { boxClass: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`inline-block w-4 h-4 rounded-t rounded-b-[2px] border ${boxClass}`} />
      <span>{label}</span>
    </div>
  );
}
