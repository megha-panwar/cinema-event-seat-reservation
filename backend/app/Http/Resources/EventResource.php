<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Event
 */
class EventResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'venue_name' => $this->venue_name,
            'city' => $this->city,
            'screen_name' => $this->screen_name,
            'language' => $this->language,
            'format' => $this->format,
            'certificate' => $this->certificate,
            'duration_minutes' => $this->duration_minutes,
            'stage_label' => $this->stage_label,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'is_past' => $this->starts_at?->isPast() ?? false,
            'rows_count' => $this->rows_count,
            'seats_per_row' => $this->seats_per_row,
            'total_seats_count' => (int) ($this->total_seats_count ?? 0),
            'available_seats_count' => (int) ($this->live_available_seats_count ?? $this->available_seats_count ?? 0),
        ];
    }
}
