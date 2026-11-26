<?php

namespace App\Http\Controllers;

use App\Models\Carte;
use App\Models\Echange;
use App\Models\MouvementPoint;
use App\Models\Notification;
use App\Models\Recompense;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EchangeController extends Controller
{
    public function index(Request $request)
    {
        $query = Echange::with(['carte.client.user', 'recompense'])
            ->orderByDesc('date_echange');

        if ($request->filled('carte_id')) {
            $query->where('carte_id', $request->integer('carte_id'));
        }

        // Un client ne consulte que ses propres échanges.
        if ($request->user()?->isClient()) {
            $carteId = $request->user()->client?->carte?->id;
            $query->where('carte_id', $carteId ?? 0);
        }

        $echanges = $query->limit((int) $request->query('limit', 50))->get();

        return response()->json([
            'data' => $echanges->map(fn (Echange $echange) => $this->present($echange)),
        ]);
    }

    /**
     * Échange de points — diagramme de séquence « échanger des points ».
     * Vérifie récompense active, solde suffisant et stock disponible.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'carte_id' => ['required', 'integer', 'exists:cartes,id'],
            'recompense_id' => ['required', 'integer', 'exists:recompenses,id'],
        ]);

        $resultat = DB::transaction(function () use ($data, $request) {
            /** @var Carte $carte */
            $carte = Carte::with('niveau')->lockForUpdate()->findOrFail($data['carte_id']);
            /** @var Recompense $recompense */
            $recompense = Recompense::lockForUpdate()->findOrFail($data['recompense_id']);

            // Un client ne peut échanger que sur sa propre carte.
            if ($request->user()->isClient() && $carte->client_id !== $request->user()->client?->id) {
                return ['erreur' => 'Cette carte ne vous appartient pas.', 'code' => 'CARTE_ETRANGERE', 'statut' => 403];
            }

            if (! $recompense->actif) {
                return ['erreur' => 'Cette récompense est désactivée.', 'code' => 'RECOMPENSE_INACTIVE', 'statut' => 422];
            }

            if ($carte->statut !== 'active') {
                return ['erreur' => 'Cette carte est inactive.', 'code' => 'CARTE_INACTIVE', 'statut' => 422];
            }

            if ($carte->solde_points < $recompense->cout_points) {
                $manque = $recompense->cout_points - $carte->solde_points;

                return [
                    'erreur' => "Solde insuffisant (il vous manque {$manque} points).",
                    'code' => 'SOLDE_INSUFFISANT',
                    'statut' => 422,
                ];
            }

            if ($recompense->stock <= 0) {
                return ['erreur' => 'Stock épuisé pour cette récompense.', 'code' => 'STOCK_EPUISE', 'statut' => 422];
            }

            $echange = Echange::create([
                'carte_id' => $carte->id,
                'recompense_id' => $recompense->id,
                'points_utilises' => $recompense->cout_points,
                'date_echange' => now(),
                'statut' => 'Reçu',
            ]);

            MouvementPoint::create([
                'carte_id' => $carte->id,
                'echange_id' => $echange->id,
                'type' => 'debit',
                'nombre_points' => $recompense->cout_points,
                'date_mouvement' => now(),
            ]);

            $carte->solde_points -= $recompense->cout_points;
            $niveau = Carte::niveauPour($carte->solde_points);
            if ($niveau) {
                $carte->niveau_id = $niveau->id;
            }
            $carte->save();

            $recompense->stock -= 1;
            $recompense->save();

            if ($carte->client?->user) {
                Notification::create([
                    'user_id' => $carte->client->user_id,
                    'message' => "Échange effectué : « {$recompense->nom} » pour {$recompense->cout_points} points.",
                    'lu' => false,
                    'date_notification' => now(),
                ]);
            }

            return [
                'echange' => $echange,
                'recompense' => $recompense,
                'nouveau_solde' => $carte->solde_points,
                'stock_restant' => $recompense->stock,
            ];
        });

        if (isset($resultat['erreur'])) {
            return response()->json([
                'message' => $resultat['erreur'],
                'code' => $resultat['code'],
            ], $resultat['statut']);
        }

        return response()->json([
            'message' => "Échange réussi : « {$resultat['recompense']->nom} » pour {$resultat['recompense']->cout_points} points !",
            'data' => [
                'echange' => $this->present($resultat['echange']),
                'nouveau_solde' => $resultat['nouveau_solde'],
                'stock_restant' => $resultat['stock_restant'],
            ],
        ], 201);
    }

    private function present(Echange $echange): array
    {
        return [
            'id' => $echange->id,
            'carte_id' => $echange->carte_id,
            'recompense_id' => $echange->recompense_id,
            'points_utilises' => $echange->points_utilises,
            'date_echange' => $echange->date_echange?->toDateTimeString(),
            'statut' => $echange->statut,
            'recompense' => [
                'id' => $echange->recompense?->id,
                'nom' => $echange->recompense?->nom,
                'cout_points' => $echange->recompense?->cout_points,
            ],
            'client' => $echange->carte?->client?->user?->nom,
        ];
    }
}
