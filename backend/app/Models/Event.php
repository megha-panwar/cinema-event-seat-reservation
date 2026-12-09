<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'title',
        'venue_name',
        'city',
        'screen_name',
        'language',
        'format',
        'certificate',
        'duration_minutes',
        'stage_label',
        'starts_at',
        'rows_count',
        'seats_per_row',
        'status',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'rows_count' => 'integer',
        'seats_per_row' => 'integer',
        'duration_minutes' => 'integer',
    ];

    public function seats(): HasMany
    {
        return $this->hasMany(Seat::class)->orderBy('row_label')->orderBy('seat_number');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    /**
     * Populate the 2-room cinema auditorium seat grid (Silver, Gold, Platinum in INR paise).
     */
    public function generateSeats(array $preBookedCodes = []): void
    {
        $rows = range('A', chr(ord('A') + $this->rows_count - 1));
        $now = now();
        $records = [];

        foreach ($rows as $rowLabel) {
            [$tier, $priceCents] = match (true) {
                in_array($rowLabel, ['A', 'B'], true) => ['silver', 18000],
                in_array($rowLabel, ['C', 'D'], true) => ['gold', 26000],
                default => ['platinum', 38000],
            };

            for ($num = 1; $num <= $this->seats_per_row; $num++) {
                $code = sprintf('%s%02d', $rowLabel, $num);
                $records[] = [
                    'event_id' => $this->id,
                    'row_label' => $rowLabel,
                    'seat_number' => $num,
                    'seat_code' => $code,
                    'tier' => $tier,
                    'price_cents' => $priceCents,
                    'status' => in_array($code, $preBookedCodes, true) ? 'booked' : 'available',
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        Seat::insert($records);
    }
}
