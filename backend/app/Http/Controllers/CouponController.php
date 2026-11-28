<?php

namespace App\Http\Controllers;

use App\Models\Carte;
use App\Models\Client;
use App\Models\Coupon;
use App\Models\MouvementPoint;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CouponController extends Controller
{
    /**
     * Coupons d'un client, pour le caissier (paramètre carte_id ou client_id).
     */
    public function index(Request $request)
    {
        $query = Coupon::whereNotNull('carte_id')->with('carte.client.user');

        if ($request->filled('carte_id')) {
            $query->where('carte_id', $request->integer('carte_id'));
        } elseif ($request->filled('client_id')) {
            $query->whereHas('carte', fn ($q) => $q->where('client_id', $request->integer('client_id')));
        } elseif ($request->filled('q')) {
            $q = strtolower(trim($request->query('q')));
            $like = "%$q%";
            $query->where(function ($sub) use ($like) {
                $sub->whereRaw('LOWER(code) LIKE ?', [$like])
                    ->orWhereHas('carte.client.user', fn ($u) => $u->whereRaw('LOWER(nom) LIKE ?', [$like]));
            });
        } elseif ($request->user()->isCaissier()) {
            // Sans recherche, un caissier ne voit aucun coupon.
            $query->whereRaw('1 = 0');
        }

        $coupons = $query->orderByDesc('date_achat')->limit(50)->get();

        return response()->json([
            'data' => $coupons->map(fn (Coupon $coupon) => $this->present($coupon)),
        ]);
    }

    /** Catalogue des offres de coupons achetables avec des points. */
    public function offres(Request $request)
    {
        $query = Coupon::whereNull('carte_id')->orderBy('cout_points');

        if ($request->user()->isClient()) {
            $query->where('actif', true);
        }

        return response()->json([
            'data' => $query->get()->map(fn (Coupon $offre) => $this->present($offre)),
        ]);
    }

    /** Création d'une offre (administrateur). */
    public function storeOffre(Request $request)
    {
        $data = $request->validate([
            'code' => ['nullable', 'string', 'max:50', 'unique:coupons,code'],
            'type_remise' => ['required', Rule::in(['pourcentage', 'montant_fixe'])],
            'valeur' => ['required', 'numeric', 'min:0.01'],
            'cout_points' => ['required', 'integer', 'min:1'],
            'duree_validite_jours' => ['nullable', 'integer', 'min:1'],
        ]);

        if ($data['type_remise'] === 'pourcentage' && $data['valeur'] > 100) {
            return response()->json([
                'message' => 'Un pourcentage ne peut pas dépasser 100 %.',
                'code' => 'REMISE_INVALIDE',
            ], 422);
        }

        $offre = Coupon::create([
            'code' => $data['code'] ?? 'OFFRE-'.strtoupper(Str::random(6)),
            'type_remise' => $data['type_remise'],
            'valeur' => $data['valeur'],
            'cout_points' => $data['cout_points'],
            'actif' => true,
            'carte_id' => null,
            'duree_validite_jours' => $data['duree_validite_jours'] ?? 30,
        ]);

        return response()->json([
            'message' => 'Offre de coupon créée.',
            'data' => $this->present($offre),
        ], 201);
    }

    /**
     * Le client achète un coupon avec ses points : débit + mouvement + coupon nominatif.
     */
    public function acheter(Request $request)
    {
        $data = $request->validate([
            'offre_id' => ['required', 'integer', 'exists:coupons,id'],
        ]);

        $resultat = DB::transaction(function () use ($data, $request) {
            /** @var Coupon $offre */
            $offre = Coupon::whereNull('carte_id')->lockForUpdate()->findOrFail($data['offre_id']);
            $carte = Carte::with('niveau')->lockForUpdate()->find($request->user()->client?->carte?->id);

            if (! $carte) {
                return ['erreur' => 'Aucune carte de fidélité associée à ce compte.', 'code' => 'CARTE_INTROUVABLE', 'statut' => 404];
            }

            if (! $offre->actif || $offre->estExpire()) {
                return ['erreur' => 'Cette offre n’est plus disponible.', 'code' => 'OFFRE_INACTIVE', 'statut' => 422];
            }

            if ($carte->statut !== 'active') {
                return ['erreur' => 'Cette carte est inactive.', 'code' => 'CARTE_INACTIVE', 'statut' => 422];
            }

            if ($carte->solde_points < $offre->cout_points) {
                $manque = $offre->cout_points - $carte->solde_points;

                return [
                    'erreur' => "Solde insuffisant (il vous manque {$manque} points).",
                    'code' => 'SOLDE_INSUFFISANT',
                    'statut' => 422,
                ];
            }

            $coupon = Coupon::create([
                'code' => 'COUP-'.strtoupper(Str::random(8)),
                'type_remise' => $offre->type_remise,
                'valeur' => $offre->valeur,
                'cout_points' => $offre->cout_points,
                'date_expiration' => now()->addDays($offre->duree_validite_jours)->toDateString(),
                'actif' => true,
                'carte_id' => $carte->id,
                'date_achat' => now(),
                'duree_validite_jours' => $offre->duree_validite_jours,
            ]);

            MouvementPoint::create([
                'carte_id' => $carte->id,
                'type' => 'debit',
                'nombre_points' => $offre->cout_points,
                'date_mouvement' => now(),
            ]);

            $carte->solde_points -= $offre->cout_points;
            $niveau = Carte::niveauPour($carte->solde_points);
            if ($niveau) {
                $carte->niveau_id = $niveau->id;
            }
            $carte->save();

            if ($carte->client?->user) {
                Notification::create([
                    'user_id' => $carte->client->user_id,
                    'message' => "Coupon « {$coupon->code} » acheté avec {$offre->cout_points} points. Valable jusqu'au {$coupon->date_expiration->toDateString()}.",
                    'lu' => false,
                    'date_notification' => now(),
                ]);
            }

            return [
                'coupon' => $coupon,
                'nouveau_solde' => $carte->solde_points,
            ];
        });

        if (isset($resultat['erreur'])) {
            return response()->json([
                'message' => $resultat['erreur'],
                'code' => $resultat['code'],
            ], $resultat['statut']);
        }

        return response()->json([
            'message' => "Coupon {$resultat['coupon']->code} acheté avec succès. Présentez-le au caissier lors de votre prochain achat.",
            'data' => [
                'coupon' => $this->present($resultat['coupon']),
                'nouveau_solde' => $resultat['nouveau_solde'],
            ],
        ], 201);
    }

    /** Coupons disponibles du client connecté. */
    public function mesCoupons(Request $request)
    {
        $carte = $request->user()->client?->carte;

        if (! $carte) {
            return response()->json([
                'message' => 'Aucune carte de fidélité associée à ce compte.',
                'code' => 'CARTE_INTROUVABLE',
            ], 404);
        }

        $coupons = Coupon::where('carte_id', $carte->id)
            ->orderByDesc('date_achat')
            ->get()
            ->map(fn (Coupon $coupon) => $this->present($coupon));

        return response()->json(['data' => $coupons]);
    }

    private function present(Coupon $coupon): array
    {
        $libelle = $coupon->type_remise === 'pourcentage'
            ? '-'.$coupon->valeur.' %'
            : '-'.$coupon->valeur.' DH';

        return [
            'id' => $coupon->id,
            'code' => $coupon->code,
            'type_remise' => $coupon->type_remise,
            'valeur' => $coupon->valeur,
            'libelle' => $libelle,
            'cout_points' => $coupon->cout_points,
            'date_expiration' => $coupon->date_expiration?->toDateString(),
            'actif' => $coupon->actif,
            'est_offre' => $coupon->estOffre(),
            'carte_id' => $coupon->carte_id,
            'date_achat' => $coupon->date_achat?->toDateTimeString(),
            'duree_validite_jours' => $coupon->duree_validite_jours,
            'utilise' => $coupon->estOffre() ? false : $coupon->estUtilise(),
            'expire' => $coupon->estOffre() ? false : $coupon->estExpire(),
            'disponible' => $coupon->estDisponible(),
            'client' => $coupon->carte?->client?->user?->nom,
            'numero_carte' => $coupon->carte?->numero,
        ];
    }
}
