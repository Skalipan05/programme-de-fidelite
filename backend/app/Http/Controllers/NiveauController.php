<?php

namespace App\Http\Controllers;

use App\Models\Niveau;
use Illuminate\Http\Request;

class NiveauController extends Controller
{
    public function index()
    {
        return response()->json([
            'data' => Niveau::orderBy('seuil_points')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:50'],
            'seuil_points' => ['required', 'integer', 'min:0'],
            'taux_bonus' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        $niveau = Niveau::create($data);

        return response()->json([
            'message' => 'Niveau créé.',
            'data' => $niveau,
        ], 201);
    }

    public function update(Request $request, Niveau $niveau)
    {
        $data = $request->validate([
            'nom' => ['sometimes', 'string', 'max:50'],
            'seuil_points' => ['sometimes', 'integer', 'min:0'],
            'taux_bonus' => ['sometimes', 'numeric', 'min:0', 'max:100'],
        ]);

        $niveau->update($data);

        return response()->json([
            'message' => 'Niveau mis à jour.',
            'data' => $niveau,
        ]);
    }

    public function destroy(Niveau $niveau)
    {
        if ($niveau->cartes()->exists()) {
            return response()->json([
                'message' => 'Impossible de supprimer un niveau utilisé par des cartes.',
                'code' => 'NIVEAU_UTILISE',
            ], 422);
        }

        $niveau->delete();

        return response()->json(['message' => 'Niveau supprimé.']);
    }
}
