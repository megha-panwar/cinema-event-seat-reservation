import type { SeatItem } from '../types/boxOffice';

interface SeatButtonProps {
  seat: SeatItem;
  shaking: boolean;
  onSelect: (seat: SeatItem) => void;
}

export function SeatButton({ seat, shaking, onSelect }: SeatButtonProps) {
  const isBooked = seat.state === 'booked';
  const isMine = seat.state === 'held_by_me';
  const isOther = seat.state === 'held_by_other';
  const isVip = seat.tier === 'orchestra';

  const priceLabel = `€${(seat.price_cents / 100).toFixed(2)}`;
  const tierLabel = isVip ? 'Orchestra' : 'Grand Tier';

  let className =
    'relative w-9 h-9 rounded-t-lg rounded-b-sm font-mono tabular-nums text-xs flex items-center justify-center transition-all select-none ';

  if (shaking) {
    className += 'animate-seat-shake ';
  }

  if (isBooked) {
    className += 'seat-booked-hatch border border-[#B8B1A3] text-[#9A9284] cursor-not-allowed';
  } else if (isMine) {
    className +=
      'bg-[#1B4D3E] text-[#FFFDF9] border border-[#1B4D3E] ring-2 ring-[#1B4D3E]/25 font-semibold cursor-pointer';
  } else if (isOther) {
    className +=
      'bg-[#F6E7CE] text-[#8F5610] border border-dashed border-[#B97319] cursor-pointer';
  } else if (isVip) {
    className +=
      'bg-[#FFF8EB] text-[#181614] border border-[#9E7B3B] border-b-[3px] hover:-translate-y-0.5 hover:border-[#181614] cursor-pointer';
  } else {
    className +=
      'bg-[#FFFDF9] text-[#181614] border border-[#9A9284] border-b-[3px] hover:-translate-y-0.5 hover:border-[#181614] cursor-pointer';
  }

  return (
    <button
      type="button"
      disabled={isBooked}
      onClick={() => onSelect(seat)}
      title={`${seat.seat_code} · ${tierLabel} (${priceLabel})`}
      aria-label={`Seat ${seat.seat_code}, ${tierLabel}, ${seat.state.replace('_', ' ')}`}
      className={className}
    >
      {String(seat.seat_number).padStart(2, '0')}
      {isOther && (
        <span
          className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#B97319]"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
