import type { SeatTier } from '../types/boxOffice';

export const CINEMA_TIMEZONE = 'Asia/Kolkata';

export const TIER_LABELS: Record<SeatTier, string> = {
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
};

export function formatInr(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? `₹${rupees}` : `₹${rupees.toFixed(2)}`;
}

export function formatDateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CINEMA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatDateTab(dateKey: string): { top: string; bottom: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1, d, 6, 30, 0));
  const now = new Date();
  const todayKey = formatDateKey(now.toISOString());
  const tomorrowKey = formatDateKey(new Date(now.getTime() + 86_400_000).toISOString());

  const shortDate = target.toLocaleDateString('en-IN', {
    timeZone: CINEMA_TIMEZONE,
    day: '2-digit',
    month: 'short',
  });
  if (dateKey === todayKey) return { top: 'TODAY', bottom: shortDate };
  if (dateKey === tomorrowKey) return { top: 'TOMORROW', bottom: shortDate };
  return {
    top: target
      .toLocaleDateString('en-IN', { timeZone: CINEMA_TIMEZONE, weekday: 'short' })
      .toUpperCase(),
    bottom: shortDate,
  };
}

export function formatShowDateTime(iso: string, includeWeekday = false): string {
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: CINEMA_TIMEZONE,
    ...(includeWeekday ? { weekday: 'short' as const } : {}),
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatShowTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: CINEMA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}
