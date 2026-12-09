import type { EventSummary, User } from '../types/boxOffice';

interface HeaderBarProps {
  events: EventSummary[];
  selectedEventId: number | null;
  onSelectEvent: (id: number) => void;
  user: User | null;
  onQuickSwitchDemoUser: (email: string) => void;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  authBusy: boolean;
}

export function HeaderBar({
  events,
  selectedEventId,
  onSelectEvent,
  user,
  onQuickSwitchDemoUser,
  onOpenAuthModal,
  onLogout,
  authBusy,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9] border-b border-[#D8D1C4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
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
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-[#D8D1C4]" />

          <nav className="flex items-center gap-1.5 overflow-x-auto" aria-label="Events">
            {events.map((evt, idx) => {
              const active = evt.id === selectedEventId;
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => onSelectEvent(evt.id)}
                  className={
                    active
                      ? 'px-2.5 py-1 text-xs font-medium rounded border bg-[#181614] text-[#FFFDF9] border-[#181614] whitespace-nowrap'
                      : 'px-2.5 py-1 text-xs font-medium rounded border bg-[#FFFDF9] text-[#635E55] border-[#D8D1C4] hover:text-[#181614] whitespace-nowrap'
                  }
                >
                  {String(idx + 1).padStart(2, '0')}. {evt.title}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F5F2EB] border border-[#D8D1C4] text-xs text-[#635E55]">
            <span className="w-2 h-2 rounded-full bg-[#1B4D3E]" />
            <span className="font-mono tabular-nums">Redis Sync · Live</span>
          </div>

          <div className="flex items-center bg-[#F5F2EB] border border-[#D8D1C4] rounded p-0.5 text-xs">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => onQuickSwitchDemoUser('alice@example.com')}
              className={
                user?.email === 'alice@example.com'
                  ? 'px-2.5 py-1 rounded font-medium bg-[#FFFDF9] text-[#181614] border border-[#D8D1C4]'
                  : 'px-2.5 py-1 rounded font-medium text-[#635E55] hover:text-[#181614]'
              }
            >
              Alice R.
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => onQuickSwitchDemoUser('bob@example.com')}
              className={
                user?.email === 'bob@example.com'
                  ? 'px-2.5 py-1 rounded font-medium bg-[#FFFDF9] text-[#181614] border border-[#D8D1C4]'
                  : 'px-2.5 py-1 rounded font-medium text-[#635E55] hover:text-[#181614]'
              }
            >
              Bob M.
            </button>
          </div>

          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-block px-2.5 py-1 text-xs font-medium text-[#635E55] hover:text-[#181614] border border-[#D8D1C4] rounded bg-[#FFFDF9]"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-2.5 py-1 text-xs font-medium text-[#FFFDF9] bg-[#B43227] hover:bg-[#96271E] rounded"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
