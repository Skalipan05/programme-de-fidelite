<?php

namespace Database\Seeders;

use App\Models\Carte;
use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        // Catalogue : les offres n'ont pas de carte (carte_id = NULL).
        $offres = [
            ['code' => 'OFFRE-5PCT', 'type_remise' => 'pourcentage', 'valeur' => 5, 'cout_points' => 50],
            ['code' => 'OFFRE-10PCT', 'type_remise' => 'pourcentage', 'valeur' => 10, 'cout_points' => 100],
            ['code' => 'OFFRE-50DH', 'type_remise' => 'montant_fixe', 'valeur' => 50, 'cout_points' => 400],
        ];

        foreach ($offres as $offre) {
            Coupon::create(array_merge($offre, [
                'actif' => true,
                'carte_id' => null,
                'duree_validite_jours' => 30,
            ]));
        }

        // Deux coupons déjà achetés par Hamza, pour la démonstration du caissier.
        $carte = Carte::where('numero', 'FID-000001')->firstOrFail();

        Coupon::create([
            'code' => 'COUP-DEMO10',
            'type_remise' => 'pourcentage',
            'valeur' => 10,
            'cout_points' => 100,
            'date_expiration' => '2026-12-20',
            'actif' => true,
            'carte_id' => $carte->id,
            'date_achat' => '2026-11-20 10:00:00',
            'duree_validite_jours' => 30,
        ]);

        Coupon::create([
            'code' => 'COUP-DEMO50',
            'type_remise' => 'montant_fixe',
            'valeur' => 50,
            'cout_points' => 400,
            'date_expiration' => '2026-12-20',
            'actif' => true,
            'carte_id' => $carte->id,
            'date_achat' => '2026-11-22 15:30:00',
            'duree_validite_jours' => 30,
        ]);
    }
}
