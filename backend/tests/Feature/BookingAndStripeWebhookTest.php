<?php

use App\Models\Booking;
use App\Models\Event;
use App\Models\Seat;
use App\Models\User;

function signStripePayload(string $payload, string $secret, ?int $timestamp = null): string
{
    $ts = $timestamp ?? now()->getTimestamp();
    $sig = hash_hmac('sha256', "{$ts}.{$payload}", $secret);

    return "t={$ts},v1={$sig}";
}

it('rejects booking creation if requested seats are not actively held by the user', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seat = $event->seats()->where('seat_code', 'E01')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertStatus(409);
});

it('creates a pending booking with server-computed totals from active holds', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    // Silver A01 (18000) + Gold C01 (26000) + Platinum E01 (38000) + Fee (2500) = 84500 paise
    $seats = $event->seats()->whereIn('seat_code', ['A01', 'C01', 'E01'])->get();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", [
            'seat_ids' => $seats->pluck('id')->all(),
        ])
        ->assertCreated();

    $booking = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", [
            'seat_ids' => $seats->pluck('id')->all(),
        ]);

    $booking->assertCreated()
        ->assertJsonPath('booking.status', Booking::STATUS_PENDING)
        ->assertJsonPath('booking.subtotal_cents', 82000)
        ->assertJsonPath('booking.fee_cents', 2500)
        ->assertJsonPath('booking.total_cents', 84500);
});

it('rejects stripe webhooks with an invalid signature', function () {
    $payload = json_encode([
        'type' => 'payment_intent.succeeded',
        'data' => ['object' => ['id' => 'pi_test_invalid']],
    ]);

    $this->call(
        'POST',
        '/api/webhooks/stripe',
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => 't=123456,v1=deadbeef',
        ],
        $payload
    )->assertStatus(400);
});

it('confirms booking, marks seats booked, and handles duplicate webhooks idempotently', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seat = $event->seats()->where('seat_code', 'B02')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $paymentIntentId = $created->json('booking.payment_intent_id');
    $payload = json_encode([
        'type' => 'payment_intent.succeeded',
        'data' => ['object' => ['id' => $paymentIntentId]],
    ]);

    $signature = signStripePayload($payload, config('services.stripe.webhook_secret'), time());

    // First webhook delivery
    $this->call(
        'POST',
        '/api/webhooks/stripe',
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => $signature,
        ],
        $payload
    )->assertOk()->assertJsonPath('status', Booking::STATUS_CONFIRMED);

    // Duplicate webhook delivery must succeed idempotently
    $this->call(
        'POST',
        '/api/webhooks/stripe',
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => $signature,
        ],
        $payload
    )->assertOk()->assertJsonPath('status', Booking::STATUS_CONFIRMED);

    expect($seat->fresh()->status)->toBe(Seat::STATUS_BOOKED);

    // Confirm another user cannot hold the now-booked seat
    $bob = User::factory()->create();
    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertStatus(409);
});

it('reuses identical pending booking and expires stale pending bookings when selection changes', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seatA01 = $event->seats()->where('seat_code', 'A01')->first();
    $seatA02 = $event->seats()->where('seat_code', 'A02')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatA01->id, $seatA02->id]])
        ->assertCreated();

    $first = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seatA01->id]])
        ->assertCreated();

    // Exact same seat selection returns the same pending booking idempotently
    $same = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seatA01->id]])
        ->assertCreated();

    expect($same->json('booking.id'))->toBe($first->json('booking.id'));

    // Changing selection expires the previous pending booking
    $changed = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seatA01->id, $seatA02->id]])
        ->assertCreated();

    expect($changed->json('booking.id'))->not->toBe($first->json('booking.id'))
        ->and(Booking::find($first->json('booking.id'))->status)->toBe(Booking::STATUS_EXPIRED);
});

it('marks booking failed and releases held seats on payment_intent.payment_failed webhook', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();

    $seat = $event->seats()->where('seat_code', 'C05')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $paymentIntentId = $created->json('booking.payment_intent_id');
    $payload = json_encode([
        'type' => 'payment_intent.payment_failed',
        'data' => ['object' => ['id' => $paymentIntentId]],
    ]);
    $signature = signStripePayload($payload, config('services.stripe.webhook_secret'), time());

    $this->call(
        'POST',
        '/api/webhooks/stripe',
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => $signature,
        ],
        $payload
    )->assertOk()->assertJsonPath('status', Booking::STATUS_FAILED);

    expect($seat->fresh()->status)->toBe(Seat::STATUS_AVAILABLE);

    // Another guest can now lock the released seat
    $bob = User::factory()->create();
    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();
});

