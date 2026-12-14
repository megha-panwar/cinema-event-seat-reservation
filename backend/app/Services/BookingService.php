<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Enums\SeatStatus;
use App\Exceptions\SeatConflictException;
use App\Exceptions\SeatLockUnavailableException;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Event;
use App\Models\Seat;
use App\Services\SeatLock\SeatLockService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class BookingService
{
    public function __construct(
        private readonly SeatLockService $seatLocks
    ) {}

    /**
     * Create a pending booking only if the user currently holds all requested seats.
     *
     * @param  int[]  $seatIds
     */
    public function createPending(Event $event, array $seatIds, int $userId): Booking
    {
        if ($event->status !== 'active' || $event->starts_at?->isPast()) {
            throw new SeatConflictException('This showtime has already started or ended.', [], 422);
        }

        $seatIds = array_values(array_unique(array_map('intval', $seatIds)));
        $seats = $event->seats()->whereIn('id', $seatIds)->get();

        if ($seats->count() !== count($seatIds)) {
            throw new SeatConflictException('One or more seats do not belong to this event.', [], 422);
        }

        $allSeatIds = $event->seats()->pluck('id')->map(fn ($id) => (int) $id)->all();
        $holds = $this->seatLocks->getEventHolds($event->id, $allSeatIds);

        $minHoldExpiresAt = null;
        foreach ($seats as $seat) {
            if ($seat->status === SeatStatus::Booked->value) {
                throw new SeatConflictException(
                    "Seat {$seat->seat_code} has already been booked.",
                    [$seat->seat_code],
                    409
                );
            }

            $hold = $holds[$seat->id] ?? null;
            if (! $hold || $hold['user_id'] !== $userId) {
                throw new SeatConflictException(
                    "Active hold required for seat {$seat->seat_code} before checkout.",
                    [$seat->seat_code],
                    409
                );
            }

            if ($minHoldExpiresAt === null || $hold['expires_at'] < $minHoldExpiresAt) {
                $minHoldExpiresAt = $hold['expires_at'];
            }
        }

        $subtotal = (int) $seats->sum('price_cents');
        $fee = (int) config('services.seat_lock.booking_fee_cents', 2500);
        $total = $subtotal + $fee;
        $expiresAt = $minHoldExpiresAt ? Carbon::createFromTimestamp($minHoldExpiresAt) : now()->addSeconds((int) config('services.seat_lock.ttl_seconds', 600));

        return DB::transaction(function () use ($event, $userId, $seatIds, $subtotal, $fee, $total, $expiresAt) {
            $lockedSeats = $event->seats()
                ->whereIn('id', $seatIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            foreach ($lockedSeats as $seat) {
                if ($seat->status === SeatStatus::Booked->value) {
                    throw new SeatConflictException(
                        "Seat {$seat->seat_code} has already been booked.",
                        [$seat->seat_code],
                        409
                    );
                }
            }

            $existingPending = Booking::query()
                ->where('user_id', $userId)
                ->where('event_id', $event->id)
                ->where('status', BookingStatus::Pending->value)
                ->with(['event', 'items.seat'])
                ->lockForUpdate()
                ->get();

            $sortedRequested = $seatIds;
            sort($sortedRequested);

            foreach ($existingPending as $pending) {
                $pendingSeatIds = $pending->items->pluck('seat_id')->map(fn ($id) => (int) $id)->all();
                sort($pendingSeatIds);

                if ($pendingSeatIds === $sortedRequested) {
                    if ($pending->expires_at === null || $pending->expires_at->lt($expiresAt)) {
                        $pending->update(['expires_at' => $expiresAt]);
                    }

                    return $pending;
                }

                $pending->update(['status' => BookingStatus::Expired->value]);
            }

            $booking = Booking::create([
                'reference' => 'BGL-'.strtoupper(Str::random(6)),
                'user_id' => $userId,
                'event_id' => $event->id,
                'status' => BookingStatus::Pending->value,
                'subtotal_cents' => $subtotal,
                'fee_cents' => $fee,
                'total_cents' => $total,
                'payment_intent_id' => 'pi_test_'.strtolower(Str::random(18)),
                'expires_at' => $expiresAt,
            ]);

            $now = now();
            $items = $lockedSeats->map(fn (Seat $seat) => [
                'booking_id' => $booking->id,
                'seat_id' => $seat->id,
                'price_cents' => $seat->price_cents,
                'created_at' => $now,
                'updated_at' => $now,
            ])->all();

            BookingSeat::insert($items);

            return $booking->load(['event', 'items.seat']);
        });
    }

    /**
     * Idempotently confirm a booking upon payment_intent.succeeded webhook.
     */
    public function confirmByPaymentIntent(string $paymentIntentId): ?Booking
    {
        $booking = DB::transaction(function () use ($paymentIntentId) {
            $booking = Booking::where('payment_intent_id', $paymentIntentId)
                ->lockForUpdate()
                ->first();

            if (! $booking) {
                return null;
            }

            $currentStatus = BookingStatus::from($booking->status);
            if ($currentStatus === BookingStatus::Confirmed) {
                return $booking->load(['event', 'items.seat']);
            }

            if (! $currentStatus->canTransitionTo(BookingStatus::Confirmed)) {
                Log::warning('Ignoring payment confirmation for terminal booking', [
                    'booking_id' => $booking->id,
                    'status' => $booking->status,
                    'payment_intent_id' => $paymentIntentId,
                ]);

                return $booking->load(['event', 'items.seat']);
            }

            $seatIds = $booking->items()->orderBy('seat_id')->pluck('seat_id')->all();
            $seats = Seat::whereIn('id', $seatIds)->orderBy('id')->lockForUpdate()->get();

            foreach ($seats as $seat) {
                if ($seat->status === SeatStatus::Booked->value) {
                    $booking->update(['status' => BookingStatus::Failed->value]);
                    throw new SeatConflictException(
                        "Seat {$seat->seat_code} was already booked by another transaction.",
                        [$seat->seat_code],
                        409
                    );
                }
            }

            Seat::whereIn('id', $seatIds)->update(['status' => SeatStatus::Booked->value]);

            $booking->update([
                'status' => BookingStatus::Confirmed->value,
                'confirmed_at' => now(),
            ]);

            return $booking->load(['event', 'items.seat']);
        });

        if ($booking && $booking->status === BookingStatus::Confirmed->value) {
            $this->safeForceClearBookingSeats($booking);
        }

        return $booking;
    }

    /**
     * Cancel a pending booking and release its temporary seat holds.
     */
    public function cancelPending(Booking $booking): Booking
    {
        $cancelled = DB::transaction(function () use ($booking) {
            $locked = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();
            $currentStatus = BookingStatus::from($locked->status);

            if ($currentStatus === BookingStatus::Cancelled) {
                return $locked->load(['event', 'items.seat']);
            }

            if (! $currentStatus->canTransitionTo(BookingStatus::Cancelled)) {
                throw new SeatConflictException(
                    'Only pending reservations can be cancelled.',
                    [],
                    409
                );
            }

            $locked->update(['status' => BookingStatus::Cancelled->value]);

            return $locked->load(['event', 'items.seat']);
        });

        $this->safeReleaseBookingSeats($cancelled);

        return $cancelled;
    }

    /**
     * Mark a pending booking as failed and release its held seats.
     */
    public function failByPaymentIntent(string $paymentIntentId): ?Booking
    {
        $booking = DB::transaction(function () use ($paymentIntentId) {
            $booking = Booking::where('payment_intent_id', $paymentIntentId)
                ->lockForUpdate()
                ->first();

            if (! $booking) {
                return null;
            }

            $currentStatus = BookingStatus::from($booking->status);
            if (! $currentStatus->canTransitionTo(BookingStatus::Failed)) {
                return $booking->load(['event', 'items.seat']);
            }

            $booking->update(['status' => BookingStatus::Failed->value]);

            return $booking->load(['event', 'items.seat']);
        });

        if ($booking && $booking->status === BookingStatus::Failed->value) {
            $this->safeReleaseBookingSeats($booking);
        }

        return $booking;
    }

    /**
     * Expire pending bookings whose hold window has elapsed.
     */
    public function expireStalePendingBookings(): int
    {
        return Booking::query()
            ->where('status', BookingStatus::Pending->value)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->update(['status' => BookingStatus::Expired->value]);
    }

    private function safeForceClearBookingSeats(Booking $booking): void
    {
        try {
            $seatIds = $booking->items->pluck('seat_id')->map(fn ($id) => (int) $id)->all();
            $this->seatLocks->forceClear($booking->event, $seatIds);
        } catch (SeatLockUnavailableException $e) {
            Log::warning('Unable to force-clear seat locks after booking confirmation', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function safeReleaseBookingSeats(Booking $booking): void
    {
        try {
            $seatIds = $booking->items->pluck('seat_id')->map(fn ($id) => (int) $id)->all();
            $this->seatLocks->release($booking->event, $seatIds, $booking->user_id);
        } catch (SeatLockUnavailableException $e) {
            // DB booking state is already committed; log lock cleanup failure for reconciliation.
            Log::warning('Unable to release seat locks after booking state transition', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
