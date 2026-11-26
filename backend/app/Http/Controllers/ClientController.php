<?php

namespace App\Http\Controllers;

use App\Models\Carte;
use App\Models\Client;
use App\Models\Niveau;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{
    /** Liste des clients, avec recherche par nom, email, téléphone ou numéro de carte. */
    public function index(Request $request)
    {
        $q = trim((string) $request->query('q', ''));

        $clients = Client::with(['user', 'carte.niveau'])
            ->when($q !== '', function ($query) use ($q) {
                $like = '%'.strtolower($q).'%';
                $query->where(function ($sub) use ($like) {
                    $sub->whereHas('user', function ($u) use ($like) {
                        $u->whereRaw('LOWER(nom) LIKE ?', [$like])
                          ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
                    })
                    ->orWhereRaw('LOWER(telephone) LIKE ?', [$like])
                    ->orWhereHas('carte', function ($c) use ($like) {
                        $c->whereRaw('LOWER(numero) LIKE ?', [$like]);
                    });
                });
            })
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $clients->map(fn (Client $client) => $this->present($client)),
        ]);
    }

    public function show(Client $client)
    {
        $client->load(['user', 'carte.niveau']);

        return response()->json(['data' => $this->present($client)]);
    }

    /** Création d'un client : compte + profil + carte (numéro automatique). */
    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'telephone' => ['nullable', 'string', 'max:20'],
            'password' => ['nullable', 'string', 'min:6'],
        ]);

        $client = DB::transaction(function () use ($data) {
            $user = User::create([
                'nom' => trim($data['nom']),
                'email' => strtolower(trim($data['email'])),
                'password' => $data['password'] ?? 'client123',
                'role' => 'client',
            ]);

            $client = Client::create([
                'user_id' => $user->id,
                'telephone' => $data['telephone'] ?? null,
                'date_inscription' => now()->toDateString(),
            ]);

            $niveau = Niveau::orderBy('seuil_points')->firstOrFail();

            Carte::create([
                'client_id' => $client->id,
                'niveau_id' => $niveau->id,
                'numero' => $this->prochainNumero(),
                'solde_points' => 0,
                'statut' => 'active',
                'date_creation' => now()->toDateString(),
            ]);

            return $client;
        });

        $client->load(['user', 'carte.niveau']);

        return response()->json([
            'message' => 'Client créé avec sa carte de fidélité.',
            'data' => $this->present($client),
        ], 201);
    }

    public function update(Request $request, Client $client)
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($client->user_id),
            ],
            'telephone' => ['nullable', 'string', 'max:20'],
        ]);

        DB::transaction(function () use ($client, $data) {
            $client->user->update([
                'nom' => trim($data['nom']),
                'email' => strtolower(trim($data['email'])),
            ]);

            $client->update(['telephone' => $data['telephone'] ?? null]);
        });

        $client->load(['user', 'carte.niveau']);

        return response()->json([
            'message' => 'Client mis à jour.',
            'data' => $this->present($client),
        ]);
    }

    public function destroy(Client $client)
    {
        // La suppression du compte utilisateur supprime en cascade le profil et la carte.
        $client->user->delete();

        return response()->json(['message' => 'Client supprimé.']);
    }

    private function present(Client $client): array
    {
        $carte = $client->carte;

        return [
            'id' => $client->id,
            'nom' => $client->user?->nom,
            'email' => $client->user?->email,
            'telephone' => $client->telephone,
            'date_inscription' => $client->date_inscription?->toDateString(),
            'carte' => $carte ? [
                'id' => $carte->id,
                'numero' => $carte->numero,
                'solde_points' => $carte->solde_points,
                'statut' => $carte->statut,
                'date_creation' => $carte->date_creation?->toDateString(),
                'niveau' => [
                    'id' => $carte->niveau?->id,
                    'nom' => $carte->niveau?->nom,
                    'seuil_points' => $carte->niveau?->seuil_points,
                    'taux_bonus' => $carte->niveau?->taux_bonus,
                ],
            ] : null,
        ];
    }

    private function prochainNumero(): string
    {
        $dernier = Carte::orderByDesc('id')->value('id') ?? 0;

        return 'FID-'.str_pad((string) ($dernier + 1), 6, '0', STR_PAD_LEFT);
    }
}
