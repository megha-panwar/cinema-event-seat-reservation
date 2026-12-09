<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\SeatConflictException;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Event;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingService $bookings
    ) {}

    public function index(Request $request): JsonResponse
    {
        $bookings = Booking::query()
            ->where('user_id', $request->user()->id)
            ->with(['event:id,title,venue_name,city,screen_name,starts_at', 'items.seat:id,seat_code,row_label,seat_number,tier'])
            ->latest()
            ->get()
            ->map(fn (Booking $b) => $this->formatBooking($b));

        return response()->json(['bookings' => $bookings]);
    }

    public function store(Request $request, Event $event): JsonResponse
    {
        $maxSeats = (int) config('services.seat_lock.max_seats', 6);
        $validated = $request->validate([
            'seat_ids' => ['required', 'array', 'min:1', "max:{$maxSeats}"],
            'seat_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        try {
            $booking = $this->bookings->createPending($event, $validated['seat_ids'], $request->user()->id);

            return response()->json([
                'message' => 'Reservation created. Complete payment to confirm seats.',
                'booking' => $this->formatBooking($booking),
            ], 201);
        } catch (SeatConflictException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'conflicting_seats' => $e->conflictingSeats,
            ], $e->statusCode);
        }
    }

    public function show(Request $request, Booking $booking): JsonResponse
    {
        abort_unless($booking->user_id === $request->user()->id, 403);

        $booking->load(['event:id,title,venue_name,city,screen_name,starts_at', 'items.seat:id,seat_code,row_label,seat_number,tier']);

        return response()->json(['booking' => $this->formatBooking($booking)]);
    }

    /**
     * Local/demo-only convenience trigger so UI reviewers can test webhook confirmation in one click.
     */
    public function simulatePayment(Request $request, Booking $booking): JsonResponse
    {
        abort_unless(app()->environment(['local', 'testing']), 403, 'Demo payment simulator is disabled in production.');
        abort_unless($booking->user_id === $request->user()->id, 403);

        try {
            $confirmed = $this->bookings->confirmByPaymentIntent($booking->payment_intent_id);

            return response()->json([
                'message' => 'Simulated Stripe payment_intent.succeeded processed.',
                'booking' => $this->formatBooking($confirmed),
            ]);
        } catch (SeatConflictException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'conflicting_seats' => $e->conflictingSeats,
            ], $e->statusCode);
        }
    }

    private function formatBooking(Booking $booking): array
    {
        return [
            'id' => $booking->id,
            'reference' => $booking->reference,
            'status' => $booking->status,
            'subtotal_cents' => $booking->subtotal_cents,
            'fee_cents' => $booking->fee_cents,
            'total_cents' => $booking->total_cents,
            'payment_intent_id' => $booking->payment_intent_id,
            'confirmed_at' => $booking->confirmed_at?->toIso8601String(),
            'created_at' => $booking->created_at?->toIso8601String(),
            'event' => $booking->event ? [
                'id' => $booking->event->id,
                'title' => $booking->event->title,
                'venue_name' => $booking->event->venue_name,
                'city' => $booking->event->city,
                'screen_name' => $booking->event->screen_name,
                'starts_at' => $booking->event->starts_at?->toIso8601String(),
            ] : null,
            'seats' => $booking->items->map(fn ($item) => [
                'id' => $item->seat->id,
                'seat_code' => $item->seat->seat_code,
                'row_label' => $item->seat->row_label,
                'seat_number' => $item->seat->seat_number,
                'tier' => $item->seat->tier,
                'price_cents' => $item->price_cents,
            ])->values(),
        ];
    }
}
