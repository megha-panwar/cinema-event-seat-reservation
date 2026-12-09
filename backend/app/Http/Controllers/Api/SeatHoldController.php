<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\SeatConflictException;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Services\SeatLock\SeatLockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SeatHoldController extends Controller
{
    public function __construct(
        private readonly SeatLockService $seatLocks
    ) {
    }

    public function store(Request $request, Event $event): JsonResponse
    {
        $maxSeats = (int) config('services.seat_lock.max_seats', 6);
        $validated = $request->validate([
            'seat_ids' => ['required', 'array', 'min:1', "max:{$maxSeats}"],
            'seat_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        try {
            $hold = $this->seatLocks->acquire($event, $validated['seat_ids'], $request->user()->id);

            return response()->json([
                'message' => 'Seats locked successfully.',
                'hold' => $hold,
            ], 201);
        } catch (SeatConflictException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'conflicting_seats' => $e->conflictingSeats,
            ], $e->statusCode);
        }
    }

    public function destroy(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'seat_ids' => ['sometimes', 'array'],
            'seat_ids.*' => ['integer', 'distinct'],
        ]);

        $this->seatLocks->release($event, $validated['seat_ids'] ?? [], $request->user()->id);

        return response()->json([
            'message' => 'Seat holds released.',
        ]);
    }
}
