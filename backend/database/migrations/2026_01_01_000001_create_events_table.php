<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->string('venue_name');
            $table->string('stage_label')->default('STAGE · PROSCENIUM');
            $table->timestamp('starts_at');
            $table->unsignedTinyInteger('rows_count')->default(6);
            $table->unsignedTinyInteger('seats_per_row')->default(10);
            $table->string('status', 32)->default('active');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
