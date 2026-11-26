<?php

namespace App\Http\Controllers;

use App\Models\Achat;
use App\Models\Carte;
use App\Models\Client;
use App\Models\Echange;
use App\Models\Niveau;
use App\Models\Recompense;
use Illuminate\Http\Request;

class StatsController extends Controller
{
    /** Statistiques du tableau de bord administrateur. */
    public function index()
    {
        $cartesActives = Carte::where('statut', 'active')->count();

        $repartition = Niveau::orderBy('seuil_points')
            ->withCount('cartes')
            ->get()
            ->map(fn (Niveau $niveau) => [
                'id' => $niveau->id,
                'nom' => $niveau->nom,
                'seuil_points' => $niveau->seuil_points,
                'taux_bonus' => $niveau->taux_bonus,
                'cartes' => $niveau->cartes_count,
            ]);

        $derniersAchats = Achat::with(['carte.client.user', 'caissier'])
            ->orderByDesc('date_achat')
            ->limit(5)
            ->get()
            ->map(fn (Achat $achat) => [
                'id' => $achat->id,
                'client' => $achat->carte?->client?->user?->nom,
                'carte' => $achat->carte?->numero,
                'montant' => $achat->montant,
                'points_gagnes' => $achat->points_gagnes,
                'date_achat' => $achat->date_achat?->toDateTimeString(),
                'caissier' => $achat->caissier?->nom,
            ]);

        $topRecompenses = Recompense::withCount('echanges')
            ->orderByDesc('echanges_count')
            ->limit(5)
            ->get()
            ->map(fn (Recompense $recompense) => [
                'id' => $recompense->id,
                'nom' => $recompense->nom,
                'cout_points' => $recompense->cout_points,
                'echanges' => $recompense->echanges_count,
            ]);

        return response()->json([
            'data' => [
                'clients' => Client::count(),
                'cartes_actives' => $cartesActives,
                'achats' => Achat::count(),
                'echanges' => Echange::count(),
                'points_distribues' => (int) Achat::sum('points_gagnes'),
                'points_depenses' => (int) Echange::sum('points_utilises'),
                'chiffre_affaires' => (float) Achat::sum('montant'),
                'points_en_circulation' => (int) Carte::sum('solde_points'),
                'repartition_niveaux' => $repartition,
                'derniers_achats' => $derniersAchats,
                'top_recompenses' => $topRecompenses,
            ],
        ]);
    }

    /** Données du tableau de bord client connecté. */
    public function mesDonnees(Request $request)
    {
        $client = $request->user()->client;

        if (! $client) {
            return response()->json(['message' => 'Aucun profil client associé à ce compte.'], 404);
        }

        $carte = $client->carte()->with('niveau')->first();

        if (! $carte) {
            return response()->json(['message' => 'Aucune carte de fidélité associée à ce client.'], 404);
        }

        $niveaux = Niveau::orderBy('seuil_points')->get();
        $niveauActuel = $carte->niveau;
        $niveauSuivant = $niveaux->firstWhere('seuil_points', '>', $carte->solde_points);

        $achats = $carte->achats()
            ->orderByDesc('date_achat')
            ->limit(20)
            ->get()
            ->map(fn (Achat $achat) => [
                'id' => $achat->id,
                'montant' => $achat->montant,
                'points_gagnes' => $achat->points_gagnes,
                'date_achat' => $achat->date_achat?->toDateTimeString(),
            ]);

        $echanges = $carte->echanges()
            ->with('recompense')
            ->orderByDesc('date_echange')
            ->limit(20)
            ->get()
            ->map(fn (Echange $echange) => [
                'id' => $echange->id,
                'points_utilises' => $echange->points_utilises,
                'date_echange' => $echange->date_echange?->toDateTimeString(),
                'statut' => $echange->statut,
                'recompense' => $echange->recompense?->nom,
            ]);

        $mouvements = $carte->mouvements()
            ->orderByDesc('date_mouvement')
            ->limit(30)
            ->get()
            ->map(fn ($mouvement) => [
                'id' => $mouvement->id,
                'type' => $mouvement->type,
                'nombre_points' => $mouvement->nombre_points,
                'date_mouvement' => $mouvement->date_mouvement?->toDateTimeString(),
            ]);

        return response()->json([
            'data' => [
                'client' => [
                    'id' => $client->id,
                    'nom' => $client->user?->nom,
                    'email' => $client->user?->email,
                    'telephone' => $client->telephone,
                    'date_inscription' => $client->date_inscription?->toDateString(),
                ],
                'carte' => [
                    'id' => $carte->id,
                    'numero' => $carte->numero,
                    'solde_points' => $carte->solde_points,
                    'statut' => $carte->statut,
                    'date_creation' => $carte->date_creation?->toDateString(),
                ],
                'niveau' => $niveauActuel,
                'niveau_suivant' => $niveauSuivant,
                'progression' => $niveauSuivant
                    ? [
                        'points_restants' => max(0, $niveauSuivant->seuil_points - $carte->solde_points),
                        'pourcentage' => (int) round(
                            (($carte->solde_points - $niveauActuel->seuil_points) /
                                max(1, $niveauSuivant->seuil_points - $niveauActuel->seuil_points)) * 100
                        ),
                    ]
                    : null,
                'achats' => $achats,
                'echanges' => $echanges,
                'mouvements' => $mouvements,
                'notifications' => $request->user()->notifications()
                    ->orderByDesc('date_notification')
                    ->limit(10)
                    ->get(),
            ],
        ]);
    }
}
