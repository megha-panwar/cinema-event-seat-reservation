<?php

namespace App\Services\SeatLock;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Redis;

class RedisSeatLockDriver implements SeatLockDriver
{
    /**
     * Lua script: atomically check all target seat keys, fail if any is owned by another user
     * and not yet expired, otherwise set all keys with identical expiration timestamp.
     *
     * KEYS: target seat lock keys
     * ARGV[1]: user_id
     * ARGV[2]: ttl_seconds
     * ARGV[3]: expires_at_unix
     * ARGV[4]: current_unix_timestamp
     */
    private const ACQUIRE_LUA = <<<'LUA'
local userId = tostring(ARGV[1])
local ttl = tonumber(ARGV[2])
local expiresAt = tonumber(ARGV[3])
local nowTs = tonumber(ARGV[4])
local conflicts = {}

for i, key in ipairs(KEYS) do
    local existing = redis.call('GET', key)
    if existing then
        local owner, existingExp = string.match(existing, '^(%d+):(%d+)$')
        if owner and owner ~= userId and tonumber(existingExp) > nowTs then
            local seatId = string.match(key, ':(%d+)$')
            table.insert(conflicts, tonumber(seatId))
        end
    end
end

if #conflicts > 0 then
    return {0, unpack(conflicts)}
end

local payload = userId .. ':' .. tostring(expiresAt)
for i, key in ipairs(KEYS) do
    redis.call('SET', key, payload, 'EX', ttl)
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
        $userHolds = array_filter(
            $this->getEventHolds($eventId, $existingEventSeatIds),
            fn (array $hold) => $hold['user_id'] === $userId
        );

        $expiresAt = count($userHolds) > 0
            ? min(array_column($userHolds, 'expires_at'))
            : $now + $ttlSeconds;

        $effectiveTtl = max(1, $expiresAt - $now);
        $keys = array_map(fn (int $id) => $this->key($eventId, $id), $seatIds);

        $result = Redis::eval(
            self::ACQUIRE_LUA,
            count($keys),
            ...array_merge($keys, [(string) $userId, (string) $effectiveTtl, (string) $expiresAt, (string) $now])
        );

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
        Redis::eval(self::RELEASE_LUA, count($keys), ...array_merge($keys, [(string) $userId]));
    }

    public function getEventHolds(int $eventId, array $seatIds): array
    {
        if ($seatIds === []) {
            return [];
        }

        $keys = array_map(fn (int $id) => $this->key($eventId, $id), $seatIds);
        $values = Redis::mget($keys);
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
