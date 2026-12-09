<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\SeatConflictException;
use App\Http\Controllers\Controller;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StripeWebhookController extends Controller
{
    private const TOLERANCE_SECONDS = 300;

    public function __construct(
        private readonly BookingService $bookings
    ) {
    }

    public function handle(Request $request): JsonResponse
    {
        $payload = $request->getContent();
        $sigHeader = (string) $request->header('Stripe-Signature', '');
        $secret = (string) config('services.stripe.webhook_secret');

        if (! $this->verifySignature($payload, $sigHeader, $secret)) {
            return response()->json(['message' => 'Invalid Stripe webhook signature.'], 400);
        }

        $event = json_decode($payload, true);
        if (! is_array($event) || empty($event['type'])) {
            return response()->json(['message' => 'Malformed webhook payload.'], 400);
        }

        $paymentIntentId = $event['data']['object']['id'] ?? null;
        if (! is_string($paymentIntentId) || $paymentIntentId === '') {
            return response()->json(['received' => true, 'ignored' => true]);
        }

        try {
            if ($event['type'] === 'payment_intent.succeeded') {
                $booking = $this->bookings->confirmByPaymentIntent($paymentIntentId);

                return response()->json([
                    'received' => true,
                    'booking_reference' => $booking?->reference,
                    'status' => $booking?->status,
                ]);
            }

            if ($event['type'] === 'payment_intent.payment_failed') {
                $booking = $this->bookings->failByPaymentIntent($paymentIntentId);

                return response()->json([
                    'received' => true,
                    'booking_reference' => $booking?->reference,
                    'status' => $booking?->status,
                ]);
            }
        } catch (SeatConflictException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'conflicting_seats' => $e->conflictingSeats,
            ], $e->statusCode);
        }

        return response()->json(['received' => true]);
    }

    private function verifySignature(string $payload, string $sigHeader, string $secret): bool
    {
        if ($sigHeader === '' || $secret === '') {
            return false;
        }

        $timestamp = null;
        $signatures = [];

        foreach (explode(',', $sigHeader) as $part) {
            $kv = explode('=', trim($part), 2);
            if (count($kv) !== 2) {
                continue;
            }
            if ($kv[0] === 't') {
                $timestamp = (int) $kv[1];
            } elseif ($kv[0] === 'v1') {
                $signatures[] = $kv[1];
            }
        }

        if ($timestamp === null || $signatures === []) {
            return false;
        }

        if (abs(now()->getTimestamp() - $timestamp) > self::TOLERANCE_SECONDS) {
            return false;
        }

        $expected = hash_hmac('sha256', "{$timestamp}.{$payload}", $secret);

        foreach ($signatures as $sig) {
            if (hash_equals($expected, $sig)) {
                return true;
            }
        }

        return false;
    }
}
