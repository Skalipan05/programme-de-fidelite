<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MouvementPoint extends Model
{
    protected $table = 'mouvements_points';

    protected $fillable = [
        'carte_id',
        'achat_id',
        'echange_id',
        'type',
        'nombre_points',
        'date_mouvement',
    ];

    protected function casts(): array
    {
        return [
            'nombre_points' => 'integer',
            'date_mouvement' => 'datetime',
        ];
    }

    public function carte()
    {
        return $this->belongsTo(Carte::class);
    }

    public function achat()
    {
        return $this->belongsTo(Achat::class);
    }

    public function echange()
    {
        return $this->belongsTo(Echange::class);
    }
}
