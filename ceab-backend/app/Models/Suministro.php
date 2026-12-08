<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Suministro extends Model
{
    protected $table = 'suministros';

    protected $fillable = [
        'nombre',
        'descripcion',
        'proveedor_id',
        'empaque_id',
        'unidad_medida_id',
        'stock_actual',
        'stock_minimo',
        'precio_unitario',
        'imagen_url',
        'estado',
    ];

    protected $casts = [
        'estado'          => 'boolean',
        'stock_actual'    => 'float',
        'stock_minimo'    => 'float',
        'precio_unitario' => 'float',
    ];

    /** Proveedor principal del suministro */
    public function proveedor()
    {
        return $this->belongsTo(Proveedor::class);
    }

    /** Tipo de empaque del suministro */
    public function empaque()
    {
        return $this->belongsTo(Empaque::class);
    }

    /** Unidad de medida del suministro */
    public function unidadMedida()
    {
        return $this->belongsTo(UnidadMedida::class);
    }

    /** Entradas de stock de este suministro */
    public function entradas()
    {
        return $this->hasMany(EntradaSuministro::class);
    }

    /** Salidas de stock de este suministro */
    public function salidas()
    {
        return $this->hasMany(SalidaSuministro::class);
    }
}