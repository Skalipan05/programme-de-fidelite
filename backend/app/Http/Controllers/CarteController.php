<?php

namespace App\Http\Controllers;

use App\Models\Carte;
use App\Models\Niveau;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CarteController extends Controller
{
    public function index(Request $request)
    {
        $q = trim((string) $request->query('q', ''));

        $cartes = Carte::with(['client.user', 'niveau'])
            ->when($q !== '', function ($query) use ($q) {
                $like = '%'.strtolower($q).'%';
                $query->where(function ($sub) use ($like) {
                    $sub->whereRaw('LOWER(numero) LIKE ?', [$like])
                        ->orWhereHas('client.user', function ($u) use ($like) {
                            $u->whereRaw('LOWER(nom) LIKE ?', [$like])
                              ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
                        });
                });
            })
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $cartes->map(fn (Carte $carte) => $this->present($carte)),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'client_id' => ['required', 'exists:clients,id'],
            'solde_points' => ['nullable', 'integer', 'min:0'],
            'statut' => ['nullable', Rule::in(['active', 'inactive'])],
        ]);

        $solde = (int) ($data['solde_points'] ?? 0);
        $niveau = Carte::niveauPour($solde) ?? Niveau::orderBy('seuil_points')->firstOrFail();

        $carte = Carte::create([
            'client_id' => $data['client_id'],
            'niveau_id' => $niveau->id,
            'numero' => $this->prochainNumero(),
            'solde_points' => $solde,
            'statut' => $data['statut'] ?? 'active',
            'date_creation' => now()->toDateString(),
        ]);

        $carte->load(['client.user', 'niveau']);

        return response()->json([
            'message' => 'Carte créée.',
            'data' => $this->present($carte),
        ], 201);
    }

    public function update(Request $request, Carte $carte)
    {
        $data = $request->validate([
            'solde_points' => ['sometimes', 'integer', 'min:0'],
            'statut' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        if (array_key_exists('solde_points', $data)) {
            $carte->solde_points = $data['solde_points'];
            $niveau = Carte::niveauPour($carte->solde_points);
            if ($niveau) {
                $carte->niveau_id = $niveau->id;
            }
        }

        if (array_key_exists('statut', $data)) {
            $carte->statut = $data['statut'];
        }

        $carte->save();
        $carte->load(['client.user', 'niveau']);

        return response()->json([
            'message' => 'Carte mise à jour.',
            'data' => $this->present($carte),
        ]);
    }

    public function destroy(Carte $carte)
    {
        $carte->delete();

        return response()->json(['message' => 'Carte supprimée.']);
    }

    private function present(Carte $carte): array
    {
        return [
            'id' => $carte->id,
            'numero' => $carte->numero,
            'solde_points' => $carte->solde_points,
            'statut' => $carte->statut,
            'date_creation' => $carte->date_creation?->toDateString(),
            'client_id' => $carte->client_id,
            'client' => [
                'id' => $carte->client?->id,
                'nom' => $carte->client?->user?->nom,
                'email' => $carte->client?->user?->email,
                'telephone' => $carte->client?->telephone,
            ],
            'niveau' => [
                'id' => $carte->niveau?->id,
                'nom' => $carte->niveau?->nom,
                'seuil_points' => $carte->niveau?->seuil_points,
                'taux_bonus' => $carte->niveau?->taux_bonus,
            ],
        ];
    }

    private function prochainNumero(): string
    {
        $dernier = Carte::orderByDesc('id')->value('id') ?? 0;

        return 'FID-'.str_pad((string) ($dernier + 1), 6, '0', STR_PAD_LEFT);
    }
}
