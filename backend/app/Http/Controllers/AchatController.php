<?php

namespace App\Http\Controllers;

use App\Models\Achat;
use App\Models\Carte;
use App\Models\Coupon;
use App\Models\CouponUtilisation;
use App\Models\MouvementPoint;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AchatController extends Controller
{
    /** Historique des achats (filtrable par carte ou par caissier). */
    public function index(Request $request)
    {
        $query = Achat::with(['carte.client.user', 'caissier', 'coupon'])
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
     * Un coupon acheté avec des points peut être appliqué : remise immédiate,
     * utilisation unique, points calculés sur le montant après remise.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'carte_id' => ['required', 'integer', 'exists:cartes,id'],
            'montant' => ['required', 'numeric', 'min:0.01'],
            'coupon_id' => ['nullable', 'integer', 'exists:coupons,id'],
        ]);

        $resultat = DB::transaction(function () use ($data, $request) {
            /** @var Carte $carte */
            $carte = Carte::with('niveau')->lockForUpdate()->findOrFail($data['carte_id']);

            if ($carte->statut !== 'active') {
                return ['erreur' => 'Cette carte est inactive.', 'code' => 'CARTE_INACTIVE', 'statut' => 422];
            }

            $montantInitial = round((float) $data['montant'], 2);
            $remise = 0;
            $coupon = null;

            if (! empty($data['coupon_id'])) {
                /** @var Coupon $coupon */
                $coupon = Coupon::lockForUpdate()->findOrFail($data['coupon_id']);

                if ($coupon->estOffre()) {
                    return ['erreur' => 'Coupon invalide.', 'code' => 'COUPON_INVALIDE', 'statut' => 422];
                }

                if ($coupon->carte_id !== $carte->id) {
                    return [
                        'erreur' => 'Ce coupon n’appartient pas à ce client.',
                        'code' => 'COUPON_ETRANGER',
                        'statut' => 422,
                    ];
                }

                if (! $coupon->actif || $coupon->estExpire()) {
                    return [
                        'erreur' => 'Ce coupon est expiré ou désactivé.',
                        'code' => 'COUPON_EXPIRE',
                        'statut' => 422,
                    ];
                }

                if ($coupon->estUtilise()) {
                    return [
                        'erreur' => 'Ce coupon a déjà été utilisé.',
                        'code' => 'COUPON_DEJA_UTILISE',
                        'statut' => 422,
                    ];
                }

                $remise = $coupon->calculerRemise($montantInitial);
            }

            $montantFinal = round($montantInitial - $remise, 2);

            $ancienSolde = $carte->solde_points;
            $tauxBonus = (float) ($carte->niveau?->taux_bonus ?? 0);
            $points = Achat::calculerPoints($montantFinal, $tauxBonus);

            if ($points <= 0) {
                return [
                    'erreur' => 'Le montant après remise est trop faible pour générer des points (minimum 10 DH).',
                    'code' => 'MONTANT_INSUFFISANT',
                    'statut' => 422,
                ];
            }

            $achat = Achat::create([
                'carte_id' => $carte->id,
                'caissier_id' => $request->user()->id,
                'coupon_id' => $coupon?->id,
                'montant' => $montantFinal,
                'montant_initial' => $montantInitial,
                'remise' => $remise,
                'points_gagnes' => $points,
                'date_achat' => now(),
            ]);

            if ($coupon) {
                CouponUtilisation::create([
                    'coupon_id' => $coupon->id,
                    'carte_id' => $carte->id,
                    'date_utilisation' => now(),
                ]);
            }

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
                $details = $coupon
                    ? " (coupon {$coupon->code} : -{$remise} DH)"
                    : '';
                Notification::create([
                    'user_id' => $carte->client->user_id,
                    'message' => "Achat de {$montantFinal} DH{$details} : +{$points} points. Nouveau solde : {$nouveauSolde} points.",
                    'lu' => false,
                    'date_notification' => now(),
                ]);
            }

            return [
                'achat' => $achat->load(['caissier', 'coupon']),
                'ancien_solde' => $ancienSolde,
                'nouveau_solde' => $nouveauSolde,
                'points_gagnes' => $points,
                'niveau' => $carte->niveau,
                'montant_initial' => $montantInitial,
                'remise' => $remise,
                'montant_final' => $montantFinal,
                'coupon' => $coupon,
            ];
        });

        if (isset($resultat['erreur'])) {
            return response()->json([
                'message' => $resultat['erreur'],
                'code' => $resultat['code'],
            ], $resultat['statut']);
        }

        $remise = $resultat['remise'];
        $message = $remise > 0
            ? "Achat enregistré : remise de {$remise} DH appliquée, +{$resultat['points_gagnes']} points."
            : "Achat enregistré : +{$resultat['points_gagnes']} points.";

        return response()->json([
            'message' => $message,
            'data' => [
                'achat' => $this->present($resultat['achat']),
                'ancien_solde' => $resultat['ancien_solde'],
                'nouveau_solde' => $resultat['nouveau_solde'],
                'points_gagnes' => $resultat['points_gagnes'],
                'niveau' => $resultat['niveau'],
                'montant_initial' => $resultat['montant_initial'],
                'remise' => $resultat['remise'],
                'montant_final' => $resultat['montant_final'],
                'coupon' => $resultat['coupon'] ? [
                    'id' => $resultat['coupon']->id,
                    'code' => $resultat['coupon']->code,
                    'libelle' => $resultat['coupon']->type_remise === 'pourcentage'
                        ? '-'.$resultat['coupon']->valeur.' %'
                        : '-'.$resultat['coupon']->valeur.' DH',
                ] : null,
            ],
        ], 201);
    }

    private function present(Achat $achat): array
    {
        return [
            'id' => $achat->id,
            'carte_id' => $achat->carte_id,
            'montant' => $achat->montant,
            'montant_initial' => $achat->montant_initial,
            'remise' => $achat->remise,
            'coupon' => $achat->coupon ? [
                'id' => $achat->coupon->id,
                'code' => $achat->coupon->code,
            ] : null,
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
