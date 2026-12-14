<?php

namespace App\Services\SeatLock;

use App\Exceptions\SeatConflictException;
use App\Models\Event;
use App\Models\Seat;

class SeatLockService
{
    public function __construct(
        private readonly SeatLockDriver $driver
    ) {}

    /**
     * Acquire atomic temporary holds on the requested seats for a user.
     *
     * @param  int[]  $seatIds
     * @return array{seat_ids: int[], seat_codes: string[], expires_at: string}
     */
    public function acquire(Event $event, array $seatIds, int $userId): array
    {
        if ($event->status !== 'active' || $event->starts_at?->isPast()) {
            throw new SeatConflictException('This showtime has already started or ended.', [], 422);
        }

        $seatIds = array_values(array_unique(array_map('intval', $seatIds)));
        $eventSeats = $event->seats()->get(['id', 'seat_code', 'status']);
        $seatsById = $eventSeats->keyBy('id');

        foreach ($seatIds as $seatId) {
            $seat = $seatsById->get($seatId);
            if (! $seat) {
                throw new SeatConflictException('One or more requested seats do not belong to this event.', [], 422);
            }
            if ($seat->status === Seat::STATUS_BOOKED) {
                throw new SeatConflictException(
                    "Seat {$seat->seat_code} has already been booked.",
                    [$seat->seat_code],
                    409
                );
            }
        }

        $allSeatIds = $eventSeats->pluck('id')->map(fn ($id) => (int) $id)->all();
        $currentHolds = $this->driver->getEventHolds($event->id, $allSeatIds);

        $alreadyHeldByUser = array_keys(array_filter(
            $currentHolds,
            fn (array $hold) => $hold['user_id'] === $userId
        ));

        $combinedCount = count(array_unique(array_merge($alreadyHeldByUser, $seatIds)));
        $maxSeats = (int) config('services.seat_lock.max_seats', 6);
        if ($combinedCount > $maxSeats) {
            throw new SeatConflictException(
                "You can hold a maximum of {$maxSeats} seats per reservation.",
                [],
                422
            );
        }

        $ttl = (int) config('services.seat_lock.ttl_seconds', 600);
        $result = $this->driver->acquireBatch($event->id, $seatIds, $allSeatIds, $userId, $ttl);

        if (! $result['acquired']) {
            $conflictingCodes = array_values(array_map(
                fn (int $id) => $seatsById->get($id)?->seat_code ?? (string) $id,
                $result['conflicts']
            ));

            throw new SeatConflictException(
                'One or more selected seats are currently held by another guest.',
                $conflictingCodes,
                409
            );
        }

        return [
            'seat_ids' => $seatIds,
            'seat_codes' => array_values(array_map(fn (int $id) => $seatsById->get($id)->seat_code, $seatIds)),
            'expires_at' => gmdate('c', $result['expires_at']),
        ];
    }

    /**
     * Release specific seats (or all user holds for the event when $seatIds is empty).
     *
     * @param  int[]  $seatIds
     */
    public function release(Event $event, array $seatIds, int $userId): void
    {
        $allSeatIds = $event->seats()->pluck('id')->map(fn ($id) => (int) $id)->all();
        $targets = $seatIds === []
            ? $allSeatIds
            : array_values(array_intersect($allSeatIds, array_map('intval', $seatIds)));

        $this->driver->releaseBatch($event->id, $targets, $userId);
    }

    /**
     * Unconditionally clear seat locks after durable booking confirmation.
     *
     * @param  int[]  $seatIds
     */
    public function forceClear(Event $event, array $seatIds): void
    {
        $allSeatIds = $event->seats()->pluck('id')->map(fn ($id) => (int) $id)->all();
        $targets = array_values(array_intersect($allSeatIds, array_map('intval', $seatIds)));

        $this->driver->forceClearBatch($event->id, $targets);
    }

    /**
     * Release all holds owned by a user across active events (e.g. on explicit logout).
     */
    public function releaseAllForUser(int $userId): void
    {
        $events = Event::query()->where('status', 'active')->get(['id']);

        foreach ($events as $event) {
            $seatIds = $event->seats()->pluck('id')->map(fn ($id) => (int) $id)->all();
            if ($seatIds !== []) {
                $this->driver->releaseBatch($event->id, $seatIds, $userId);
            }
        }
    }

    /**
     * Return active holds mapped by seat_id.
     *
     * @param  int[]  $seatIds
     * @return array<int, array{user_id: int, expires_at: int}>
     */
    public function getEventHolds(int $eventId, array $seatIds): array
    {
        return $this->driver->getEventHolds($eventId, $seatIds);
    }
}
