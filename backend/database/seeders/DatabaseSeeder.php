<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'alice@example.com'],
            [
                'name' => 'Alice Rossi',
                'password' => Hash::make('password'),
            ]
        );

        User::firstOrCreate(
            ['email' => 'bob@example.com'],
            [
                'name' => 'Bob Moretti',
                'password' => Hash::make('password'),
            ]
        );

        $symphony = Event::firstOrCreate(
            ['slug' => 'bilbaro-symphony-night'],
            [
                'title' => 'Bilbaro Symphony Night',
                'venue_name' => 'Sala Grande · Milan',
                'stage_label' => 'STAGE · PROSCENIUM',
                'starts_at' => now()->addDays(5)->setTime(20, 30),
                'rows_count' => 6,
                'seats_per_row' => 10,
                'status' => 'active',
            ]
        );

        if ($symphony->seats()->count() === 0) {
            $symphony->generateSeats(['A05', 'A06', 'C04', 'C05', 'C06', 'D07', 'D08', 'E02']);
        }

        $cinema = Event::firstOrCreate(
            ['slug' => 'cinema-paradiso-35mm'],
            [
                'title' => 'Cinema Paradiso (35mm Print)',
                'venue_name' => 'Teatro Ariston · Bologna',
                'stage_label' => 'SCREEN · 35MM PROJECTION',
                'starts_at' => now()->addDays(6)->setTime(21, 0),
                'rows_count' => 6,
                'seats_per_row' => 10,
                'status' => 'active',
            ]
        );

        if ($cinema->seats()->count() === 0) {
            $cinema->generateSeats(['B05', 'B06', 'C05', 'C06', 'D04', 'D05', 'D06', 'D07']);
        }
    }
}
