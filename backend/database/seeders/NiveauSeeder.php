<?php

namespace Database\Seeders;

use App\Models\Niveau;
use Illuminate\Database\Seeder;

class NiveauSeeder extends Seeder
{
    public function run(): void
    {
        $niveaux = [
            ['nom' => 'Bronze', 'seuil_points' => 0, 'taux_bonus' => 0],
            ['nom' => 'Argent', 'seuil_points' => 200, 'taux_bonus' => 5],
            ['nom' => 'Or', 'seuil_points' => 500, 'taux_bonus' => 10],
            ['nom' => 'Platine', 'seuil_points' => 1000, 'taux_bonus' => 15],
        ];

        foreach ($niveaux as $niveau) {
            Niveau::create($niveau);
        }
    }
}
