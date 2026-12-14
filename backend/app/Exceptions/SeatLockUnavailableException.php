<?php

namespace App\Exceptions;

use RuntimeException;
use Throwable;

class SeatLockUnavailableException extends RuntimeException
{
    public function __construct(
        string $message = 'Seat reservation locking service is temporarily unavailable. Please retry shortly.',
        public readonly int $statusCode = 503,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $statusCode, $previous);
    }
}
