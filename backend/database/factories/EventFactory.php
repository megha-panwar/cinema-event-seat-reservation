<?php

namespace Database\Factories;

use App\Models\Event;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Event>
 */
class EventFactory extends Factory
{
    public function definition(): array
    {
        $title = $this->faker->sentence(3);

        return [
            'slug' => Str::slug($title).'-'.$this->faker->unique()->numberBetween(100, 999),
            'title' => $title,
            'venue_name' => 'Biglietti Cinema · Rajpur Road',
            'city' => 'Dehradun',
            'screen_name' => 'Audi 1 · Dolby Atmos',
            'language' => 'Hindi',
            'format' => '2D',
            'certificate' => 'UA',
            'duration_minutes' => 148,
            'stage_label' => 'SCREEN THIS WAY',
            'starts_at' => now()->addDays(1)->setTime(18, 30),
            'rows_count' => 6,
            'seats_per_row' => 10,
            'status' => 'active',
        ];
    }
}
