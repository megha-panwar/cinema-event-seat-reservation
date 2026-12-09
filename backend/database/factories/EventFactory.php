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
            'venue_name' => 'Sala Grande · Milan',
            'stage_label' => 'STAGE · PROSCENIUM',
            'starts_at' => now()->addDays(7),
            'rows_count' => 6,
            'seats_per_row' => 10,
            'status' => 'active',
        ];
    }
}
