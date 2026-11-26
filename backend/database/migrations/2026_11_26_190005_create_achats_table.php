<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Achats enregistrés par les caissiers. */
    public function up(): void
    {
        Schema::create('achats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('carte_id')->constrained('cartes')->cascadeOnDelete();
            $table->foreignId('caissier_id')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('montant', 10, 2);
            $table->integer('points_gagnes');
            $table->dateTime('date_achat');
            $table->timestamps();

            $table->index('date_achat');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('achats');
    }
};
