import type { User } from '../types/boxOffice';

interface HeaderBarProps {
  user: User | null;
  showingSeatMap: boolean;
  onGoToShowtimes: () => void;
  onOpenMyTickets: () => void;
  onOpenAuthModal: (mode: 'login' | 'register') => void;
  onLogout: () => void;
}

export function HeaderBar({
  user,
  showingSeatMap,
  onGoToShowtimes,
  onOpenMyTickets,
  onOpenAuthModal,
  onLogout,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9] border-b border-[#D8D1C4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoToShowtimes}
            className="flex items-center gap-2 shrink-0 text-left"
          >
            <svg
              className="w-5 h-5 text-[#B43227]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
              <path d="M9 6v12" strokeDasharray="2 2" />
            </svg>
            <span className="font-editorial text-lg tracking-tight font-semibold text-[#181614]">
              BIGLIETTI
            </span>
          </button>

          <span className="hidden sm:inline-block h-4 w-px bg-[#D8D1C4]" />

          <span className="hidden sm:inline-block font-mono text-xs text-[#635E55]">
            Dehradun · Rajpur Road
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {showingSeatMap && (
            <button
              type="button"
              onClick={onGoToShowtimes}
              className="px-2.5 py-1.5 text-xs font-medium rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614] hover:border-[#181614]"
            >
              Showtimes
            </button>
          )}

          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenMyTickets}
                className="px-2.5 py-1.5 text-xs font-medium rounded border border-[#D8D1C4] bg-[#FFFDF9] text-[#181614] hover:border-[#181614]"
              >
                My Tickets
              </button>
              <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#EAE5DA] text-xs text-[#181614]">
                <span className="w-2 h-2 rounded-full bg-[#1B4D3E]" />
                <span className="font-medium">{user.name}</span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="px-2.5 py-1.5 text-xs font-medium text-[#635E55] hover:text-[#181614] border border-[#D8D1C4] rounded bg-[#FFFDF9]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="px-3 py-1.5 text-xs font-medium text-[#181614] border border-[#D8D1C4] hover:border-[#181614] rounded bg-[#FFFDF9]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="px-3 py-1.5 text-xs font-medium text-[#FFFDF9] bg-[#B43227] hover:bg-[#96271E] rounded"
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
