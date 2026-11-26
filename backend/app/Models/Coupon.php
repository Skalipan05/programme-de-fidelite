<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $fillable = [
        'code',
        'type_remise',
        'valeur',
        'cout_points',
        'date_expiration',
        'actif',
    ];

    protected function casts(): array
    {
        return [
            'valeur' => 'float',
            'cout_points' => 'integer',
            'date_expiration' => 'date',
            'actif' => 'boolean',
        ];
    }

    public function utilisations()
    {
        return $this->hasMany(CouponUtilisation::class);
    }

    public function estUtilise(): bool
    {
        return $this->utilisations()->exists();
    }
}
