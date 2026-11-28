<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Un achat peut utiliser un coupon acheté par le client avec ses points.
     * On conserve le montant initial et la remise appliquée pour le suivi.
     */
    public function up(): void
    {
        Schema::table('achats', function (Blueprint $table) {
            $table->foreignId('coupon_id')->nullable()->after('caissier_id')
                ->constrained('coupons')->nullOnDelete();
            $table->decimal('montant_initial', 10, 2)->nullable()->after('montant');
            $table->decimal('remise', 10, 2)->default(0)->after('montant_initial');
        });
    }

    public function down(): void
    {
        Schema::table('achats', function (Blueprint $table) {
            $table->dropConstrainedForeignId('coupon_id');
            $table->dropColumn(['montant_initial', 'remise']);
        });
    }
};
