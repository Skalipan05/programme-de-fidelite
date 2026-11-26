<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Client extends Model
{
    protected $fillable = [
        'user_id',
        'telephone',
        'date_inscription',
    ];

    protected function casts(): array
    {
        return [
            'date_inscription' => 'date',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function carte()
    {
        return $this->hasOne(Carte::class);
    }

    public function nom(): ?string
    {
        return $this->user?->nom;
    }

    public function email(): ?string
    {
        return $this->user?->email;
    }
}
