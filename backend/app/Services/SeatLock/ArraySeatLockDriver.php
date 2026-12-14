<?php

namespace App\Services\SeatLock;

use Illuminate\Support\Carbon;

/**
 * In-memory atomic lock driver for local test environments without a Redis daemon.
 * Honors Carbon::setTestNow() for deterministic TTL expiration testing.
 */
class ArraySeatLockDriver implements SeatLockDriver
{
    /** @var array<string, array{user_id: int, expires_at: int}> */
    private array $locks = [];

    public function acquireBatch(int $eventId, array $seatIds, array $existingEventSeatIds, int $userId, int $ttlSeconds): array
    {
        $now = Carbon::now()->getTimestamp();
        $this->pruneExpired($now);

        $conflicts = [];
        foreach ($seatIds as $seatId) {
            $key = $this->key($eventId, $seatId);
            if (isset($this->locks[$key]) && $this->locks[$key]['user_id'] !== $userId) {
                $conflicts[] = $seatId;
            }
        }

        if ($conflicts !== []) {
            return [
                'acquired' => false,
                'conflicts' => $conflicts,
                'expires_at' => 0,
            ];
        }

        $userHolds = array_filter(
            $this->getEventHolds($eventId, $existingEventSeatIds),
            fn (array $hold) => $hold['user_id'] === $userId
        );

        $expiresAt = count($userHolds) > 0
            ? min(array_column($userHolds, 'expires_at'))
            : $now + $ttlSeconds;

        foreach ($seatIds as $seatId) {
            $this->locks[$this->key($eventId, $seatId)] = [
                'user_id' => $userId,
                'expires_at' => $expiresAt,
            ];
        }

        return [
            'acquired' => true,
            'conflicts' => [],
            'expires_at' => $expiresAt,
        ];
    }

    public function releaseBatch(int $eventId, array $seatIds, int $userId): void
    {
        $this->pruneExpired(Carbon::now()->getTimestamp());

        foreach ($seatIds as $seatId) {
            $key = $this->key($eventId, $seatId);
            if (isset($this->locks[$key]) && $this->locks[$key]['user_id'] === $userId) {
                unset($this->locks[$key]);
            }
        }
    }

    public function forceClearBatch(int $eventId, array $seatIds): void
    {
        foreach ($seatIds as $seatId) {
            unset($this->locks[$this->key($eventId, $seatId)]);
        }
    }

    public function getEventHolds(int $eventId, array $seatIds): array
    {
        $now = Carbon::now()->getTimestamp();
        $this->pruneExpired($now);

        $holds = [];
        foreach ($seatIds as $seatId) {
            $key = $this->key($eventId, $seatId);
            if (isset($this->locks[$key])) {
                $holds[$seatId] = $this->locks[$key];
            }
        }

        return $holds;
    }

    private function pruneExpired(int $now): void
    {
        foreach ($this->locks as $key => $lock) {
            if ($lock['expires_at'] <= $now) {
                unset($this->locks[$key]);
            }
        }
    }

    private function key(int $eventId, int $seatId): string
    {
        return "seat_hold:{$eventId}:{$seatId}";
    }
}
