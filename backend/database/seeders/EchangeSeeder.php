<?php

namespace Database\Seeders;

use App\Models\Carte;
use App\Models\Echange;
use App\Models\MouvementPoint;
use App\Models\Recompense;
use Illuminate\Database\Seeder;

class EchangeSeeder extends Seeder
{
    public function run(): void
    {
        $carte = Carte::findOrFail(2);            // Omar El Fassi (Or)
        $recompense = Recompense::findOrFail(1);  // Café offert

        $echange = Echange::create([
            'carte_id' => $carte->id,
            'recompense_id' => $recompense->id,
            'points_utilises' => $recompense->cout_points,
            'date_echange' => '2026-11-01 18:50:00',
            'statut' => 'Reçu',
        ]);

        MouvementPoint::create([
            'carte_id' => $carte->id,
            'echange_id' => $echange->id,
            'type' => 'debit',
            'nombre_points' => $recompense->cout_points,
            'date_mouvement' => '2026-11-01 18:50:00',
        ]);
    }
}
