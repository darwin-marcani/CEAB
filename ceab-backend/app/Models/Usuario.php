<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class Usuario extends Authenticatable
{
    use HasApiTokens;

    protected $table = 'usuarios';

    protected $fillable = [
        'usuario',
        'password',
        'rol',
        'nombre_completo',
        'dni',
        'direccion',
        'telefono',
        'correo',
        'edad',
        'intentos_fallidos',
        'estado',
        'ultimo_login',
        'modulos',
    ];
    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'estado'       => 'boolean',
        'ultimo_login' => 'datetime',
        'modulos'      => 'array',
    ];
}
