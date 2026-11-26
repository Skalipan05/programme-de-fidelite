<?php

namespace App\Http\Controllers;

use App\Models\Recompense;
use Illuminate\Http\Request;

class RecompenseController extends Controller
{
    public function index(Request $request)
    {
        $query = Recompense::orderBy('cout_points');

        // Un client ne voit que les récompenses actives.
        if ($request->user()?->isClient() || $request->boolean('actives')) {
            $query->where('actif', true);
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'cout_points' => ['required', 'integer', 'min:1'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'actif' => ['nullable', 'boolean'],
        ]);

        $recompense = Recompense::create([
            'nom' => $data['nom'],
            'description' => $data['description'] ?? null,
            'cout_points' => $data['cout_points'],
            'stock' => $data['stock'] ?? 0,
            'actif' => $data['actif'] ?? true,
        ]);

        return response()->json([
            'message' => 'Récompense créée.',
            'data' => $recompense,
        ], 201);
    }

    public function update(Request $request, Recompense $recompense)
    {
        $data = $request->validate([
            'nom' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'cout_points' => ['sometimes', 'integer', 'min:1'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'actif' => ['sometimes', 'boolean'],
        ]);

        $recompense->update($data);

        return response()->json([
            'message' => 'Récompense mise à jour.',
            'data' => $recompense,
        ]);
    }

    public function destroy(Recompense $recompense)
    {
        if ($recompense->echanges()->exists()) {
            return response()->json([
                'message' => 'Impossible de supprimer une récompense déjà échangée.',
                'code' => 'RECOMPENSE_UTILISEE',
            ], 422);
        }

        $recompense->delete();

        return response()->json(['message' => 'Récompense supprimée.']);
    }
}
