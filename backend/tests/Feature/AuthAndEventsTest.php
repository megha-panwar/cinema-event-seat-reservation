<?php

use App\Models\Event;
use App\Models\User;

it('registers, logs in, and logs out a user via sanctum', function () {
    $register = $this->postJson('/api/auth/register', [
        'name' => 'Giulia Conti',
        'email' => 'giulia@example.com',
        'password' => 'secret1234',
        'password_confirmation' => 'secret1234',
    ]);

    $register->assertCreated()
        ->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token']);

    $login = $this->postJson('/api/auth/login', [
        'email' => 'giulia@example.com',
        'password' => 'secret1234',
    ]);

    $login->assertOk()->assertJsonPath('user.email', 'giulia@example.com');
    $token = $login->json('token');

    $this->withToken($token)
        ->getJson('/api/auth/user')
        ->assertOk()
        ->assertJsonPath('email', 'giulia@example.com');

    $this->withToken($token)
        ->postJson('/api/auth/logout')
        ->assertOk();
});

it('lists active events with accurate available seat counts', function () {
    $event = Event::factory()->create(['title' => 'Bilbaro Gala']);
    $event->generateSeats(['A01', 'A02']);

    $response = $this->getJson('/api/events');

    $response->assertOk()
        ->assertJsonCount(1, 'events')
        ->assertJsonPath('events.0.title', 'Bilbaro Gala')
        ->assertJsonPath('events.0.total_seats_count', 60)
        ->assertJsonPath('events.0.available_seats_count', 58);
});

it('renders seat availability states for held_by_me, held_by_other, and booked', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();

    $event = Event::factory()->create();
    $event->generateSeats(['A01']);

    $seatA02 = $event->seats()->where('seat_code', 'A02')->first();
    $seatA03 = $event->seats()->where('seat_code', 'A03')->first();

    $this->actingAs($alice, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatA02->id]])
        ->assertCreated();

    $this->actingAs($bob, 'sanctum')
        ->postJson("/api/events/{$event->id}/holds", ['seat_ids' => [$seatA03->id]])
        ->assertCreated();

    $response = $this->actingAs($alice, 'sanctum')
        ->getJson("/api/events/{$event->id}/seats");

    $response->assertOk();
    $seats = collect($response->json('seats'))->keyBy('seat_code');

    expect($seats['A01']['state'])->toBe('booked')
        ->and($seats['A02']['state'])->toBe('held_by_me')
        ->and($seats['A03']['state'])->toBe('held_by_other')
        ->and($seats['A04']['state'])->toBe('available');
});
