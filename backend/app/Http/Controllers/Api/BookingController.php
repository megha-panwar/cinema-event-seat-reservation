<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SeatSelectionRequest;
use App\Http\Resources\BookingResource;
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
        $perPage = min(50, max(1, (int) $request->integer('per_page', 20)));

        $paginator = Booking::query()
            ->where('user_id', $request->user()->id)
            ->with(['event:id,title,venue_name,city,screen_name,starts_at', 'items.seat:id,seat_code,row_label,seat_number,tier'])
            ->latest()
            ->paginate($perPage);

        return response()->json([
            'bookings' => BookingResource::collection($paginator->getCollection())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function store(SeatSelectionRequest $request, Event $event): JsonResponse
    {
        $booking = $this->bookings->createPending($event, $request->validated('seat_ids'), $request->user()->id);

        return response()->json([
            'message' => 'Reservation created. Complete payment to confirm seats.',
            'booking' => (new BookingResource($booking))->resolve(),
        ], 201);
    }

    public function show(Booking $booking): JsonResponse
    {
        $this->authorize('view', $booking);

        $booking->load(['event:id,title,venue_name,city,screen_name,starts_at', 'items.seat:id,seat_code,row_label,seat_number,tier']);

        return response()->json([
            'booking' => (new BookingResource($booking))->resolve(),
        ]);
    }

    /**
     * Local/demo-only convenience trigger so UI reviewers can test webhook confirmation without a Stripe CLI tunnel.
     */
    public function simulatePayment(Booking $booking): JsonResponse
    {
        abort_unless(app()->environment(['local', 'testing']), 403, 'Demo payment simulator is disabled in production.');
        $this->authorize('simulatePayment', $booking);
        abort_if(! $booking->payment_intent_id, 422, 'Booking has no payment intent.');

        $confirmed = $this->bookings->confirmByPaymentIntent($booking->payment_intent_id);

        return response()->json([
            'message' => 'Simulated Stripe payment_intent.succeeded processed.',
            'booking' => (new BookingResource($confirmed))->resolve(),
        ]);
    }

    public function destroy(Booking $booking): JsonResponse
    {
        $this->authorize('cancel', $booking);

        $cancelled = $this->bookings->cancelPending($booking);

        return response()->json([
            'message' => 'Reservation cancelled and seat holds released.',
            'booking' => (new BookingResource($cancelled))->resolve(),
        ]);
    }
}
