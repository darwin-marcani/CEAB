<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalidaProducto extends Model
{
    protected $table = 'salidas_producto';

    protected $fillable = [
        'producto_id',
        'cantidad',
        'motivo',
        'fecha_salida',
        'observaciones',
    ];

    protected $casts = [
        'cantidad'    => 'decimal:2',
        'fecha_salida' => 'date',
    ];

    /** Producto al que pertenece esta salida */
    public function producto()
    {
        return $this->belongsTo(Producto::class);
    }
}
