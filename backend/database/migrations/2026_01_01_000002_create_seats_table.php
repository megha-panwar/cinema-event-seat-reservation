<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->string('row_label', 4);
            $table->unsignedTinyInteger('seat_number');
            $table->string('seat_code', 8);
            $table->string('tier', 32)->default('grand_tier');
            $table->unsignedInteger('price_cents');
            $table->string('status', 32)->default('available');
            $table->timestamps();

            $table->unique(['event_id', 'seat_code']);
            $table->index(['event_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seats');
    }
};
