<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Booking
 */
class BookingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'status' => $this->status,
            'subtotal_cents' => $this->subtotal_cents,
            'fee_cents' => $this->fee_cents,
            'total_cents' => $this->total_cents,
            'payment_intent_id' => $this->payment_intent_id,
            'expires_at' => $this->expires_at?->toIso8601String(),
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'event' => $this->event ? [
                'id' => $this->event->id,
                'title' => $this->event->title,
                'venue_name' => $this->event->venue_name,
                'city' => $this->event->city,
                'screen_name' => $this->event->screen_name,
                'starts_at' => $this->event->starts_at?->toIso8601String(),
            ] : null,
            'seats' => $this->items->map(fn ($item) => [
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
