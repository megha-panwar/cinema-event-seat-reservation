<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Seat extends Model
{
    use HasFactory;

    public const STATUS_AVAILABLE = 'available';

    public const STATUS_BOOKED = 'booked';

    protected $fillable = [
        'event_id',
        'row_label',
        'seat_number',
        'seat_code',
        'tier',
        'price_cents',
        'status',
    ];

    protected $casts = [
        'seat_number' => 'integer',
        'price_cents' => 'integer',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }
}
