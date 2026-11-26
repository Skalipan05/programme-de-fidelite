<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Niveau extends Model
{
    protected $fillable = [
        'nom',
        'seuil_points',
        'taux_bonus',
    ];

    protected function casts(): array
    {
        return [
            'seuil_points' => 'integer',
            'taux_bonus' => 'float',
        ];
    }

    public function cartes()
    {
        return $this->hasMany(Carte::class);
    }
}
