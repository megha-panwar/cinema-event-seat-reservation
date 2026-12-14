<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReleaseSeatsRequest;
use App\Http\Requests\SeatSelectionRequest;
use App\Models\Event;
use App\Services\SeatLock\SeatLockService;
use Illuminate\Http\JsonResponse;

class SeatHoldController extends Controller
{
    public function __construct(
        private readonly SeatLockService $seatLocks
    ) {}

    public function store(SeatSelectionRequest $request, Event $event): JsonResponse
    {
        $hold = $this->seatLocks->acquire($event, $request->validated('seat_ids'), $request->user()->id);

        return response()->json([
            'message' => 'Seats locked successfully.',
            'hold' => $hold,
        ], 201);
    }

    public function destroy(ReleaseSeatsRequest $request, Event $event): JsonResponse
    {
        $this->seatLocks->release($event, $request->validated('seat_ids', []), $request->user()->id);

        return response()->json([
            'message' => 'Seat holds released.',
        ]);
    }
}
