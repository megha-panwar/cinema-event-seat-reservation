import { useMemo, useState } from 'react';
import type { EventSummary } from '../types/boxOffice';
import {
  formatDateKey,
  formatDateTab,
  formatDuration,
  formatShowTime,
} from '../utils/formatters';
import { EmptyState } from './ui/EmptyState';
import { StatusBanner } from './ui/StatusBanner';

interface ShowtimesBrowserProps {
  events: EventSummary[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectShowtime: (event: EventSummary) => void;
}

export function ShowtimesBrowser({
  events,
  loading,
  error,
  onRetry,
  onSelectShowtime,
}: ShowtimesBrowserProps) {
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
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeDate =
    selectedDate && dateKeys.includes(selectedDate) ? selectedDate : (dateKeys[0] ?? '');

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return events.filter((evt) => {
      if (activeDate && formatDateKey(evt.starts_at) !== activeDate) return false;
      if (selectedScreen !== 'ALL' && evt.screen_name !== selectedScreen) return false;
      if (query) {
        const haystack = `${evt.title} ${evt.language} ${evt.format} ${evt.screen_name}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [events, activeDate, selectedScreen, searchQuery]);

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

  const hasActiveFilters = selectedScreen !== 'ALL' || searchQuery.trim() !== '';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Venue Banner */}
      <section className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#B43227]">
              <span>DEHRADUN · UTTARAKHAND</span>
              <span>•</span>
              <span>{screens.length || 2} AUDITORIUMS</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#181614] mt-1">
              Biglietti Cinema · Rajpur Road
            </h1>
            <p className="text-xs text-[#635E55] mt-1">
              Select a date and showtime below to inspect live Silver, Gold, and Platinum seat availability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <input
              type="search"
              aria-label="Search movies"
              placeholder="Search movie, language, screen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 px-3 py-1.5 text-xs rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614] placeholder:text-[#635E55]"
            />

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

      {error && <StatusBanner text={error} tone="error" onRetry={onRetry} />}

      {/* Movie Cards & Showtimes */}
      {loading ? (
        <div className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-8 text-center text-xs text-[#635E55]">
          Loading Dehradun showtimes...
        </div>
      ) : moviesMap.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-8 text-center space-y-3">
          <EmptyState
            title="No shows found"
            description="No upcoming shows match your current search, screen, and date selection."
            className="border-0 bg-transparent p-0"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedScreen('ALL');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded border border-[#181614] text-[#181614] hover:bg-[#EAE5DA]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {moviesMap.map((showtimes) => {
            const movie = showtimes[0];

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
                    <span className="text-[#635E55]">{formatDuration(movie.duration_minutes)}</span>
                  </div>
                  <h2 className="font-editorial text-2xl font-medium text-[#181614]">
                    {movie.title}
                  </h2>
                  <p className="text-xs text-[#635E55]">
                    {movie.venue_name}, {movie.city} · {movie.rows_count} rows × {movie.seats_per_row} seats
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {showtimes.map((show) => {
                    const lowSeats = show.available_seats_count <= 15;

                    return (
                      <button
                        key={show.id}
                        type="button"
                        onClick={() => onSelectShowtime(show)}
                        className="group px-4 py-2.5 rounded border border-[#9A9284] bg-[#F5F2EB]/60 hover:bg-[#FFFDF9] hover:border-[#B43227] transition-colors text-left min-w-[138px]"
                      >
                        <div className="font-mono tabular-nums text-sm font-semibold text-[#1B4D3E] group-hover:text-[#B43227]">
                          {formatShowTime(show.starts_at)}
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
