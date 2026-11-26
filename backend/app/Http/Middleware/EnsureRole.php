<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Contrôle d'accès par rôle : « role:admin » ou « role:caissier,admin ».
 * Répond 403 lorsque l'utilisateur connecté n'a pas le rôle requis.
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user || ! in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => "Accès refusé : rôle insuffisant pour cette opération.",
                'code' => 'ACCES_REFUSE',
            ], 403);
        }

        return $next($request);
    }
}
