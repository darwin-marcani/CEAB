<?php

namespace App\Models;

use App\Models\Venta;
use Illuminate\Database\Eloquent\Model;

class Cliente extends Model
{
    protected $table = 'clientes';

    protected $fillable = [
        'nombre',
        'tipo_cliente',
        'nombre_negocio',
        'telefono',
        'email',
        'direccion',
        'nit_ci',
        'estado',
    ];

    protected $casts = [
        'estado' => 'boolean',
    ];

    /** Ventas asociadas a este cliente */
    public function ventas()
    {
        return $this->hasMany(Venta::class);
    }
}
