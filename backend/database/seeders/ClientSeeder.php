<?php

namespace Database\Seeders;

use App\Models\Carte;
use App\Models\Client;
use App\Models\Niveau;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClientSeeder extends Seeder
{
    public function run(): void
    {
        $profils = [
            ['email' => 'hamza@email.com', 'telephone' => '0612345601', 'date_inscription' => '2026-09-12', 'solde' => 320],
            ['email' => 'omar@email.com', 'telephone' => '0612345602', 'date_inscription' => '2026-09-20', 'solde' => 640],
            ['email' => 'salma@email.com', 'telephone' => '0612345603', 'date_inscription' => '2026-10-05', 'solde' => 120],
            ['email' => 'karim@email.com', 'telephone' => '0612345604', 'date_inscription' => '2026-10-18', 'solde' => 1050],
        ];

        foreach ($profils as $profil) {
            $user = User::where('email', $profil['email'])->firstOrFail();

            $client = Client::create([
                'user_id' => $user->id,
                'telephone' => $profil['telephone'],
                'date_inscription' => $profil['date_inscription'],
            ]);

            $niveau = Carte::niveauPour($profil['solde']) ?? Niveau::orderBy('seuil_points')->firstOrFail();

            Carte::create([
                'client_id' => $client->id,
                'niveau_id' => $niveau->id,
                'numero' => 'FID-'.str_pad((string) $client->id, 6, '0', STR_PAD_LEFT),
                'solde_points' => $profil['solde'],
                'statut' => 'active',
                'date_creation' => $profil['date_inscription'],
            ]);
        }
    }
}
