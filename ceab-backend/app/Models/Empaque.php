<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Empaque extends Model
{
    protected $table = 'empaques';

    protected $fillable = [
        'nombre',
        'descripcion',
        'estado',
    ];

    protected $casts = [
        'estado' => 'boolean',
    ];

    /** Un empaque puede estar asignado a muchos suministros */
    public function suministros()
    {
        return $this->hasMany(Suministro::class);
    }
}