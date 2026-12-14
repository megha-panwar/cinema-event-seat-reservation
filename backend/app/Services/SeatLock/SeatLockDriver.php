<?php

namespace App\Services\SeatLock;

interface SeatLockDriver
{
    /**
     * Atomically lock all requested seats for a user or return conflicts.
     *
     * @param  int[]  $seatIds
     * @param  int[]  $existingEventSeatIds  All seat IDs belonging to the event (to preserve shared batch expiry)
     * @return array{acquired: bool, conflicts: int[], expires_at: int}
     */
    public function acquireBatch(int $eventId, array $seatIds, array $existingEventSeatIds, int $userId, int $ttlSeconds): array;

    /**
     * Release specific seats only if currently owned by the user.
     *
     * @param  int[]  $seatIds
     */
    public function releaseBatch(int $eventId, array $seatIds, int $userId): void;

    /**
     * Unconditionally clear locks for seats after durable booking confirmation.
     *
     * @param  int[]  $seatIds
     */
    public function forceClearBatch(int $eventId, array $seatIds): void;

    /**
     * Inspect active holds for all seats of an event.
     *
     * @param  int[]  $seatIds
     * @return array<int, array{user_id: int, expires_at: int}>
     */
    public function getEventHolds(int $eventId, array $seatIds): array;
}
