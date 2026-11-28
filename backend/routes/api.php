<?php

use App\Http\Controllers\AchatController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CarteController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\CouponController;
use App\Http\Controllers\EchangeController;
use App\Http\Controllers\NiveauController;
use App\Http\Controllers\RecompenseController;
use App\Http\Controllers\StatsController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API du programme de fidélité
|--------------------------------------------------------------------------
| Authentification par jeton (Laravel Sanctum). Les routes sont protégées
| par le middleware « auth:sanctum » puis filtrées par rôle avec « role:… ».
*/

// ------------------------- Public -------------------------
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// ------------------------- Authentifié -------------------------
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Données de référence consultables par tous les rôles connectés
    Route::get('/niveaux', [NiveauController::class, 'index']);
    Route::get('/recompenses', [RecompenseController::class, 'index']);
    Route::get('/coupons/offres', [CouponController::class, 'offres']);
    Route::get('/achats', [AchatController::class, 'index']);
    Route::get('/echanges', [EchangeController::class, 'index']);

    // ------------------------- Espace client -------------------------
    Route::middleware('role:client')->group(function () {
        Route::get('/moi/donnees', [StatsController::class, 'mesDonnees']);
        Route::get('/coupons/mes-coupons', [CouponController::class, 'mesCoupons']);
        Route::post('/coupons/acheter', [CouponController::class, 'acheter']);
        Route::post('/echanges', [EchangeController::class, 'store']);
    });

    // ------------------------- Espace caissier -------------------------
    Route::middleware('role:caissier,admin')->group(function () {
        Route::get('/clients', [ClientController::class, 'index']);
        Route::get('/clients/{client}', [ClientController::class, 'show']);
        Route::get('/cartes', [CarteController::class, 'index']);
        Route::get('/coupons', [CouponController::class, 'index']);
        Route::post('/achats', [AchatController::class, 'store']);
    });

    // ------------------------- Espace administrateur -------------------------
    Route::middleware('role:admin')->group(function () {
        Route::post('/clients', [ClientController::class, 'store']);
        Route::put('/clients/{client}', [ClientController::class, 'update']);
        Route::delete('/clients/{client}', [ClientController::class, 'destroy']);

        Route::post('/cartes', [CarteController::class, 'store']);
        Route::put('/cartes/{carte}', [CarteController::class, 'update']);
        Route::delete('/cartes/{carte}', [CarteController::class, 'destroy']);

        Route::post('/niveaux', [NiveauController::class, 'store']);
        Route::put('/niveaux/{niveau}', [NiveauController::class, 'update']);
        Route::delete('/niveaux/{niveau}', [NiveauController::class, 'destroy']);

        Route::post('/recompenses', [RecompenseController::class, 'store']);
        Route::put('/recompenses/{recompense}', [RecompenseController::class, 'update']);
        Route::delete('/recompenses/{recompense}', [RecompenseController::class, 'destroy']);

        Route::get('/stats', [StatsController::class, 'index']);

        Route::post('/coupons/offres', [CouponController::class, 'storeOffre']);
    });
});
