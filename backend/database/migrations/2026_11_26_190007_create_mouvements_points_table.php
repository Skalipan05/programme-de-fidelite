<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Historique de tous les crédits et débits de points. */
    public function up(): void
    {
        Schema::create('mouvements_points', function (Blueprint $table) {
            $table->id();
            $table->foreignId('carte_id')->constrained('cartes')->cascadeOnDelete();
            $table->foreignId('achat_id')->nullable()->constrained('achats')->nullOnDelete();
            $table->foreignId('echange_id')->nullable()->constrained('echanges')->nullOnDelete();
            $table->string('type', 20);
            $table->integer('nombre_points');
            $table->dateTime('date_mouvement');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mouvements_points');
    }
};
