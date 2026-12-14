import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError, api } from '../api/client';
import type { Booking, EventSummary, SeatItem } from '../types/boxOffice';

interface UseBoxOfficeOptions {
  token: string | null;
  openLoginModal: () => void;
  onUnauthorized: () => void;
}

interface ParsedRoute {
  eventId: number | null;
  notFound: boolean;
}

function parseBrowserRoute(pathname: string): ParsedRoute {
  if (pathname === '/' || pathname === '') {
    return { eventId: null, notFound: false };
  }
  const match = /^\/shows\/(\d+)\/?$/.exec(pathname);
  if (match) {
    return { eventId: Number(match[1]), notFound: false };
  }
  return { eventId: null, notFound: true };
}

export function useBoxOffice({ token, openLoginModal, onUnauthorized }: UseBoxOfficeOptions) {
  const initialRoute = parseBrowserRoute(window.location.pathname);

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);

  const [isNotFound, setIsNotFound] = useState(initialRoute.notFound);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(initialRoute.eventId);
  const [activeEvent, setActiveEvent] = useState<EventSummary | null>(null);
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [holdExpiresAt, setHoldExpiresAt] = useState<string | null>(null);
  const [holdTtlSeconds, setHoldTtlSeconds] = useState<number>(600);
  const [maxSeatsPerBooking, setMaxSeatsPerBooking] = useState<number>(6);
  const [bookingFeeCents, setBookingFeeCents] = useState<number>(2500);

  const [pendingBooking, setPendingBooking] = useState<Booking | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const [shakingSeats, setShakingSeats] = useState<string[]>([]);
  const [banner, setBanner] = useState<{ text: string; tone: 'error' | 'success' } | null>(null);
  const [busy, setBusy] = useState(false);

  const [ticketsOpen, setTicketsOpen] = useState(false);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);

  const loadEvents = useCallback(async () => {
    setEventsError(null);
    try {
      const res = await api.getEvents();
      setEvents(res.events);
    } catch {
      const msg = 'Unable to reach Laravel API. Ensure backend is running.';
      setEventsError(msg);
      setBanner({ text: msg, tone: 'error' });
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
      if (data.hold_ttl_seconds) setHoldTtlSeconds(data.hold_ttl_seconds);
      if (data.max_seats_per_booking) setMaxSeatsPerBooking(data.max_seats_per_booking);
      setBookingFeeCents(data.booking_fee_cents);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) {
        setBanner({ text: 'This showtime could not be found.', tone: 'error' });
      }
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

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseBrowserRoute(window.location.pathname);
      setIsNotFound(parsed.notFound);
      setSelectedEventId(parsed.eventId);
      setPendingBooking(null);
      setConfirmedBooking(null);
      setBanner(null);
      if (parsed.eventId === null) {
        setActiveEvent(null);
        setSeats([]);
        void loadEvents();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loadEvents]);

  const resetBookingsState = useCallback(() => {
    setPendingBooking(null);
    setConfirmedBooking(null);
  }, []);

  const handleSessionCleared = useCallback(() => {
    resetBookingsState();
    if (selectedEventId) {
      void refreshSeatMap();
    } else {
      void loadEvents();
    }
  }, [resetBookingsState, selectedEventId, refreshSeatMap, loadEvents]);

  const triggerShake = (codes: string[]) => {
    setShakingSeats(codes);
    window.setTimeout(() => setShakingSeats([]), 280);
  };

  const handleApiError = (err: unknown, fallbackMessage: string, shakeSeatCodes?: string[]) => {
    if (err instanceof ApiRequestError) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      if (shakeSeatCodes) {
        const codes = err.conflictingSeats.length > 0 ? err.conflictingSeats : shakeSeatCodes;
        triggerShake(codes);
      }
      setBanner({ text: err.message, tone: 'error' });
      return;
    }
    setBanner({
      text: err instanceof Error ? err.message : fallbackMessage,
      tone: 'error',
    });
  };

  const handleOpenMyTickets = async () => {
    if (!token) {
      openLoginModal();
      return;
    }
    setTicketsOpen(true);
    setTicketsLoading(true);
    try {
      const res = await api.getBookings(token);
      setMyBookings(res.bookings);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        setTicketsOpen(false);
        onUnauthorized();
        return;
      }
      handleApiError(err, 'Unable to load your tickets.');
    } finally {
      setTicketsLoading(false);
    }
  };

  const handleSeatClick = async (seat: SeatItem) => {
    if (!selectedEventId) return;
    if (!token) {
      openLoginModal();
      return;
    }

    resetBookingsState();
    setBanner(null);

    try {
      if (seat.state === 'held_by_me') {
        await api.releaseHold(selectedEventId, [seat.id], token);
      } else {
        await api.acquireHold(selectedEventId, [seat.id], token);
      }
      await refreshSeatMap();
    } catch (err) {
      handleApiError(err, 'Unable to update seat hold.', [seat.seat_code]);
      await refreshSeatMap();
    }
  };

  const handleReleaseSeat = async (seatId: number) => {
    if (!selectedEventId || !token) return;
    setBusy(true);
    try {
      await api.releaseHold(selectedEventId, [seatId], token);
      setPendingBooking(null);
      await refreshSeatMap();
    } catch (err) {
      handleApiError(err, 'Unable to release seat hold.');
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
    } catch (err) {
      handleApiError(err, 'Unable to release seat holds.');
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
      handleApiError(err, 'Unable to create booking.');
      await refreshSeatMap();
    } finally {
      setBusy(false);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!token) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await api.cancelBooking(bookingId, token);
      if (pendingBooking?.id === bookingId) {
        setPendingBooking(null);
      }
      setMyBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? res.booking : item))
      );
      setBanner({
        text: `Reservation ${res.booking.reference} cancelled and seats released.`,
        tone: 'success',
      });
      await refreshSeatMap();
      await loadEvents();
    } catch (err) {
      handleApiError(err, 'Unable to cancel reservation.');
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
      handleApiError(err, 'Payment confirmation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectShowtime = (evt: EventSummary) => {
    setIsNotFound(false);
    setSelectedEventId(evt.id);
    setActiveEvent(evt);
    resetBookingsState();
    setBanner(null);
    window.history.pushState(null, '', `/shows/${evt.id}`);
  };

  const handleBackToShowtimes = () => {
    setIsNotFound(false);
    setSelectedEventId(null);
    setActiveEvent(null);
    setSeats([]);
    resetBookingsState();
    setBanner(null);
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    void loadEvents();
  };

  const handleHoldExpired = useCallback(() => {
    setPendingBooking(null);
    setBanner({
      text: 'Your temporary seat hold has expired. Select available seats to start again.',
      tone: 'error',
    });
    void refreshSeatMap();
  }, [refreshSeatMap]);

  return {
    events,
    eventsLoading,
    eventsError,
    isNotFound,
    selectedEventId,
    activeEvent,
    seats,
    myHeldSeats,
    holdExpiresAt,
    holdTtlSeconds,
    maxSeatsPerBooking,
    bookingFeeCents,
    pendingBooking,
    confirmedBooking,
    shakingSeats,
    banner,
    busy,
    ticketsOpen,
    ticketsLoading,
    myBookings,
    setBanner,
    setConfirmedBooking,
    setTicketsOpen,
    loadEvents,
    handleSessionCleared,
    handleOpenMyTickets,
    handleSeatClick,
    handleReleaseSeat,
    handleReleaseAll,
    handleCreateBooking,
    handleCancelBooking,
    handleSimulatePayment,
    handleSelectShowtime,
    handleBackToShowtimes,
    handleHoldExpired,
  };
}
