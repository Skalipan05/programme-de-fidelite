<?php

namespace Database\Seeders;

use App\Models\Recompense;
use Illuminate\Database\Seeder;

class RecompenseSeeder extends Seeder
{
    public function run(): void
    {
        $recompenses = [
            ['nom' => 'Café offert', 'description' => 'Un café gratuit au comptoir', 'cout_points' => 50, 'stock' => 20, 'actif' => true],
            ['nom' => 'Repas offert', 'description' => 'Formule midi complète', 'cout_points' => 250, 'stock' => 8, 'actif' => true],
            ['nom' => 'Sac surprise Platine', 'description' => 'Offre exclusive membres Platine', 'cout_points' => 800, 'stock' => 0, 'actif' => true],
        ];

        foreach ($recompenses as $recompense) {
            Recompense::create($recompense);
        }
    }
}
