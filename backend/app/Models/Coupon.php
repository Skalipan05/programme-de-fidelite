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
        'carte_id',
        'date_achat',
        'duree_validite_jours',
    ];

    protected function casts(): array
    {
        return [
            'valeur' => 'float',
            'cout_points' => 'integer',
            'date_expiration' => 'date',
            'actif' => 'boolean',
            'date_achat' => 'datetime',
            'duree_validite_jours' => 'integer',
        ];
    }

    public function carte()
    {
        return $this->belongsTo(Carte::class);
    }

    public function utilisations()
    {
        return $this->hasMany(CouponUtilisation::class);
    }

    public function achats()
    {
        return $this->hasMany(Achat::class);
    }

    /** Une offre du catalogue n'a pas de carte (carte_id = NULL). */
    public function estOffre(): bool
    {
        return $this->carte_id === null;
    }

    public function estUtilise(): bool
    {
        return $this->utilisations()->exists();
    }

    public function estExpire(): bool
    {
        return $this->date_expiration !== null && $this->date_expiration->isBefore(now()->startOfDay());
    }

    /** Un coupon acheté est utilisable s'il est actif, non utilisé et non expiré. */
    public function estDisponible(): bool
    {
        return ! $this->estOffre()
            && $this->actif
            && ! $this->estUtilise()
            && ! $this->estExpire();
    }

    /** Montant de la remise applicable à un achat. */
    public function calculerRemise(float $montant): float
    {
        if ($this->type_remise === 'pourcentage') {
            return round($montant * $this->valeur / 100, 2);
        }

        // Remise en dirhams : jamais supérieure au montant de l'achat.
        return round(min($this->valeur, $montant), 2);
    }
}
