import { useCallback, useRef } from 'react';
import { AuditoriumMap } from './components/AuditoriumMap';
import { AuthModal } from './components/AuthModal';
import { HeaderBar } from './components/HeaderBar';
import { MyTicketsModal } from './components/MyTicketsModal';
import { ShowtimesBrowser } from './components/ShowtimesBrowser';
import { TicketStub } from './components/TicketStub';
import { useAuth } from './hooks/useAuth';
import { useBoxOffice } from './hooks/useBoxOffice';

export default function App() {
  const sessionClearedRef = useRef<() => void>(() => {});
  const onSessionChanged = useCallback(() => {
    sessionClearedRef.current();
  }, []);

  const auth = useAuth(onSessionChanged);
  const openLoginModal = useCallback(() => auth.openAuthModal('login'), [auth]);

  const boxOffice = useBoxOffice({
    token: auth.token,
    openLoginModal,
    onUnauthorized: auth.handleUnauthorized,
  });

  sessionClearedRef.current = boxOffice.handleSessionCleared;

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#181614] font-sans">
      <HeaderBar
        user={auth.user}
        showingSeatMap={boxOffice.selectedEventId !== null || boxOffice.isNotFound}
        onGoToShowtimes={boxOffice.handleBackToShowtimes}
        onOpenMyTickets={() => void boxOffice.handleOpenMyTickets()}
        onOpenAuthModal={auth.openAuthModal}
        onLogout={() => void auth.handleLogout()}
      />

      {boxOffice.isNotFound ? (
        <main className="max-w-xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-8 text-center space-y-3">
            <p className="font-mono text-xs uppercase tracking-wider text-[#B43227]">404 · NOT FOUND</p>
            <h1 className="font-editorial text-2xl font-medium text-[#181614]">
              Page not found
            </h1>
            <p className="text-xs text-[#635E55]">
              The showtime or route you requested does not exist.
            </p>
            <button
              type="button"
              onClick={boxOffice.handleBackToShowtimes}
              className="mt-2 px-4 py-2 rounded bg-[#B43227] hover:bg-[#96271E] text-[#FFFDF9] text-xs font-medium"
            >
              Back to Dehradun Showtimes
            </button>
          </div>
        </main>
      ) : boxOffice.selectedEventId === null ? (
        <ShowtimesBrowser
          events={boxOffice.events}
          loading={boxOffice.eventsLoading}
          error={boxOffice.eventsError}
          onRetry={() => void boxOffice.loadEvents()}
          onSelectShowtime={boxOffice.handleSelectShowtime}
        />
      ) : (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <AuditoriumMap
            event={boxOffice.activeEvent}
            seats={boxOffice.seats}
            shakingSeats={boxOffice.shakingSeats}
            banner={boxOffice.banner}
            onBackToShowtimes={boxOffice.handleBackToShowtimes}
            onDismissBanner={() => boxOffice.setBanner(null)}
            onSeatClick={(seat) => void boxOffice.handleSeatClick(seat)}
          />

          <TicketStub
            event={boxOffice.activeEvent}
            user={auth.user}
            myHeldSeats={boxOffice.myHeldSeats}
            holdExpiresAt={boxOffice.holdExpiresAt}
            holdTtlSeconds={boxOffice.holdTtlSeconds}
            maxSeatsPerBooking={boxOffice.maxSeatsPerBooking}
            bookingFeeCents={boxOffice.bookingFeeCents}
            pendingBooking={boxOffice.pendingBooking}
            confirmedBooking={boxOffice.confirmedBooking}
            busy={boxOffice.busy}
            onHoldExpired={boxOffice.handleHoldExpired}
            onReleaseSeat={(id) => void boxOffice.handleReleaseSeat(id)}
            onReleaseAll={() => void boxOffice.handleReleaseAll()}
            onCreateBooking={() => void boxOffice.handleCreateBooking()}
            onCancelBooking={(id) => void boxOffice.handleCancelBooking(id)}
            onSimulatePayment={() => void boxOffice.handleSimulatePayment()}
            onResetConfirmed={() => boxOffice.setConfirmedBooking(null)}
            onOpenAuthModal={openLoginModal}
          />
        </main>
      )}

      <AuthModal
        open={auth.authModalOpen}
        initialMode={auth.authModalMode}
        busy={auth.authBusy}
        error={auth.authError}
        onClose={() => auth.setAuthModalOpen(false)}
        onClearError={auth.clearAuthError}
        onLogin={auth.handleLogin}
        onRegister={auth.handleRegister}
      />

      <MyTicketsModal
        open={boxOffice.ticketsOpen}
        bookings={boxOffice.myBookings}
        loading={boxOffice.ticketsLoading}
        busy={boxOffice.busy}
        onCancelBooking={(id) => void boxOffice.handleCancelBooking(id)}
        onClose={() => boxOffice.setTicketsOpen(false)}
      />
    </div>
  );
}
