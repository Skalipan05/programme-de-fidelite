<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Utilisations de coupons : un coupon ne peut être utilisé qu'une seule fois. */
    public function up(): void
    {
        Schema::create('coupon_utilisations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->unique()->constrained('coupons')->cascadeOnDelete();
            $table->foreignId('carte_id')->constrained('cartes')->cascadeOnDelete();
            $table->dateTime('date_utilisation');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupon_utilisations');
    }
};
