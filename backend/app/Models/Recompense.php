<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Recompense extends Model
{
    protected $fillable = [
        'nom',
        'description',
        'cout_points',
        'stock',
        'actif',
    ];

    protected function casts(): array
    {
        return [
            'cout_points' => 'integer',
            'stock' => 'integer',
            'actif' => 'boolean',
        ];
    }

    public function echanges()
    {
        return $this->hasMany(Echange::class);
    }
}
