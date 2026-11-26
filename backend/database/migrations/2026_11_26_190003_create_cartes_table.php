<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Cartes de fidélité : numéro unique, solde de points, niveau et statut. */
    public function up(): void
    {
        Schema::create('cartes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('niveau_id')->constrained('niveaux');
            $table->string('numero', 20)->unique();
            $table->integer('solde_points')->default(0);
            $table->string('statut', 20)->default('active');
            $table->date('date_creation');
            $table->timestamps();

            $table->index('numero');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cartes');
    }
};
