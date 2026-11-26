<?php

namespace Database\Seeders;

use App\Models\Achat;
use App\Models\Carte;
use App\Models\MouvementPoint;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Database\Seeder;

class AchatSeeder extends Seeder
{
    public function run(): void
    {
        $caissier = User::where('role', 'caissier')->firstOrFail();

        $achats = [
            ['carte' => 1, 'montant' => 150.00, 'date' => '2026-10-28 10:12:00'],
            ['carte' => 2, 'montant' => 89.50, 'date' => '2026-10-29 18:40:00'],
            ['carte' => 1, 'montant' => 45.00, 'date' => '2026-11-01 09:15:00'],
            ['carte' => 4, 'montant' => 210.00, 'date' => '2026-11-02 14:05:00'],
        ];

        foreach ($achats as $ligne) {
            $carte = Carte::with('niveau')->findOrFail($ligne['carte']);
            $points = Achat::calculerPoints($ligne['montant'], (float) $carte->niveau->taux_bonus);

            $achat = Achat::create([
                'carte_id' => $carte->id,
                'caissier_id' => $caissier->id,
                'montant' => $ligne['montant'],
                'points_gagnes' => $points,
                'date_achat' => $ligne['date'],
            ]);

            MouvementPoint::create([
                'carte_id' => $carte->id,
                'achat_id' => $achat->id,
                'type' => 'credit',
                'nombre_points' => $points,
                'date_mouvement' => $ligne['date'],
            ]);
        }

        // Notifications de démonstration pour le client Hamza.
        $hamza = User::where('email', 'hamza@email.com')->firstOrFail();
        Notification::create([
            'user_id' => $hamza->id,
            'message' => 'Votre achat de 45,00 DH vous a rapporté 5 points. Solde : 320 points.',
            'lu' => false,
            'date_notification' => '2026-11-01 09:15:00',
        ]);
        Notification::create([
            'user_id' => $hamza->id,
            'message' => 'Vous êtes passé au niveau Argent : 5 % de bonus sur chaque achat.',
            'lu' => true,
            'date_notification' => '2026-10-28 10:13:00',
        ]);
    }
}
