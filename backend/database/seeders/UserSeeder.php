<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            ['nom' => 'Admin Général', 'email' => 'admin@fidelite.ma', 'password' => 'admin123', 'role' => 'admin'],
            ['nom' => 'Caissier Ahmed', 'email' => 'caissier@fidelite.ma', 'password' => 'caisse123', 'role' => 'caissier'],
            ['nom' => 'Hamza Didouch', 'email' => 'hamza@email.com', 'password' => 'client123', 'role' => 'client'],
            ['nom' => 'Omar El Fassi', 'email' => 'omar@email.com', 'password' => 'client123', 'role' => 'client'],
            ['nom' => 'Salma Idrissi', 'email' => 'salma@email.com', 'password' => 'client123', 'role' => 'client'],
            ['nom' => 'Karim Tazi', 'email' => 'karim@email.com', 'password' => 'client123', 'role' => 'client'],
        ];

        foreach ($users as $user) {
            // Le cast « password => hashed » du modèle hache automatiquement le mot de passe.
            User::create($user);
        }
    }
}
