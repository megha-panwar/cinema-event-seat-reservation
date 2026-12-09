<?php

namespace App\Exceptions;

use RuntimeException;

class SeatConflictException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly array $conflictingSeats = [],
        public readonly int $statusCode = 409
    ) {
        parent::__construct($message, $statusCode);
    }
}
