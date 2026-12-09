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

    $signature = signStripePayload($payload, config('services.stripe.webhook_secret'));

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
