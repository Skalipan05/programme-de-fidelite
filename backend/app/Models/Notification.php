<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    protected $fillable = [
        'user_id',
        'message',
        'lu',
        'date_notification',
    ];

    protected function casts(): array
    {
        return [
            'lu' => 'boolean',
            'date_notification' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
