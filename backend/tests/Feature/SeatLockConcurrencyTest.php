<?php

use App\Models\Event;
use App\Models\User;
use Illuminate\Support\Carbon;

it('acquires an atomic hold on multiple seats', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seats = $event->seats()->whereIn('seat_code', ['B04', 'B05'])->get();

    $response = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", [
            'seat_ids' => $seats->pluck('id')->all(),
        ]);

    $response->assertCreated()
        ->assertJsonPath('hold.seat_codes', ['B04', 'B05']);
});

it('returns 409 conflict when another user tries to hold an already locked seat', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seat = $event->seats()->where('seat_code', 'B07')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $conflict = $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]]);

    $conflict->assertStatus(409)
        ->assertJsonPath('conflicting_seats', ['B07']);
});

it('rolls back the entire batch hold if one requested seat is already held', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seatA1 = $event->seats()->where('seat_code', 'A01')->first();
    $seatA2 = $event->seats()->where('seat_code', 'A02')->first();

    // Alice holds A02
    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatA2->id]])
        ->assertCreated();

    // Bob attempts atomic batch [A01, A02] -> must fail AND leave A01 free
    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatA1->id, $seatA2->id]])
        ->assertStatus(409)
        ->assertJsonPath('conflicting_seats', ['A02']);

    $seats = collect($this->getJson("/api/events/{$event->id}/seats")->json('seats'))->keyBy('seat_code');
    expect($seats['A01']['state'])->toBe('available');
});

it('prevents a user from releasing another users seat hold', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seat = $event->seats()->where('seat_code', 'C03')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $this->actingAs($bob, 'sanctum')
        ->deleteJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertOk();

    // Alice still holds C03
    $seats = collect(
        $this->actingAs($alice, 'sanctum')->getJson("/api/events/{$event->id}/seats")->json('seats')
    )->keyBy('seat_code');

    expect($seats['C03']['state'])->toBe('held_by_me');
});

it('allows another user to acquire a seat once the hold ttl expires', function () {
    Carbon::setTestNow(Carbon::parse('2026-12-10 18:00:00'));

    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seat = $event->seats()->where('seat_code', 'D05')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    // Advance clock beyond 600s TTL
    Carbon::setTestNow(Carbon::parse('2026-12-10 18:10:05'));

    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated()
        ->assertJsonPath('hold.seat_codes', ['D05']);

    Carbon::setTestNow();
});

it('returns 503 when redis seat locking is unavailable', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();
    $seat = $event->seats()->where('seat_code', 'A05')->first();

    $this->app->singleton(\App\Services\SeatLock\SeatLockDriver::class, fn () => new \App\Services\SeatLock\RedisSeatLockDriver);

    \Illuminate\Support\Facades\Redis::shouldReceive('mget')
        ->once()
        ->andThrow(new RuntimeException('Connection refused'));

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertStatus(503);
});

it('supports atomic batch hold and owner-checked release via cache driver', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seatE01 = $event->seats()->where('seat_code', 'E01')->first();
    $seatE02 = $event->seats()->where('seat_code', 'E02')->first();

    $this->app->singleton(\App\Services\SeatLock\SeatLockDriver::class, fn () => new \App\Services\SeatLock\CacheSeatLockDriver);

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatE01->id]])
        ->assertCreated();

    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatE01->id, $seatE02->id]])
        ->assertStatus(409)
        ->assertJsonPath('conflicting_seats', ['E01']);

    $this->actingAs($alice, 'sanctum')
        ->deleteJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatE01->id]])
        ->assertOk();

    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatE01->id, $seatE02->id]])
        ->assertCreated();
});
