<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EntradaSuministro extends Model
{
    protected $table = 'entradas_suministro';

    protected $fillable = [
        'suministro_id',
        'proveedor_id',
        'cantidad',
        'precio_unitario',
        'costo_total',
        'fecha_compra',
        'fecha_vencimiento',
        'observaciones',
    ];

    protected $casts = [
        'cantidad'          => 'decimal:2',
        'precio_unitario'   => 'decimal:2',
        'costo_total'       => 'decimal:2',
        'fecha_compra'      => 'date',
        'fecha_vencimiento' => 'date',
    ];

    /** Suministro al que pertenece esta entrada */
    public function suministro()
    {
        return $this->belongsTo(Suministro::class);
    }

    /** Proveedor del que se compró en esta entrada */
    public function proveedor()
    {
        return $this->belongsTo(Proveedor::class);
    }
}