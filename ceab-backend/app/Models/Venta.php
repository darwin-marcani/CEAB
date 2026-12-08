<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Venta extends Model
{
    protected $table = 'ventas';

    protected $fillable = [
        'cliente_id',
        'cliente_nombre',
        'cliente_tipo_cliente',
        'cliente_nombre_negocio',
        'tipo',
        'fecha_venta',
        'monto_total',
        'observaciones',
        'confirmada',
    ];

    protected $casts = [
        'fecha_venta'  => 'date:Y-m-d',
        'monto_total'  => 'decimal:2',
        'confirmada'   => 'boolean',
    ];

    /** Cliente asociado a esta venta */
    public function cliente()
    {
        return $this->belongsTo(Cliente::class);
    }

    /** Items que componen esta venta */
    public function items()
    {
        return $this->hasMany(VentaItem::class);
    }
}
