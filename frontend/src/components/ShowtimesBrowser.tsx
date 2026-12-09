import { useMemo, useState } from 'react';
import type { EventSummary } from '../types/boxOffice';

interface ShowtimesBrowserProps {
  events: EventSummary[];
  loading: boolean;
  onSelectShowtime: (event: EventSummary) => void;
}

function formatDateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateTab(dateKey: string): { top: string; bottom: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const todayKey = formatDateKey(now.toISOString());
  const tmrw = new Date(now);
  tmrw.setDate(now.getDate() + 1);
  const tomorrowKey = formatDateKey(tmrw.toISOString());

  const shortDate = target.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  if (dateKey === todayKey) return { top: 'TODAY', bottom: shortDate };
  if (dateKey === tomorrowKey) return { top: 'TOMORROW', bottom: shortDate };
  return {
    top: target.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase(),
    bottom: shortDate,
  };
}

export function ShowtimesBrowser({ events, loading, onSelectShowtime }: ShowtimesBrowserProps) {
  const dateKeys = useMemo(
    () => Array.from(new Set(events.map((e) => formatDateKey(e.starts_at)))).sort(),
    [events]
  );

  const screens = useMemo(
    () => Array.from(new Set(events.map((e) => e.screen_name))).sort(),
    [events]
  );

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedScreen, setSelectedScreen] = useState<string>('ALL');

  const activeDate = selectedDate && dateKeys.includes(selectedDate) ? selectedDate : dateKeys[0] ?? '';

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      if (activeDate && formatDateKey(evt.starts_at) !== activeDate) return false;
      if (selectedScreen !== 'ALL' && evt.screen_name !== selectedScreen) return false;
      return true;
    });
  }, [events, activeDate, selectedScreen]);

  const moviesMap = useMemo(() => {
    const grouped = new Map<string, EventSummary[]>();
    for (const evt of filteredEvents) {
      const key = `${evt.title}__${evt.language}__${evt.format}`;
      const list = grouped.get(key) ?? [];
      list.push(evt);
      grouped.set(key, list);
    }
    return Array.from(grouped.values());
  }, [filteredEvents]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Venue Banner */}
      <section className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#B43227]">
              <span>DEHRADUN · UTTARAKHAND</span>
              <span>•</span>
              <span>2 AUDITORIUMS</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#181614] mt-1">
              Biglietti Cinema · Rajpur Road
            </h1>
            <p className="text-xs text-[#635E55] mt-1">
              Select a date and showtime below to view live Silver (₹180), Gold (₹260), and Platinum (₹380) seats.
            </p>
          </div>

          {/* Room / Audi Filter */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedScreen('ALL')}
              className={
                selectedScreen === 'ALL'
                  ? 'px-3 py-1.5 rounded border bg-[#181614] text-[#FFFDF9] border-[#181614] font-medium'
                  : 'px-3 py-1.5 rounded border bg-[#F5F2EB] text-[#635E55] border-[#D8D1C4] hover:text-[#181614]'
              }
            >
              All Rooms
            </button>
            {screens.map((screen) => (
              <button
                key={screen}
                type="button"
                onClick={() => setSelectedScreen(screen)}
                className={
                  selectedScreen === screen
                    ? 'px-3 py-1.5 rounded border bg-[#181614] text-[#FFFDF9] border-[#181614] font-medium'
                    : 'px-3 py-1.5 rounded border bg-[#F5F2EB] text-[#635E55] border-[#D8D1C4] hover:text-[#181614]'
                }
              >
                {screen}
              </button>
            ))}
          </div>
        </div>

        {/* Date Selector Tabs */}
        {dateKeys.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#EAE5DA] flex items-center gap-2 overflow-x-auto">
            {dateKeys.map((dk) => {
              const label = formatDateTab(dk);
              const active = dk === activeDate;
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => setSelectedDate(dk)}
                  className={
                    active
                      ? 'px-4 py-2 rounded border bg-[#B43227] text-[#FFFDF9] border-[#B43227] text-left shrink-0'
                      : 'px-4 py-2 rounded border bg-[#F5F2EB] text-[#181614] border-[#D8D1C4] hover:border-[#181614] text-left shrink-0'
                  }
                >
                  <div className="font-mono text-[11px] uppercase tracking-wider opacity-85">
                    {label.top}
                  </div>
                  <div className="text-xs font-semibold mt-0.5">{label.bottom}</div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Movie Cards & Showtimes */}
      {loading ? (
        <div className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-8 text-center text-xs text-[#635E55]">
          Loading Dehradun showtimes...
        </div>
      ) : moviesMap.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-8 text-center text-xs text-[#635E55]">
          No shows scheduled for this screen and date filter.
        </div>
      ) : (
        <div className="space-y-4">
          {moviesMap.map((showtimes) => {
            const movie = showtimes[0];
            const hours = Math.floor(movie.duration_minutes / 60);
            const mins = movie.duration_minutes % 60;

            return (
              <article
                key={`${movie.title}-${movie.language}-${movie.format}`}
                className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#EAE5DA] text-[#181614] font-semibold">
                      {movie.certificate}
                    </span>
                    <span className="text-[#635E55]">{movie.language}</span>
                    <span className="text-[#D8D1C4]">•</span>
                    <span className="text-[#635E55]">{movie.format}</span>
                    <span className="text-[#D8D1C4]">•</span>
                    <span className="text-[#635E55]">
                      {hours}h {mins}m
                    </span>
                  </div>
                  <h2 className="font-editorial text-2xl font-medium text-[#181614]">
                    {movie.title}
                  </h2>
                  <p className="text-xs text-[#635E55]">
                    {movie.venue_name}, {movie.city} · Silver ₹180 · Gold ₹260 · Platinum ₹380
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {showtimes.map((show) => {
                    const timeStr = new Date(show.starts_at).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    });
                    const lowSeats = show.available_seats_count <= 15;

                    return (
                      <button
                        key={show.id}
                        type="button"
                        onClick={() => onSelectShowtime(show)}
                        className="group px-4 py-2.5 rounded border border-[#9A9284] bg-[#F5F2EB]/60 hover:bg-[#FFFDF9] hover:border-[#B43227] transition-colors text-left min-w-[138px]"
                      >
                        <div className="font-mono tabular-nums text-sm font-semibold text-[#1B4D3E] group-hover:text-[#B43227]">
                          {timeStr}
                        </div>
                        <div className="text-[11px] font-mono text-[#635E55] mt-0.5">
                          {show.screen_name.split(' · ')[0]} ·{' '}
                          <span className={lowSeats ? 'text-[#B43227] font-semibold' : ''}>
                            {show.available_seats_count} seats
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
