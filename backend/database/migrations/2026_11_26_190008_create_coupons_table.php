<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Coupons : les lignes avec carte_id = NULL sont des OFFRES (catalogue),
     * les autres sont des coupons achetés par un client avec ses points.
     */
    public function up(): void
    {
        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('type_remise', 50);
            $table->decimal('valeur', 10, 2);
            $table->integer('cout_points')->default(0);
            $table->date('date_expiration')->nullable();
            $table->boolean('actif')->default(true);
            $table->foreignId('carte_id')->nullable()->constrained('cartes')->cascadeOnDelete();
            $table->dateTime('date_achat')->nullable();
            $table->integer('duree_validite_jours')->default(30);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupons');
    }
};
