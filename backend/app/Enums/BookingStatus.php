<?php

namespace App\Enums;

enum BookingStatus: string
{
    case Pending = 'pending';
    case Confirmed = 'confirmed';
    case Failed = 'failed';
    case Expired = 'expired';
    case Cancelled = 'cancelled';

    public function canTransitionTo(self $next): bool
    {
        if ($this === $next) {
            return false;
        }

        return match ($this) {
            self::Pending => in_array($next, [self::Confirmed, self::Failed, self::Expired, self::Cancelled], true),
            self::Expired => in_array($next, [self::Confirmed, self::Failed], true),
            self::Confirmed, self::Failed, self::Cancelled => false,
        };
    }

    public function isTerminal(): bool
    {
        return in_array($this, [self::Confirmed, self::Failed, self::Cancelled], true);
    }
}
