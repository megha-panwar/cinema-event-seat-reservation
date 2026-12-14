<?php

namespace App\Enums;

enum SeatStatus: string
{
    case Available = 'available';
    case Booked = 'booked';
}
