import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError, api } from './api/client';
import { AuditoriumMap } from './components/AuditoriumMap';
import { AuthModal } from './components/AuthModal';
import { HeaderBar } from './components/HeaderBar';
import { MyTicketsModal } from './components/MyTicketsModal';
import { ShowtimesBrowser } from './components/ShowtimesBrowser';
import { TicketStub } from './components/TicketStub';
import type { Booking, EventSummary, SeatItem, User } from './types/boxOffice';

const TOKEN_STORAGE_KEY = 'biglietti_token';
const USER_STORAGE_KEY = 'biglietti_user';

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [activeEvent, setActiveEvent] = useState<EventSummary | null>(null);
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [holdExpiresAt, setHoldExpiresAt] = useState<string | null>(null);
  const [bookingFeeCents, setBookingFeeCents] = useState<number>(2500);

  const [pendingBooking, setPendingBooking] = useState<Booking | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const [shakingSeats, setShakingSeats] = useState<string[]>([]);
  const [banner, setBanner] = useState<{ text: string; tone: 'error' | 'success' } | null>(null);
  const [busy, setBusy] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [ticketsOpen, setTicketsOpen] = useState(false);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);

  const persistAuth = (nextUser: User | null, nextToken: string | null) => {
    setUser(nextUser);
    setToken(nextToken);
    if (nextUser && nextToken) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  };

  const loadEvents = useCallback(async () => {
    try {
      const res = await api.getEvents();
      setEvents(res.events);
    } catch {
      setBanner({ text: 'Unable to reach Laravel API. Ensure backend is running.', tone: 'error' });
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const refreshSeatMap = useCallback(async () => {
    if (!selectedEventId) return;
    try {
      const data = await api.getSeatMap(selectedEventId, token);
      setActiveEvent(data.event);
      setSeats(data.seats);
      setHoldExpiresAt(data.hold_expires_at);
      setBookingFeeCents(data.booking_fee_cents);
    } catch {
      // Keep UI responsive across transient polling errors
    }
  }, [selectedEventId, token]);

  useEffect(() => {
    if (!selectedEventId) return;
    void refreshSeatMap();
    const timer = window.setInterval(() => {
      void refreshSeatMap();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [selectedEventId, refreshSeatMap]);

  const openAuthModal = (mode: 'login' | 'register') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleLogin = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await api.login(email, password);
      persistAuth(res.user, res.token);
      setPendingBooking(null);
      setConfirmedBooking(null);
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (name: string, email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await api.register(name, email, password);
      persistAuth(res.user, res.token);
      setPendingBooking(null);
      setConfirmedBooking(null);
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await api.logout(token).catch(() => {});
    }
    persistAuth(null, null);
    setPendingBooking(null);
    setConfirmedBooking(null);
  };

  const handleOpenMyTickets = async () => {
    if (!token) {
      openAuthModal('login');
      return;
    }
    setTicketsOpen(true);
    setTicketsLoading(true);
    try {
      const res = await api.getBookings(token);
      setMyBookings(res.bookings);
    } finally {
      setTicketsLoading(false);
    }
  };

  const triggerShake = (codes: string[]) => {
    setShakingSeats(codes);
    window.setTimeout(() => setShakingSeats([]), 280);
  };

  const handleSeatClick = async (seat: SeatItem) => {
    if (!selectedEventId) return;
    if (!token) {
      openAuthModal('login');
      return;
    }

    setConfirmedBooking(null);
    setPendingBooking(null);
    setBanner(null);

    try {
      if (seat.state === 'held_by_me') {
        await api.releaseHold(selectedEventId, [seat.id], token);
      } else {
        await api.acquireHold(selectedEventId, [seat.id], token);
      }
      await refreshSeatMap();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        const codes = err.conflictingSeats.length > 0 ? err.conflictingSeats : [seat.seat_code];
        triggerShake(codes);
        setBanner({ text: err.message, tone: 'error' });
        await refreshSeatMap();
      }
    }
  };

  const handleReleaseSeat = async (seatId: number) => {
    if (!selectedEventId || !token) return;
    setBusy(true);
    try {
      await api.releaseHold(selectedEventId, [seatId], token);
      setPendingBooking(null);
      await refreshSeatMap();
    } finally {
      setBusy(false);
    }
  };

  const handleReleaseAll = async () => {
    if (!selectedEventId || !token) return;
    setBusy(true);
    try {
      await api.releaseHold(selectedEventId, [], token);
      setPendingBooking(null);
      await refreshSeatMap();
    } finally {
      setBusy(false);
    }
  };

  const myHeldSeats = seats.filter((s) => s.state === 'held_by_me');

  const handleCreateBooking = async () => {
    if (!selectedEventId || !token || myHeldSeats.length === 0) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await api.createBooking(
        selectedEventId,
        myHeldSeats.map((s) => s.id),
        token
      );
      setPendingBooking(res.booking);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setBanner({ text: err.message, tone: 'error' });
        await refreshSeatMap();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSimulatePayment = async () => {
    if (!token || !pendingBooking) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await api.simulatePayment(pendingBooking.id, token);
      setConfirmedBooking(res.booking);
      setPendingBooking(null);
      setBanner({
        text: `Ticket ${res.booking.reference} confirmed! View anytime under My Tickets.`,
        tone: 'success',
      });
      await refreshSeatMap();
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setBanner({ text: err.message, tone: 'error' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSelectShowtime = (evt: EventSummary) => {
    setSelectedEventId(evt.id);
    setActiveEvent(evt);
    setPendingBooking(null);
    setConfirmedBooking(null);
    setBanner(null);
  };

  const handleBackToShowtimes = () => {
    setSelectedEventId(null);
    setActiveEvent(null);
    setSeats([]);
    setPendingBooking(null);
    setConfirmedBooking(null);
    setBanner(null);
    void loadEvents();
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#181614] font-sans">
      <HeaderBar
        user={user}
        showingSeatMap={selectedEventId !== null}
        onGoToShowtimes={handleBackToShowtimes}
        onOpenMyTickets={() => void handleOpenMyTickets()}
        onOpenAuthModal={openAuthModal}
        onLogout={() => void handleLogout()}
      />

      {selectedEventId === null ? (
        <ShowtimesBrowser
          events={events}
          loading={eventsLoading}
          onSelectShowtime={handleSelectShowtime}
        />
      ) : (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <AuditoriumMap
            event={activeEvent}
            seats={seats}
            shakingSeats={shakingSeats}
            banner={banner}
            onBackToShowtimes={handleBackToShowtimes}
            onDismissBanner={() => setBanner(null)}
            onSeatClick={(seat) => void handleSeatClick(seat)}
          />

          <TicketStub
            event={activeEvent}
            user={user}
            myHeldSeats={myHeldSeats}
            holdExpiresAt={holdExpiresAt}
            bookingFeeCents={bookingFeeCents}
            pendingBooking={pendingBooking}
            confirmedBooking={confirmedBooking}
            busy={busy}
            onReleaseSeat={(id) => void handleReleaseSeat(id)}
            onReleaseAll={() => void handleReleaseAll()}
            onCreateBooking={() => void handleCreateBooking()}
            onSimulatePayment={() => void handleSimulatePayment()}
            onResetConfirmed={() => setConfirmedBooking(null)}
            onOpenAuthModal={() => openAuthModal('login')}
          />
        </main>
      )}

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        busy={authBusy}
        error={authError}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />

      <MyTicketsModal
        open={ticketsOpen}
        bookings={myBookings}
        loading={ticketsLoading}
        onClose={() => setTicketsOpen(false)}
      />
    </div>
  );
}
