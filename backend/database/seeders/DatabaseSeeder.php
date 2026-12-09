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
                'name' => 'Aarav Rawat',
                'password' => Hash::make('password'),
            ]
        );

        User::firstOrCreate(
            ['email' => 'bob@example.com'],
            [
                'name' => 'Priya Bisht',
                'password' => Hash::make('password'),
            ]
        );

        $today = now()->startOfDay();
        $tomorrow = now()->addDay()->startOfDay();

        $shows = [
            // Audi 1 · Dolby Atmos
            [
                'slug' => 'chhaava-audi1-1130',
                'title' => 'Chhaava',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 1 · Dolby Atmos',
                'language' => 'Hindi',
                'format' => '2D · Dolby Atmos',
                'certificate' => 'UA',
                'duration_minutes' => 161,
                'stage_label' => 'SCREEN · AUDI 1 DOLBY ATMOS',
                'starts_at' => $today->copy()->setTime(11, 30),
                'booked' => ['C05', 'C06', 'D05', 'D06', 'E04', 'E05'],
            ],
            [
                'slug' => 'chhaava-audi1-1815',
                'title' => 'Chhaava',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 1 · Dolby Atmos',
                'language' => 'Hindi',
                'format' => '2D · Dolby Atmos',
                'certificate' => 'UA',
                'duration_minutes' => 161,
                'stage_label' => 'SCREEN · AUDI 1 DOLBY ATMOS',
                'starts_at' => $today->copy()->setTime(18, 15),
                'booked' => ['B04', 'B05', 'C04', 'C05', 'C06', 'E05', 'E06', 'F05', 'F06'],
            ],
            [
                'slug' => 'chhaava-audi1-2130',
                'title' => 'Chhaava',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 1 · Dolby Atmos',
                'language' => 'Hindi',
                'format' => '2D · Dolby Atmos',
                'certificate' => 'UA',
                'duration_minutes' => 161,
                'stage_label' => 'SCREEN · AUDI 1 DOLBY ATMOS',
                'starts_at' => $today->copy()->setTime(21, 30),
                'booked' => ['D03', 'D04', 'E07', 'E08'],
            ],
            [
                'slug' => 'chhaava-audi1-tomorrow-1815',
                'title' => 'Chhaava',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 1 · Dolby Atmos',
                'language' => 'Hindi',
                'format' => '2D · Dolby Atmos',
                'certificate' => 'UA',
                'duration_minutes' => 161,
                'stage_label' => 'SCREEN · AUDI 1 DOLBY ATMOS',
                'starts_at' => $tomorrow->copy()->setTime(18, 15),
                'booked' => ['E05', 'E06'],
            ],

            // Audi 2 · Luxe 4K Laser
            [
                'slug' => 'interstellar-audi2-1445',
                'title' => 'Interstellar (Re-Release)',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 2 · Luxe 4K',
                'language' => 'English',
                'format' => '4K Laser',
                'certificate' => 'UA',
                'duration_minutes' => 169,
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'starts_at' => $today->copy()->setTime(14, 45),
                'booked' => ['C05', 'C06', 'D05', 'D06', 'F04', 'F05', 'F06', 'F07'],
            ],
            [
                'slug' => 'interstellar-audi2-2100',
                'title' => 'Interstellar (Re-Release)',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 2 · Luxe 4K',
                'language' => 'English',
                'format' => '4K Laser',
                'certificate' => 'UA',
                'duration_minutes' => 169,
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'starts_at' => $today->copy()->setTime(21, 0),
                'booked' => ['D04', 'D05', 'E05', 'E06'],
            ],
            [
                'slug' => 'stree-2-audi2-1200',
                'title' => 'Stree 2',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 2 · Luxe 4K',
                'language' => 'Hindi',
                'format' => '2D',
                'certificate' => 'UA',
                'duration_minutes' => 149,
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'starts_at' => $today->copy()->setTime(12, 0),
                'booked' => ['A05', 'A06', 'C03', 'C04'],
            ],
            [
                'slug' => 'stree-2-audi2-tomorrow-1530',
                'title' => 'Stree 2',
                'venue_name' => 'Biglietti Cinema · Rajpur Road',
                'city' => 'Dehradun',
                'screen_name' => 'Audi 2 · Luxe 4K',
                'language' => 'Hindi',
                'format' => '2D',
                'certificate' => 'UA',
                'duration_minutes' => 149,
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'starts_at' => $tomorrow->copy()->setTime(15, 30),
                'booked' => ['D05', 'D06'],
            ],
        ];

        foreach ($shows as $show) {
            $booked = $show['booked'];
            unset($show['booked']);

            $event = Event::firstOrCreate(
                ['slug' => $show['slug']],
                array_merge($show, [
                    'rows_count' => 6,
                    'seats_per_row' => 10,
                    'status' => 'active',
                ])
            );

            if ($event->seats()->count() === 0) {
                $event->generateSeats($booked);
            }
        }
    }
}
