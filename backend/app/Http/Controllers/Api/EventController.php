<?php

namespace App\Http\Controllers\Api;

use App\Enums\SeatStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\EventResource;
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

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->integer('per_page', 20)));

        $paginator = Event::query()
            ->where('status', 'active')
            ->where('starts_at', '>', now())
            ->orderBy('starts_at')
            ->withCount([
                'seats as total_seats_count',
                'seats as available_seats_count' => fn ($q) => $q->where('status', SeatStatus::Available->value),
            ])
            ->with([
                'seats' => fn ($q) => $q->where('status', SeatStatus::Available->value)->select('id', 'event_id'),
            ])
            ->paginate($perPage);

        $paginator->getCollection()->transform(function (Event $event) {
            $availableSeatIds = $event->seats->pluck('id')->map(fn ($id) => (int) $id)->all();
            $holdsCount = count($this->seatLocks->getEventHolds($event->id, $availableSeatIds));
            $event->setAttribute('live_available_seats_count', max(0, $event->available_seats_count - $holdsCount));

            return $event;
        });

        return response()->json([
            'events' => EventResource::collection($paginator->getCollection())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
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
            if ($seat->status === SeatStatus::Booked->value) {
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

        $event->setAttribute('total_seats_count', $seats->count());
        $event->setAttribute('live_available_seats_count', $availableCount);

        return response()->json([
            'event' => (new EventResource($event))->resolve(),
            'hold_expires_at' => $myHoldExpiresAt ? gmdate('c', $myHoldExpiresAt) : null,
            'hold_ttl_seconds' => (int) config('services.seat_lock.ttl_seconds', 600),
            'max_seats_per_booking' => (int) config('services.seat_lock.max_seats', 6),
            'booking_fee_cents' => (int) config('services.seat_lock.booking_fee_cents', 2500),
            'seats' => $mapped->values(),
        ]);
    }
}
