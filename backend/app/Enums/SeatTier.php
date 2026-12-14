<?php

namespace App\Enums;

enum SeatTier: string
{
    case Silver = 'silver';
    case Gold = 'gold';
    case Platinum = 'platinum';

    public function label(): string
    {
        return match ($this) {
            self::Silver => 'Silver',
            self::Gold => 'Gold',
            self::Platinum => 'Platinum',
        };
    }

    public function defaultPriceCents(): int
    {
        return match ($this) {
            self::Silver => 18000,
            self::Gold => 26000,
            self::Platinum => 38000,
        };
    }
}
