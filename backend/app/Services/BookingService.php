<?php

namespace App\Services;

use App\Exceptions\SeatConflictException;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Event;
use App\Models\Seat;
use App\Services\SeatLock\SeatLockService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    public function __construct(
        private readonly SeatLockService $seatLocks
    ) {
    }

    /**
     * Create a pending booking only if the user currently holds all requested seats.
     *
     * @param  int[]  $seatIds
     */
    public function createPending(Event $event, array $seatIds, int $userId): Booking
    {
        $seatIds = array_values(array_unique(array_map('intval', $seatIds)));
        $seats = $event->seats()->whereIn('id', $seatIds)->get();

        if ($seats->count() !== count($seatIds)) {
            throw new SeatConflictException('One or more seats do not belong to this event.', [], 422);
        }

        $allSeatIds = $event->seats()->pluck('id')->map(fn ($id) => (int) $id)->all();
        $holds = $this->seatLocks->getEventHolds($event->id, $allSeatIds);

        foreach ($seats as $seat) {
            if ($seat->status === Seat::STATUS_BOOKED) {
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
        }

        $subtotal = (int) $seats->sum('price_cents');
        $fee = (int) config('services.seat_lock.booking_fee_cents', 150);
        $total = $subtotal + $fee;

        return DB::transaction(function () use ($event, $userId, $seats, $subtotal, $fee, $total) {
            $booking = Booking::create([
                'reference' => 'BGL-'.strtoupper(Str::random(6)),
                'user_id' => $userId,
                'event_id' => $event->id,
                'status' => Booking::STATUS_PENDING,
                'subtotal_cents' => $subtotal,
                'fee_cents' => $fee,
                'total_cents' => $total,
                'payment_intent_id' => 'pi_test_'.strtolower(Str::random(18)),
            ]);

            $now = now();
            $items = $seats->map(fn (Seat $seat) => [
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

            if ($booking->status === Booking::STATUS_CONFIRMED) {
                return $booking->load(['event', 'items.seat']);
            }

            $seatIds = $booking->items()->pluck('seat_id')->all();
            $seats = Seat::whereIn('id', $seatIds)->lockForUpdate()->get();

            foreach ($seats as $seat) {
                if ($seat->status === Seat::STATUS_BOOKED) {
                    $booking->update(['status' => Booking::STATUS_FAILED]);
                    throw new SeatConflictException(
                        "Seat {$seat->seat_code} was already booked by another transaction.",
                        [$seat->seat_code],
                        409
                    );
                }
            }

            Seat::whereIn('id', $seatIds)->update(['status' => Seat::STATUS_BOOKED]);

            $booking->update([
                'status' => Booking::STATUS_CONFIRMED,
                'confirmed_at' => now(),
            ]);

            return $booking->load(['event', 'items.seat']);
        });

        if ($booking && $booking->status === Booking::STATUS_CONFIRMED) {
            $seatIds = $booking->items->pluck('seat_id')->map(fn ($id) => (int) $id)->all();
            $this->seatLocks->release($booking->event, $seatIds, $booking->user_id);
        }

        return $booking;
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

            if (! $booking || $booking->status === Booking::STATUS_CONFIRMED) {
                return $booking;
            }

            $booking->update(['status' => Booking::STATUS_FAILED]);

            return $booking->load(['event', 'items.seat']);
        });

        if ($booking && $booking->status === Booking::STATUS_FAILED) {
            $seatIds = $booking->items->pluck('seat_id')->map(fn ($id) => (int) $id)->all();
            $this->seatLocks->release($booking->event, $seatIds, $booking->user_id);
        }

        return $booking;
    }
}
