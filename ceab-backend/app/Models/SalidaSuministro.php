<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalidaSuministro extends Model
{
    protected $table = 'salidas_suministro';

    protected $fillable = [
        'suministro_id',
        'cantidad',
        'motivo',
        'monto_devuelto',
        'fecha_salida',
        'observaciones',
    ];

    protected $casts = [
        'cantidad'       => 'decimal:2',
        'monto_devuelto' => 'decimal:2',
        'fecha_salida'   => 'date',
    ];

    /** Suministro al que pertenece esta salida */
    public function suministro()
    {
        return $this->belongsTo(Suministro::class);
    }
}