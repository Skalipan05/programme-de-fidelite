<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Echange extends Model
{
    protected $fillable = [
        'carte_id',
        'recompense_id',
        'points_utilises',
        'date_echange',
        'statut',
    ];

    protected function casts(): array
    {
        return [
            'points_utilises' => 'integer',
            'date_echange' => 'datetime',
        ];
    }

    public function carte()
    {
        return $this->belongsTo(Carte::class);
    }

    public function recompense()
    {
        return $this->belongsTo(Recompense::class);
    }

    public function mouvements()
    {
        return $this->hasMany(MouvementPoint::class);
    }
}
