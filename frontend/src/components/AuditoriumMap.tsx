import { useMemo } from 'react';
import type { EventSummary, SeatItem, SeatTier } from '../types/boxOffice';
import { TIER_LABELS, formatInr, formatShowDateTime } from '../utils/formatters';
import { SeatButton } from './SeatButton';
import { StatusBanner } from './ui/StatusBanner';

interface AuditoriumMapProps {
  event: EventSummary | null;
  seats: SeatItem[];
  shakingSeats: string[];
  banner: { text: string; tone: 'error' | 'success' } | null;
  onBackToShowtimes: () => void;
  onDismissBanner: () => void;
  onSeatClick: (seat: SeatItem) => void;
}

const TIER_SUBTITLES: Record<SeatTier, string> = {
  silver: 'FRONT',
  gold: 'EXECUTIVE',
  platinum: 'RECLINER',
};

const TIER_SWATCH_CLASSES: Record<SeatTier, string> = {
  silver: 'bg-[#FFFDF9] border-[#9A9284] border-b-[3px]',
  gold: 'bg-[#FFF8EB] border-[#9E7B3B] border-b-[3px]',
  platinum: 'bg-[#F9F2F4] border-[#6B2D3D] border-b-[3px]',
};

export function AuditoriumMap({
  event,
  seats,
  shakingSeats,
  banner,
  onBackToShowtimes,
  onDismissBanner,
  onSeatClick,
}: AuditoriumMapProps) {
  const rows = useMemo(() => Array.from(new Set(seats.map((s) => s.row_label))).sort(), [seats]);

  const tierSummary = useMemo(() => {
    const map = new Map<SeatTier, number>();
    for (const seat of seats) {
      if (!map.has(seat.tier)) {
        map.set(seat.tier, seat.price_cents);
      }
    }
    return Array.from(map.entries()).map(([tier, priceCents]) => ({ tier, priceCents }));
  }, [seats]);

  const formattedDate = event ? formatShowDateTime(event.starts_at, true) : '';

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
        <StatusBanner
          text={banner.text}
          tone={banner.tone}
          onDismiss={onDismissBanner}
          className="mt-4"
        />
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
      <p className="sm:hidden text-center font-mono text-[11px] text-[#635E55] mb-2">
        ← Swipe auditorium to view all seats →
      </p>
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[460px] flex flex-col items-center gap-2">
          {rows.map((rowLabel, rowIndex) => {
            const rowSeats = seats
              .filter((s) => s.row_label === rowLabel)
              .sort((a, b) => a.seat_number - b.seat_number);

            const prevRowLabel = rowIndex > 0 ? rows[rowIndex - 1] : null;
            const prevTier = prevRowLabel
              ? seats.find((s) => s.row_label === prevRowLabel)?.tier
              : null;
            const currentTier = rowSeats[0]?.tier;
            const currentPrice = rowSeats[0]?.price_cents ?? 0;
            const showTierHeader = currentTier && currentTier !== prevTier;
            const aisleAfterIndex = Math.floor(rowSeats.length / 2);

            return (
              <div key={rowLabel} className="w-full flex flex-col items-center">
                {showTierHeader && (
                  <TierDivider
                    label={`${TIER_LABELS[currentTier].toUpperCase()} · ${formatInr(currentPrice)} (${TIER_SUBTITLES[currentTier]})`}
                    className={rowIndex > 0 ? 'mt-3' : ''}
                  />
                )}

                <div className="flex items-center gap-1.5">
                  <span className="w-5 text-center font-mono text-xs text-[#635E55]">
                    {rowLabel}
                  </span>

                  {rowSeats.map((seat, seatIdx) => (
                    <div key={seat.id} className="flex items-center">
                      {aisleAfterIndex > 0 && seatIdx === aisleAfterIndex && (
                        <div className="w-5 shrink-0" />
                      )}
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
        {tierSummary.map(({ tier, priceCents }) => (
          <LegendSwatch
            key={tier}
            boxClass={TIER_SWATCH_CLASSES[tier]}
            label={`${TIER_LABELS[tier]} (${formatInr(priceCents)})`}
          />
        ))}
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
