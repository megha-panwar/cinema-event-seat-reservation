<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Seat;
use App\Services\SeatLock\SeatLockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function __construct(
        private readonly SeatLockService $seatLocks
    ) {}

    public function index(): JsonResponse
    {
        $events = Event::query()
            ->where('status', 'active')
            ->orderBy('starts_at')
            ->withCount([
                'seats as total_seats_count',
                'seats as available_seats_count' => fn ($q) => $q->where('status', Seat::STATUS_AVAILABLE),
            ])
            ->get()
            ->map(function (Event $event) {
                $seatIds = $event->seats()->pluck('id')->map(fn ($id) => (int) $id)->all();
                $holdsCount = count($this->seatLocks->getEventHolds($event->id, $seatIds));
                $liveAvailable = max(0, $event->available_seats_count - $holdsCount);

                return [
                    'id' => $event->id,
                    'slug' => $event->slug,
                    'title' => $event->title,
                    'venue_name' => $event->venue_name,
                    'city' => $event->city,
                    'screen_name' => $event->screen_name,
                    'language' => $event->language,
                    'format' => $event->format,
                    'certificate' => $event->certificate,
                    'duration_minutes' => $event->duration_minutes,
                    'stage_label' => $event->stage_label,
                    'starts_at' => $event->starts_at?->toIso8601String(),
                    'rows_count' => $event->rows_count,
                    'seats_per_row' => $event->seats_per_row,
                    'total_seats_count' => $event->total_seats_count,
                    'available_seats_count' => $liveAvailable,
                ];
            });

        return response()->json(['events' => $events]);
    }

    public function seats(Request $request, Event $event): JsonResponse
    {
        $viewerId = $request->user('sanctum')?->id;
        $seats = $event->seats()->get();
        $seatIds = $seats->pluck('id')->map(fn ($id) => (int) $id)->all();
        $holds = $this->seatLocks->getEventHolds($event->id, $seatIds);

        $availableCount = 0;
        $myHoldExpiresAt = null;

        $mapped = $seats->map(function (Seat $seat) use ($holds, $viewerId, &$availableCount, &$myHoldExpiresAt) {
            if ($seat->status === Seat::STATUS_BOOKED) {
                $state = 'booked';
                $expiresAt = null;
            } elseif (isset($holds[$seat->id])) {
                $hold = $holds[$seat->id];
                $isMine = $viewerId !== null && $hold['user_id'] === $viewerId;
                $state = $isMine ? 'held_by_me' : 'held_by_other';
                $expiresAt = gmdate('c', $hold['expires_at']);
                if ($isMine && ($myHoldExpiresAt === null || $hold['expires_at'] < $myHoldExpiresAt)) {
                    $myHoldExpiresAt = $hold['expires_at'];
                }
            } else {
                $state = 'available';
                $expiresAt = null;
                $availableCount++;
            }

            return [
                'id' => $seat->id,
                'row_label' => $seat->row_label,
                'seat_number' => $seat->seat_number,
                'seat_code' => $seat->seat_code,
                'tier' => $seat->tier,
                'price_cents' => $seat->price_cents,
                'state' => $state,
                'hold_expires_at' => $expiresAt,
            ];
        });

        return response()->json([
            'event' => [
                'id' => $event->id,
                'slug' => $event->slug,
                'title' => $event->title,
                'venue_name' => $event->venue_name,
                'city' => $event->city,
                'screen_name' => $event->screen_name,
                'language' => $event->language,
                'format' => $event->format,
                'certificate' => $event->certificate,
                'duration_minutes' => $event->duration_minutes,
                'stage_label' => $event->stage_label,
                'starts_at' => $event->starts_at?->toIso8601String(),
                'rows_count' => $event->rows_count,
                'seats_per_row' => $event->seats_per_row,
                'available_seats_count' => $availableCount,
                'total_seats_count' => $seats->count(),
            ],
            'hold_expires_at' => $myHoldExpiresAt ? gmdate('c', $myHoldExpiresAt) : null,
            'booking_fee_cents' => (int) config('services.seat_lock.booking_fee_cents', 2500),
            'seats' => $mapped->values(),
        ]);
    }
}
