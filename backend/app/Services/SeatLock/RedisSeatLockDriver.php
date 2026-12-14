<?php

namespace App\Services\SeatLock;

use App\Exceptions\SeatLockUnavailableException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Throwable;

class RedisSeatLockDriver implements SeatLockDriver
{
    /**
     * Lua script: atomically check target seat keys (KEYS[1..targetCount]), inspect all event
     * seat keys (KEYS[1..#KEYS]) to preserve any active user hold expiration, fail if any target
     * seat is held by another user, otherwise write all target locks with identical expiry.
     *
     * KEYS[1..targetCount]: target seat lock keys
     * KEYS[targetCount+1..#KEYS]: remaining event seat lock keys
     * ARGV[1]: user_id
     * ARGV[2]: ttl_seconds
     * ARGV[3]: current_unix_timestamp
     * ARGV[4]: target_count
     */
    private const ACQUIRE_LUA = <<<'LUA'
local userId = tostring(ARGV[1])
local ttl = tonumber(ARGV[2])
local nowTs = tonumber(ARGV[3])
local targetCount = tonumber(ARGV[4])
local conflicts = {}
local minUserExp = nil

for i = 1, targetCount do
    local key = KEYS[i]
    local existing = redis.call('GET', key)
    if existing then
        local owner, existingExp = string.match(existing, '^(%d+):(%d+)$')
        local expNum = tonumber(existingExp)
        if owner and expNum and expNum > nowTs then
            if owner ~= userId then
                local seatId = string.match(key, ':(%d+)$')
                table.insert(conflicts, tonumber(seatId))
            elseif not minUserExp or expNum < minUserExp then
                minUserExp = expNum
            end
        end
    end
end

if #conflicts > 0 then
    return {0, unpack(conflicts)}
end

for i = targetCount + 1, #KEYS do
    local existing = redis.call('GET', KEYS[i])
    if existing then
        local owner, existingExp = string.match(existing, '^(%d+):(%d+)$')
        local expNum = tonumber(existingExp)
        if owner == userId and expNum and expNum > nowTs then
            if not minUserExp or expNum < minUserExp then
                minUserExp = expNum
            end
        end
    end
end

local expiresAt = minUserExp or (nowTs + ttl)
local effectiveTtl = math.max(1, expiresAt - nowTs)
local payload = userId .. ':' .. tostring(expiresAt)

for i = 1, targetCount do
    redis.call('SET', KEYS[i], payload, 'EX', effectiveTtl)
end

return {1, expiresAt}
LUA;

    /**
     * Lua script: delete each seat key only if the lock owner matches user_id.
     */
    private const RELEASE_LUA = <<<'LUA'
local userId = tostring(ARGV[1])
for i, key in ipairs(KEYS) do
    local existing = redis.call('GET', key)
    if existing then
        local owner = string.match(existing, '^(%d+):')
        if owner == userId then
            redis.call('DEL', key)
        end
    end
end
return 1
LUA;

    public function acquireBatch(int $eventId, array $seatIds, array $existingEventSeatIds, int $userId, int $ttlSeconds): array
    {
        $now = Carbon::now()->getTimestamp();
        $targetIds = array_values(array_unique(array_map('intval', $seatIds)));
        $otherIds = array_values(array_diff(array_map('intval', $existingEventSeatIds), $targetIds));
        $allOrderedIds = array_merge($targetIds, $otherIds);
        $keys = array_map(fn (int $id) => $this->key($eventId, $id), $allOrderedIds);

        try {
            $result = Redis::eval(
                self::ACQUIRE_LUA,
                count($keys),
                ...array_merge($keys, [
                    (string) $userId,
                    (string) $ttlSeconds,
                    (string) $now,
                    (string) count($targetIds),
                ])
            );
        } catch (Throwable $e) {
            Log::error('Redis seat lock acquisition failed', [
                'event_id' => $eventId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);

            throw new SeatLockUnavailableException(previous: $e);
        }

        if ((int) ($result[0] ?? 0) === 1) {
            return [
                'acquired' => true,
                'conflicts' => [],
                'expires_at' => (int) $result[1],
            ];
        }

        return [
            'acquired' => false,
            'conflicts' => array_map('intval', array_slice($result, 1)),
            'expires_at' => 0,
        ];
    }

    public function releaseBatch(int $eventId, array $seatIds, int $userId): void
    {
        if ($seatIds === []) {
            return;
        }

        $keys = array_map(fn (int $id) => $this->key($eventId, $id), $seatIds);

        try {
            Redis::eval(self::RELEASE_LUA, count($keys), ...array_merge($keys, [(string) $userId]));
        } catch (Throwable $e) {
            Log::error('Redis seat lock release failed', [
                'event_id' => $eventId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);

            throw new SeatLockUnavailableException(previous: $e);
        }
    }

    public function forceClearBatch(int $eventId, array $seatIds): void
    {
        if ($seatIds === []) {
            return;
        }

        $keys = array_map(fn (int $id) => $this->key($eventId, $id), $seatIds);

        try {
            Redis::del($keys);
        } catch (Throwable $e) {
            Log::error('Redis seat lock force-clear failed', [
                'event_id' => $eventId,
                'error' => $e->getMessage(),
            ]);

            throw new SeatLockUnavailableException(previous: $e);
        }
    }

    public function getEventHolds(int $eventId, array $seatIds): array
    {
        if ($seatIds === []) {
            return [];
        }

        $keys = array_map(fn (int $id) => $this->key($eventId, $id), $seatIds);

        try {
            $values = Redis::mget($keys);
        } catch (Throwable $e) {
            Log::error('Redis seat lock read failed', [
                'event_id' => $eventId,
                'error' => $e->getMessage(),
            ]);

            throw new SeatLockUnavailableException(previous: $e);
        }

        $now = Carbon::now()->getTimestamp();
        $holds = [];

        foreach ($seatIds as $index => $seatId) {
            $raw = $values[$index] ?? null;
            if (! is_string($raw) || ! str_contains($raw, ':')) {
                continue;
            }
            [$owner, $expiresAt] = explode(':', $raw, 2);
            if ((int) $expiresAt <= $now) {
                continue;
            }
            $holds[(int) $seatId] = [
                'user_id' => (int) $owner,
                'expires_at' => (int) $expiresAt,
            ];
        }

        return $holds;
    }

    private function key(int $eventId, int $seatId): string
    {
        return "seat_hold:{$eventId}:{$seatId}";
    }
}