it('deduplicates stripe webhook events by event id in stripe_events', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();
    $seat = $event->seats()->where('seat_code', 'A03')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $payload = json_encode([
        'id' => 'evt_test_dedup_123',
        'type' => 'payment_intent.succeeded',
        'data' => ['object' => ['id' => $created->json('booking.payment_intent_id')]],
    ]);
    $signature = signStripePayload($payload, config('services.stripe.webhook_secret'), time());

    $this->call('POST', '/api/webhooks/stripe', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_STRIPE_SIGNATURE' => $signature,
    ], $payload)->assertOk()->assertJsonPath('status', Booking::STATUS_CONFIRMED);

    $this->call('POST', '/api/webhooks/stripe', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_STRIPE_SIGNATURE' => $signature,
    ], $payload)->assertOk()->assertJsonPath('duplicate', true);

    expect(\App\Models\StripeEvent::where('event_id', 'evt_test_dedup_123')->count())->toBe(1);
});

it('forbids another user from viewing or simulating payment for someone elses booking', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();
    $seat = $event->seats()->where('seat_code', 'B01')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $bookingId = $created->json('booking.id');

    $this->actingAs($bob, 'sanctum')
        ->getJson("/api/bookings/{$bookingId}")
        ->assertForbidden();

    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/bookings/{$bookingId}/simulate-payment")
        ->assertForbidden();
});

it('expires stale pending bookings via bookings:expire-stale command', function () {
    $alice = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();
    $seatA01 = $event->seats()->where('seat_code', 'A01')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatA01->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seatA01->id]])
        ->assertCreated();

    $booking = Booking::findOrFail($created->json('booking.id'));
    $booking->update(['expires_at' => now()->subMinute()]);

    $this->artisan('bookings:expire-stale')->assertSuccessful();

    expect($booking->fresh()->status)->toBe(Booking::STATUS_EXPIRED);
});

it('allows owner to cancel a pending booking, releases holds, and forbids cross-user cancel', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create();
    $event->generateSeats();
    $seat = $event->seats()->where('seat_code', 'D02')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $bookingId = $created->json('booking.id');

    $this->actingAs($bob, 'sanctum')
        ->deleteJson("/api/bookings/{$bookingId}")
        ->assertForbidden();

    $this->actingAs($alice, 'sanctum')
        ->deleteJson("/api/bookings/{$bookingId}")
        ->assertOk()
        ->assertJsonPath('booking.status', Booking::STATUS_CANCELLED);

    // Released seat can immediately be held by Bob
    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();
});

it('clears competing expired-hold locks when a delayed webhook confirms payment', function () {
    \Illuminate\Support\Carbon::setTestNow(\Illuminate\Support\Carbon::parse('2026-12-10 18:00:00'));

    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $event = Event::factory()->create(['starts_at' => \Illuminate\Support\Carbon::parse('2026-12-12 18:00:00')]);
    $event->generateSeats();
    $seat = $event->seats()->where('seat_code', 'F01')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    $created = $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/bookings", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    // Hold expires -> Bob acquires a new hold on F01
    \Illuminate\Support\Carbon::setTestNow(\Illuminate\Support\Carbon::parse('2026-12-10 18:11:00'));
    $this->artisan('bookings:expire-stale')->assertSuccessful();

    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seat->id]])
        ->assertCreated();

    // Delayed webhook arrives for Alice's payment -> confirms F01 and clears Bob's hold
    $payload = json_encode([
        'id' => 'evt_delayed_1',
        'type' => 'payment_intent.succeeded',
        'data' => ['object' => ['id' => $created->json('booking.payment_intent_id')]],
    ]);
    $signature = signStripePayload($payload, config('services.stripe.webhook_secret'), time());

    $this->call('POST', '/api/webhooks/stripe', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_STRIPE_SIGNATURE' => $signature,
    ], $payload)->assertOk()->assertJsonPath('status', Booking::STATUS_CONFIRMED);

    $eventsJson = $this->getJson('/api/events')->assertOk()->json('events.0');
    expect($eventsJson['available_seats_count'])->toBe(59);

    \Illuminate\Support\Carbon::setTestNow();
});
