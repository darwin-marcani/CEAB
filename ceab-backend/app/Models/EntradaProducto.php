<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EntradaProducto extends Model
{
    protected $table = 'entradas_producto';

    protected $fillable = [
        'producto_id',
        'cantidad',
        'costo_produccion',
        'fecha_produccion',
        'fecha_vencimiento',
        'observaciones',
    ];

    protected $casts = [
        'cantidad'          => 'decimal:2',
        'costo_produccion'  => 'decimal:2',
        'fecha_produccion'  => 'date',
        'fecha_vencimiento' => 'date',
    ];

    /** Producto al que pertenece esta entrada */
    public function producto()
    {
        return $this->belongsTo(Producto::class);
    }
}
