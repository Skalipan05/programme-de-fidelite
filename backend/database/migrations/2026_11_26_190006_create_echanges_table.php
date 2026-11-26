<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Échanges de points contre une récompense. */
    public function up(): void
    {
        Schema::create('echanges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('carte_id')->constrained('cartes')->cascadeOnDelete();
            $table->foreignId('recompense_id')->constrained('recompenses')->cascadeOnDelete();
            $table->integer('points_utilises');
            $table->dateTime('date_echange');
            $table->string('statut', 20)->default('Reçu');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('echanges');
    }
};
