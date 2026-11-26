<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Carte extends Model
{
    protected $fillable = [
        'client_id',
        'niveau_id',
        'numero',
        'solde_points',
        'statut',
        'date_creation',
    ];

    protected function casts(): array
    {
        return [
            'solde_points' => 'integer',
            'date_creation' => 'date',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function niveau()
    {
        return $this->belongsTo(Niveau::class);
    }

    public function achats()
    {
        return $this->hasMany(Achat::class);
    }

    public function echanges()
    {
        return $this->hasMany(Echange::class);
    }

    public function mouvements()
    {
        return $this->hasMany(MouvementPoint::class);
    }

    /** Niveau correspondant à un solde de points donné. */
    public static function niveauPour(int $solde): ?Niveau
    {
        return Niveau::where('seuil_points', '<=', $solde)
            ->orderByDesc('seuil_points')
            ->first();
    }
}
