<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Jeu de données de démonstration, identique aux comptes affichés
     * sur la page de connexion du frontend.
     */
    public function run(): void
    {
        $this->call([
            NiveauSeeder::class,
            RecompenseSeeder::class,
            UserSeeder::class,
            ClientSeeder::class,
            AchatSeeder::class,
            EchangeSeeder::class,
            CouponSeeder::class,
        ]);
    }
}
