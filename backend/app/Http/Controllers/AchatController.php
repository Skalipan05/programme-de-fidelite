<?php

namespace App\Http\Controllers;

use App\Models\Achat;
use App\Models\Carte;
use App\Models\MouvementPoint;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AchatController extends Controller
{
    /** Historique des achats (filtrable par carte ou par caissier). */
    public function index(Request $request)
    {
        $query = Achat::with(['carte.client.user', 'caissier'])
            ->orderByDesc('date_achat');

        if ($request->filled('carte_id')) {
            $query->where('carte_id', $request->integer('carte_id'));
        }

        // Un client ne consulte que ses propres achats.
        if ($request->user()?->isClient()) {
            $carteId = $request->user()->client?->carte?->id;
            $query->where('carte_id', $carteId ?? 0);
        }

        if ($request->filled('caissier_id')) {
            $query->where('caissier_id', $request->integer('caissier_id'));
        }

        $achats = $query->limit((int) $request->query('limit', 50))->get();

        return response()->json([
            'data' => $achats->map(fn (Achat $achat) => $this->present($achat)),
        ]);
    }

    /**
     * Enregistrement d'un achat — diagramme de séquence « enregistrer un achat ».
     * Transaction : achat + mouvement de points + solde + niveau + notification.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'carte_id' => ['required', 'integer', 'exists:cartes,id'],
            'montant' => ['required', 'numeric', 'min:0.01'],
        ]);

        $resultat = DB::transaction(function () use ($data, $request) {
            /** @var Carte $carte */
            $carte = Carte::with('niveau')->lockForUpdate()->findOrFail($data['carte_id']);

            if ($carte->statut !== 'active') {
                return ['erreur' => 'Cette carte est inactive.', 'code' => 'CARTE_INACTIVE', 'statut' => 422];
            }

            $ancienSolde = $carte->solde_points;
            $tauxBonus = (float) ($carte->niveau?->taux_bonus ?? 0);
            $points = Achat::calculerPoints((float) $data['montant'], $tauxBonus);

            if ($points <= 0) {
                return [
                    'erreur' => 'Le montant est trop faible pour générer des points (minimum 10 DH).',
                    'code' => 'MONTANT_INSUFFISANT',
                    'statut' => 422,
                ];
            }

            $achat = Achat::create([
                'carte_id' => $carte->id,
                'caissier_id' => $request->user()->id,
                'montant' => $data['montant'],
                'points_gagnes' => $points,
                'date_achat' => now(),
            ]);

            $nouveauSolde = $ancienSolde + $points;

            MouvementPoint::create([
                'carte_id' => $carte->id,
                'achat_id' => $achat->id,
                'type' => 'credit',
                'nombre_points' => $points,
                'date_mouvement' => now(),
            ]);

            $carte->solde_points = $nouveauSolde;
            $nouveauNiveau = Carte::niveauPour($nouveauSolde);
            if ($nouveauNiveau) {
                $carte->niveau_id = $nouveauNiveau->id;
            }
            $carte->save();
            $carte->load('niveau');

            if ($carte->client?->user) {
                Notification::create([
                    'user_id' => $carte->client->user_id,
                    'message' => "Achat de {$data['montant']} DH : +{$points} points. Nouveau solde : {$nouveauSolde} points.",
                    'lu' => false,
                    'date_notification' => now(),
                ]);
            }

            return [
                'achat' => $achat->load('caissier'),
                'ancien_solde' => $ancienSolde,
                'nouveau_solde' => $nouveauSolde,
                'points_gagnes' => $points,
                'niveau' => $carte->niveau,
            ];
        });

        if (isset($resultat['erreur'])) {
            return response()->json([
                'message' => $resultat['erreur'],
                'code' => $resultat['code'],
            ], $resultat['statut']);
        }

        return response()->json([
            'message' => "Achat enregistré : +{$resultat['points_gagnes']} points.",
            'data' => [
                'achat' => $this->present($resultat['achat']),
                'ancien_solde' => $resultat['ancien_solde'],
                'nouveau_solde' => $resultat['nouveau_solde'],
                'points_gagnes' => $resultat['points_gagnes'],
                'niveau' => $resultat['niveau'],
            ],
        ], 201);
    }

    private function present(Achat $achat): array
    {
        return [
            'id' => $achat->id,
            'carte_id' => $achat->carte_id,
            'montant' => $achat->montant,
            'points_gagnes' => $achat->points_gagnes,
            'date_achat' => $achat->date_achat?->toDateTimeString(),
            'caissier' => $achat->caissier?->nom,
            'carte' => [
                'id' => $achat->carte?->id,
                'numero' => $achat->carte?->numero,
            ],
            'client' => $achat->carte?->client?->user?->nom,
        ];
    }
}
