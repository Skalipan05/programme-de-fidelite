<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CouponUtilisation extends Model
{
    protected $fillable = [
        'coupon_id',
        'carte_id',
        'date_utilisation',
    ];

    protected function casts(): array
    {
        return [
            'date_utilisation' => 'datetime',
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
}
