<?php

namespace App\Models;

use App\Models\VentaItem;
use Illuminate\Database\Eloquent\Model;

class Producto extends Model
{
    protected $table = 'productos';

    protected $fillable = [
        'nombre',
        'descripcion',
        'categoria_id',
        'unidad_medida_id',
        'precio_unitario',
        'stock_actual',
        'stock_minimo',
        'imagen_url',
        'estado',
    ];

    protected $casts = [
        'estado'          => 'boolean',
        'stock_actual'    => 'float',
        'stock_minimo'    => 'float',
        'precio_unitario' => 'float',
    ];

    /** Categoría del producto */
    public function categoria()
    {
        return $this->belongsTo(Categoria::class);
    }

    /** Unidad de medida del producto */
    public function unidadMedida()
    {
        return $this->belongsTo(UnidadMedida::class);
    }

    /** Entradas de stock de este producto */
    public function entradas()
    {
        return $this->hasMany(EntradaProducto::class);
    }

    /** Salidas de stock de este producto */
    public function salidas()
    {
        return $this->hasMany(SalidaProducto::class);
    }

    /** Detalles de ventas que involucran este producto */
    public function ventaItems()
    {
        return $this->hasMany(VentaItem::class);
    }
}
