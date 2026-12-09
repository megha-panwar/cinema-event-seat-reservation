<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->string('city', 80)->default('Dehradun')->after('venue_name');
            $table->string('screen_name', 80)->default('Audi 1 · Dolby Atmos')->after('city');
            $table->string('language', 40)->default('Hindi')->after('screen_name');
            $table->string('format', 40)->default('2D')->after('language');
            $table->string('certificate', 16)->default('UA')->after('format');
            $table->unsignedSmallInteger('duration_minutes')->default(145)->after('certificate');
        });
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->dropColumn([
                'city',
                'screen_name',
                'language',
                'format',
                'certificate',
                'duration_minutes',
            ]);
        });
    }
};
