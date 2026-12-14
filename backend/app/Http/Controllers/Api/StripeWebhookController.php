<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StripeEvent;
use App\Services\BookingService;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    private const TOLERANCE_SECONDS = 300;

    public function __construct(
        private readonly BookingService $bookings
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $payload = $request->getContent();
        $sigHeader = (string) $request->header('Stripe-Signature', '');
        $secret = (string) config('services.stripe.webhook_secret');

        if ($secret === '' || $sigHeader === '') {
            return response()->json(['message' => 'Invalid Stripe webhook signature.'], 400);
        }

        try {
            $event = Webhook::constructEvent($payload, $sigHeader, $secret, self::TOLERANCE_SECONDS);
        } catch (SignatureVerificationException|UnexpectedValueException $e) {
            Log::warning('Rejected Stripe webhook', ['reason' => $e->getMessage()]);

            return response()->json(['message' => 'Invalid Stripe webhook signature.'], 400);
        }

        $eventType = $event->type ?? null;
        if (! is_string($eventType) || $eventType === '') {
            return response()->json(['message' => 'Malformed webhook payload.'], 400);
        }

        $eventId = is_string($event->id ?? null) && $event->id !== '' ? $event->id : null;
        $paymentIntentId = $event->data->object->id ?? null;

        if ($eventId !== null && StripeEvent::where('event_id', $eventId)->exists()) {
            return response()->json([
                'received' => true,
                'duplicate' => true,
            ]);
        }

        if (! is_string($paymentIntentId) || $paymentIntentId === '') {
            $this->recordProcessedEvent($eventId, $eventType, null);

            return response()->json(['received' => true, 'ignored' => true]);
        }

        if ($eventType === 'payment_intent.succeeded') {
            $booking = $this->bookings->confirmByPaymentIntent($paymentIntentId);
            $this->recordProcessedEvent($eventId, $eventType, $paymentIntentId);

            return response()->json([
                'received' => true,
                'booking_reference' => $booking?->reference,
                'status' => $booking?->status,
            ]);
        }

        if ($eventType === 'payment_intent.payment_failed') {
            $booking = $this->bookings->failByPaymentIntent($paymentIntentId);
            $this->recordProcessedEvent($eventId, $eventType, $paymentIntentId);

            return response()->json([
                'received' => true,
                'booking_reference' => $booking?->reference,
                'status' => $booking?->status,
            ]);
        }

        $this->recordProcessedEvent($eventId, $eventType, $paymentIntentId);

        return response()->json(['received' => true]);
    }

    private function recordProcessedEvent(?string $eventId, string $type, ?string $paymentIntentId): void
    {
        if ($eventId === null) {
            return;
        }

        try {
            StripeEvent::create([
                'event_id' => $eventId,
                'type' => $type,
                'payment_intent_id' => $paymentIntentId,
                'processed_at' => now(),
            ]);
        } catch (QueryException) {
            // Concurrent duplicate delivery already recorded this event ID.
        }
    }
}
