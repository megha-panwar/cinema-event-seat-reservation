<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\SeatHoldController;
use App\Http\Controllers\Api\StripeWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/user', [AuthController::class, 'me']);
    });
});

Route::get('/events', [EventController::class, 'index']);
Route::get('/events/{event}/seats', [EventController::class, 'seats']);

Route::middleware('auth:sanctum')->group(function () {
    Route::middleware('throttle:seat-writes')->group(function () {
        Route::post('/events/{event}/holds', [SeatHoldController::class, 'store']);
        Route::delete('/events/{event}/holds', [SeatHoldController::class, 'destroy']);
        Route::post('/events/{event}/bookings', [BookingController::class, 'store']);
        Route::delete('/bookings/{booking}', [BookingController::class, 'destroy']);
        Route::post('/bookings/{booking}/simulate-payment', [BookingController::class, 'simulatePayment']);
    });

    Route::get('/bookings', [BookingController::class, 'index']);
    Route::get('/bookings/{booking}', [BookingController::class, 'show']);
});

Route::post('/webhooks/stripe', [StripeWebhookController::class, 'handle'])
    ->middleware('throttle:webhooks');
