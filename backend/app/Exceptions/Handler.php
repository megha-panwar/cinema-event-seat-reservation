<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * A list of exception types with their corresponding custom log levels.
     *
     * @var array<class-string<\Throwable>, \Psr\Log\LogLevel::*>
     */
    protected $levels = [
        //
    ];

    /**
     * A list of the exception types that are not reported.
     *
     * @var array<int, class-string<\Throwable>>
     */
    protected $dontReport = [
        SeatConflictException::class,
    ];

    /**
     * A list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     */
    public function register(): void
    {
        $this->renderable(function (SeatConflictException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'conflicting_seats' => $e->conflictingSeats,
            ], $e->statusCode);
        });

        $this->renderable(function (SeatLockUnavailableException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], $e->statusCode);
        });

        $this->reportable(function (Throwable $e) {
            //
        });
    }
}
