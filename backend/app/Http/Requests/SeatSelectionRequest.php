<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SeatSelectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        $maxSeats = (int) config('services.seat_lock.max_seats', 6);

        return [
            'seat_ids' => ['required', 'array', 'min:1', "max:{$maxSeats}"],
            'seat_ids.*' => ['required', 'integer', 'distinct'],
        ];
    }
}
