<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Achat extends Model
{
    protected $fillable = [
        'carte_id',
        'caissier_id',
        'coupon_id',
        'montant',
        'montant_initial',
        'remise',
        'points_gagnes',
        'date_achat',
    ];

    protected function casts(): array
    {
        return [
            'montant' => 'float',
            'montant_initial' => 'float',
            'remise' => 'float',
            'points_gagnes' => 'integer',
            'date_achat' => 'datetime',
        ];
    }

    public function coupon()
    {
        return $this->belongsTo(Coupon::class);
    }

    public function carte()
    {
        return $this->belongsTo(Carte::class);
    }

    public function caissier()
    {
        return $this->belongsTo(User::class, 'caissier_id');
    }

    public function mouvements()
    {
        return $this->hasMany(MouvementPoint::class);
    }

    /**
     * Règle métier : 10 DH = 1 point de base, majoré du bonus du niveau.
     * Identique au calcul du frontend et au diagramme de séquence.
     */
    public static function calculerPoints(float $montant, float $tauxBonus): int
    {
        $base = (int) floor($montant / 10);
        if ($base <= 0) {
            return 0;
        }

        return (int) round($base * (1 + $tauxBonus / 100));
    }
}
