<?php

namespace App\Http\Controllers;

use App\Models\Carte;
use App\Models\Client;
use App\Models\Niveau;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /** Inscription d'un client : compte + profil + carte de fidélité. */
    public function register(Request $request)
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'telephone' => ['nullable', 'string', 'max:20'],
        ]);

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'nom' => trim($data['nom']),
                'email' => strtolower(trim($data['email'])),
                'password' => $data['password'],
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

            return $user;
        });

        return response()->json([
            'user' => $this->profil($user),
            'token' => $user->createToken('spa')->plainTextToken,
        ], 201);
    }

    /** Connexion : distingue « email inconnu » (404) et « mot de passe incorrect » (401). */
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', strtolower(trim($data['email'])))->first();

        if (! $user) {
            return response()->json([
                'message' => "Aucun compte n'existe avec cet email. Veuillez d'abord créer un compte.",
                'code' => 'EMAIL_INCONNU',
            ], 404);
        }

        if (! Hash::check($data['password'], $user->password)) {
            return response()->json([
                'message' => 'Mot de passe incorrect.',
                'code' => 'MOT_DE_PASSE_INCORRECT',
            ], 401);
        }

        $user->tokens()->delete();

        return response()->json([
            'user' => $this->profil($user),
            'token' => $user->createToken('spa')->plainTextToken,
        ]);
    }

    /** Profil complet de l'utilisateur connecté. */
    public function me(Request $request)
    {
        return response()->json(['user' => $this->profil($request->user())]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Déconnexion réussie.']);
    }

    /** Profil renvoyé au frontend (sans le mot de passe). */
    private function profil(User $user): array
    {
        $user->load('client.carte.niveau');

        return [
            'id' => $user->id,
            'nom' => $user->nom,
            'email' => $user->email,
            'role' => $user->role,
            'telephone' => $user->client?->telephone,
            'client_id' => $user->client?->id,
            'carte' => $user->client?->carte ? [
                'id' => $user->client->carte->id,
                'numero' => $user->client->carte->numero,
                'solde_points' => $user->client->carte->solde_points,
                'statut' => $user->client->carte->statut,
                'date_creation' => $user->client->carte->date_creation?->toDateString(),
                'niveau' => [
                    'id' => $user->client->carte->niveau?->id,
                    'nom' => $user->client->carte->niveau?->nom,
                    'seuil_points' => $user->client->carte->niveau?->seuil_points,
                    'taux_bonus' => $user->client->carte->niveau?->taux_bonus,
                ],
            ] : null,
        ];
    }

    /** Numéro de carte suivant : FID-000001, FID-000002, ... */
    private function prochainNumero(): string
    {
        $dernier = Carte::orderByDesc('id')->value('id') ?? 0;

        return 'FID-'.str_pad((string) ($dernier + 1), 6, '0', STR_PAD_LEFT);
    }
}
