<?php

namespace App\Providers;

use App\Services\SeatLock\ArraySeatLockDriver;
use App\Services\SeatLock\RedisSeatLockDriver;
use App\Services\SeatLock\SeatLockDriver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(SeatLockDriver::class, function () {
            return config('services.seat_lock.driver') === 'array'
                ? new ArraySeatLockDriver()
                : new RedisSeatLockDriver();
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
