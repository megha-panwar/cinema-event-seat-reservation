<?php

namespace App\Services\SeatLock;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

/**
 * Persistent cross-request seat lock driver using Laravel's cache store.
 * Intended for local non-Docker environments (e.g. XAMPP) when Redis is unavailable.
 */
class CacheSeatLockDriver implements SeatLockDriver
{
    public function acquireBatch(int $eventId, array $seatIds, array $existingEventSeatIds, int $userId, int $ttlSeconds): array
    {
        return Cache::lock("seat_hold_mutex:{$eventId}", 5)->block(3, function () use ($eventId, $seatIds, $existingEventSeatIds, $userId, $ttlSeconds) {
            $now = Carbon::now()->getTimestamp();
            $current = $this->readEventMap($eventId, $now);

            $conflicts = [];
            foreach ($seatIds as $seatId) {
                if (isset($current[$seatId]) && $current[$seatId]['user_id'] !== $userId) {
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
                array_intersect_key($current, array_flip($existingEventSeatIds)),
                fn (array $hold) => $hold['user_id'] === $userId
            );

            $expiresAt = count($userHolds) > 0
                ? min(array_column($userHolds, 'expires_at'))
                : $now + $ttlSeconds;

            foreach ($seatIds as $seatId) {
                $current[$seatId] = [
                    'user_id' => $userId,
                    'expires_at' => $expiresAt,
                ];
            }

            Cache::put($this->mapKey($eventId), $current, now()->addSeconds($ttlSeconds + 60));

            return [
                'acquired' => true,
                'conflicts' => [],
                'expires_at' => $expiresAt,
            ];
        });
    }

    public function releaseBatch(int $eventId, array $seatIds, int $userId): void
    {
        if ($seatIds === []) {
            return;
        }

        Cache::lock("seat_hold_mutex:{$eventId}", 5)->block(3, function () use ($eventId, $seatIds, $userId) {
            $now = Carbon::now()->getTimestamp();
            $current = $this->readEventMap($eventId, $now);

            foreach ($seatIds as $seatId) {
                if (isset($current[$seatId]) && $current[$seatId]['user_id'] === $userId) {
                    unset($current[$seatId]);
                }
            }

            if ($current === []) {
                Cache::forget($this->mapKey($eventId));

                return;
            }

            $maxExpiresAt = max(array_column($current, 'expires_at'));
            $ttlSeconds = max(60, ($maxExpiresAt - $now) + 60);
            Cache::put($this->mapKey($eventId), $current, now()->addSeconds($ttlSeconds));
        });
    }

    public function forceClearBatch(int $eventId, array $seatIds): void
    {
        if ($seatIds === []) {
            return;
        }

        Cache::lock("seat_hold_mutex:{$eventId}", 5)->block(3, function () use ($eventId, $seatIds) {
            $now = Carbon::now()->getTimestamp();
            $current = $this->readEventMap($eventId, $now);

            foreach ($seatIds as $seatId) {
                unset($current[(int) $seatId]);
            }

            if ($current === []) {
                Cache::forget($this->mapKey($eventId));

                return;
            }

            $maxExpiresAt = max(array_column($current, 'expires_at'));
            $ttlSeconds = max(60, ($maxExpiresAt - $now) + 60);
            Cache::put($this->mapKey($eventId), $current, now()->addSeconds($ttlSeconds));
        });
    }

    public function getEventHolds(int $eventId, array $seatIds): array
    {
        $current = $this->readEventMap($eventId, Carbon::now()->getTimestamp());

        return array_intersect_key($current, array_flip($seatIds));
    }

    /**
     * @return array<int, array{user_id: int, expires_at: int}>
     */
    private function readEventMap(int $eventId, int $now): array
    {
        $raw = Cache::get($this->mapKey($eventId), []);
        if (! is_array($raw)) {
            return [];
        }

        $active = [];
        foreach ($raw as $seatId => $hold) {
            if (is_array($hold) && ($hold['expires_at'] ?? 0) > $now) {
                $active[(int) $seatId] = [
                    'user_id' => (int) $hold['user_id'],
                    'expires_at' => (int) $hold['expires_at'],
                ];
            }
        }

        return $active;
    }

    private function mapKey(int $eventId): string
    {
        return "seat_holds_map:{$eventId}";
    }
}
