<?php

namespace App\Console\Commands;

use App\Services\BookingService;
use Illuminate\Console\Command;

class ExpireStaleBookings extends Command
{
    protected $signature = 'bookings:expire-stale';

    protected $description = 'Mark pending bookings whose seat-hold window has elapsed as expired';

    public function handle(BookingService $bookings): int
    {
        $expired = $bookings->expireStalePendingBookings();
        $this->info("Expired {$expired} stale pending booking(s).");

        return self::SUCCESS;
    }
}
