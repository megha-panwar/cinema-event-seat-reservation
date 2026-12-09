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
     * Populate the auditorium seat grid for this event.
     */
    public function generateSeats(array $preBookedCodes = []): void
    {
        $rows = range('A', chr(ord('A') + $this->rows_count - 1));
        $now = now();
        $records = [];

        foreach ($rows as $rowLabel) {
            $isOrchestra = in_array($rowLabel, ['A', 'B'], true);
            $tier = $isOrchestra ? 'orchestra' : 'grand_tier';
            $priceCents = $isOrchestra ? 2800 : 1800;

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
