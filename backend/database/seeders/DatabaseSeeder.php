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

        $baseDay = now('Asia/Kolkata')->addDay()->startOfDay();

        $movies = [
            [
                'key' => 'chhaava',
                'title' => 'Chhaava',
                'language' => 'Hindi',
                'format' => '2D · Dolby Atmos',
                'certificate' => 'UA',
                'duration_minutes' => 161,
                'screen_name' => 'Audi 1 · Dolby Atmos',
                'stage_label' => 'SCREEN · AUDI 1 DOLBY ATMOS',
                'booked' => ['C05', 'C06', 'D05', 'D06', 'E04', 'E05'],
            ],
            [
                'key' => 'interstellar',
                'title' => 'Interstellar (Re-Release)',
                'language' => 'English',
                'format' => 'IMAX 2D',
                'certificate' => 'UA',
                'duration_minutes' => 169,
                'screen_name' => 'Audi 3 · IMAX Laser',
                'stage_label' => 'SCREEN · AUDI 3 IMAX LASER',
                'booked' => ['C05', 'C06', 'D05', 'D06', 'F04', 'F05', 'F06', 'F07'],
            ],
            [
                'key' => 'stree-2',
                'title' => 'Stree 2',
                'language' => 'Hindi',
                'format' => '2D',
                'certificate' => 'UA',
                'duration_minutes' => 149,
                'screen_name' => 'Audi 2 · Luxe 4K',
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'booked' => ['A05', 'A06', 'C03', 'C04'],
            ],
            [
                'key' => 'dune-2',
                'title' => 'Dune: Part Two',
                'language' => 'English',
                'format' => '4K Laser',
                'certificate' => 'UA',
                'duration_minutes' => 166,
                'screen_name' => 'Audi 3 · IMAX Laser',
                'stage_label' => 'SCREEN · AUDI 3 IMAX LASER',
                'booked' => ['D04', 'D05', 'E05', 'E06'],
            ],
            [
                'key' => 'pushpa-2',
                'title' => 'Pushpa 2: The Rule',
                'language' => 'Hindi',
                'format' => '2D · Dolby Atmos',
                'certificate' => 'UA',
                'duration_minutes' => 200,
                'screen_name' => 'Audi 1 · Dolby Atmos',
                'stage_label' => 'SCREEN · AUDI 1 DOLBY ATMOS',
                'booked' => ['B04', 'B05', 'C04', 'C05', 'E05', 'E06'],
            ],
            [
                'key' => 'bhool-bhulaiyaa-3',
                'title' => 'Bhool Bhulaiyaa 3',
                'language' => 'Hindi',
                'format' => '2D',
                'certificate' => 'UA',
                'duration_minutes' => 158,
                'screen_name' => 'Audi 2 · Luxe 4K',
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'booked' => ['D03', 'D04', 'E07', 'E08'],
            ],
            [
                'key' => 'oppenheimer',
                'title' => 'Oppenheimer',
                'language' => 'English',
                'format' => 'IMAX 2D',
                'certificate' => 'UA',
                'duration_minutes' => 180,
                'screen_name' => 'Audi 3 · IMAX Laser',
                'stage_label' => 'SCREEN · AUDI 3 IMAX LASER',
                'booked' => ['D05', 'D06', 'E04', 'E05'],
            ],
            [
                'key' => '3-idiots',
                'title' => '3 Idiots (Anniversary)',
                'language' => 'Hindi',
                'format' => '2D',
                'certificate' => 'U',
                'duration_minutes' => 170,
                'screen_name' => 'Audi 2 · Luxe 4K',
                'stage_label' => 'SCREEN · AUDI 2 LUXE 4K',
                'booked' => ['C05', 'C06'],
            ],
        ];

        // Keep existing 8 demo slugs cleanly updated + seed 24 more across 4 days = 32 shows total
        $dailySchedules = [
            0 => [
                ['movie' => 'chhaava', 'slug' => 'chhaava-audi1-1130', 'time' => [11, 30]],
                ['movie' => 'chhaava', 'slug' => 'chhaava-audi1-1815', 'time' => [18, 15]],
                ['movie' => 'chhaava', 'slug' => 'chhaava-audi1-2130', 'time' => [21, 30]],
                ['movie' => 'interstellar', 'slug' => 'interstellar-audi2-1445', 'time' => [14, 45]],
                ['movie' => 'interstellar', 'slug' => 'interstellar-audi2-2100', 'time' => [21, 0]],
                ['movie' => 'stree-2', 'slug' => 'stree-2-audi2-1200', 'time' => [12, 0]],
                ['movie' => 'pushpa-2', 'slug' => 'pushpa-2-d1-1500', 'time' => [15, 0]],
                ['movie' => 'dune-2', 'slug' => 'dune-2-d1-1800', 'time' => [18, 0]],
            ],
            1 => [
                ['movie' => 'chhaava', 'slug' => 'chhaava-audi1-tomorrow-1815', 'time' => [18, 15]],
                ['movie' => 'stree-2', 'slug' => 'stree-2-audi2-tomorrow-1530', 'time' => [15, 30]],
                ['movie' => 'chhaava', 'slug' => 'chhaava-d2-1215', 'time' => [12, 15]],
                ['movie' => 'pushpa-2', 'slug' => 'pushpa-2-d2-2115', 'time' => [21, 15]],
                ['movie' => 'interstellar', 'slug' => 'interstellar-d2-1145', 'time' => [11, 45]],
                ['movie' => 'dune-2', 'slug' => 'dune-2-d2-1930', 'time' => [19, 30]],
                ['movie' => 'bhool-bhulaiyaa-3', 'slug' => 'bb3-d2-1300', 'time' => [13, 0]],
                ['movie' => 'bhool-bhulaiyaa-3', 'slug' => 'bb3-d2-2030', 'time' => [20, 30]],
            ],
            2 => [
                ['movie' => 'chhaava', 'slug' => 'chhaava-d3-1400', 'time' => [14, 0]],
                ['movie' => 'pushpa-2', 'slug' => 'pushpa-2-d3-1730', 'time' => [17, 30]],
                ['movie' => 'pushpa-2', 'slug' => 'pushpa-2-d3-2130', 'time' => [21, 30]],
                ['movie' => 'oppenheimer', 'slug' => 'oppenheimer-d3-1230', 'time' => [12, 30]],
                ['movie' => 'oppenheimer', 'slug' => 'oppenheimer-d3-1845', 'time' => [18, 45]],
                ['movie' => '3-idiots', 'slug' => '3-idiots-d3-1600', 'time' => [16, 0]],
                ['movie' => 'stree-2', 'slug' => 'stree-2-d3-1915', 'time' => [19, 15]],
                ['movie' => 'dune-2', 'slug' => 'dune-2-d3-2200', 'time' => [22, 0]],
            ],
            3 => [
                ['movie' => 'interstellar', 'slug' => 'interstellar-d4-1315', 'time' => [13, 15]],
                ['movie' => 'interstellar', 'slug' => 'interstellar-d4-2000', 'time' => [20, 0]],
                ['movie' => 'oppenheimer', 'slug' => 'oppenheimer-d4-1630', 'time' => [16, 30]],
                ['movie' => '3-idiots', 'slug' => '3-idiots-d4-1130', 'time' => [11, 30]],
                ['movie' => '3-idiots', 'slug' => '3-idiots-d4-1830', 'time' => [18, 30]],
                ['movie' => 'bhool-bhulaiyaa-3', 'slug' => 'bb3-d4-1500', 'time' => [15, 0]],
                ['movie' => 'chhaava', 'slug' => 'chhaava-d4-1945', 'time' => [19, 45]],
                ['movie' => 'pushpa-2', 'slug' => 'pushpa-2-d4-2145', 'time' => [21, 45]],
            ],
        ];

        $moviesByKey = collect($movies)->keyBy('key');

        foreach ($dailySchedules as $dayOffset => $slots) {
            $day = $baseDay->copy()->addDays($dayOffset);

            foreach ($slots as $slot) {
                $movie = $moviesByKey->get($slot['movie']);
                [$hour, $minute] = $slot['time'];

                $event = Event::updateOrCreate(
                    ['slug' => $slot['slug']],
                    [
                        'title' => $movie['title'],
                        'venue_name' => 'Biglietti Cinema · Rajpur Road',
                        'city' => 'Dehradun',
                        'screen_name' => $movie['screen_name'],
                        'language' => $movie['language'],
                        'format' => $movie['format'],
                        'certificate' => $movie['certificate'],
                        'duration_minutes' => $movie['duration_minutes'],
                        'stage_label' => $movie['stage_label'],
                        'starts_at' => $day->copy()->setTime($hour, $minute)->utc(),
                        'rows_count' => 6,
                        'seats_per_row' => 10,
                        'status' => 'active',
                    ]
                );

                if ($event->seats()->count() === 0) {
                    $event->generateSeats($movie['booked']);
                }
            }
        }
    }
}
