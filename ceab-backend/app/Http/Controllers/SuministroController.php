<?php

namespace App\Http\Controllers;

use App\Models\Suministro;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;

class SuministroController extends Controller
{
    /**
     * Lista todos los suministros con sus relaciones.
     * GET /api/suministros
     */
    public function index()
    {
        $suministros = Suministro::with([
            'proveedor:id,nombre',      // Solo trae id y nombre del proveedor
            'empaque:id,nombre',         // Solo trae id y nombre del empaque
            'unidadMedida:id,nombre,abreviatura', // Id, nombre y abreviatura
        ])->orderBy('nombre')->get();

        return response()->json($suministros);
    }

    /**
     * Muestra un suministro con sus relaciones.
     * GET /api/suministros/{id}
     */
    public function show($id)
    {
        $suministro = Suministro::with([
            'proveedor:id,nombre',
            'empaque:id,nombre',
            'unidadMedida:id,nombre,abreviatura',
        ])->findOrFail($id);

        return response()->json($suministro);
    }

    /**
     * Crea un nuevo suministro.
     * POST /api/suministros
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre'           => 'required|string|max:100',
            'descripcion'      => 'nullable|string',
            'proveedor_id'     => 'nullable|exists:proveedores,id',
            'empaque_id'       => 'nullable|exists:empaques,id',
            'unidad_medida_id' => 'nullable|exists:unidades_medida,id',
            'stock_actual'     => 'nullable|numeric|min:0',
            'stock_minimo'     => 'nullable|numeric|min:0',
            'precio_unitario'  => 'nullable|numeric|min:0',
            'imagen_url'       => 'nullable|url|max:500',
            'estado'           => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $suministro = Suministro::create($datos);

        // Recargamos con relaciones para devolver objeto completo
        $suministro->load([
            'proveedor:id,nombre',
            'empaque:id,nombre',
            'unidadMedida:id,nombre,abreviatura',
        ]);

        return response()->json([
            'mensaje'     => 'Suministro creado correctamente.',
            'suministro'  => $suministro,
        ], 201);
    }

    /**
     * Actualiza un suministro existente.
     * PUT /api/suministros/{id}
     */
    public function update(Request $request, $id)
    {
        $suministro = Suministro::findOrFail($id);

        $datos = $request->validate([
            'nombre'           => 'required|string|max:100',
            'descripcion'      => 'nullable|string',
            'proveedor_id'     => 'nullable|exists:proveedores,id',
            'empaque_id'       => 'nullable|exists:empaques,id',
            'unidad_medida_id' => 'nullable|exists:unidades_medida,id',
            'stock_minimo'     => 'nullable|numeric|min:0',
            'precio_unitario'  => 'nullable|numeric|min:0',
            'imagen_url'       => 'nullable|url|max:500',
            'estado'           => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $suministro->update($datos);

        // Recargamos con relaciones para devolver objeto completo
        $suministro->load([
            'proveedor:id,nombre',
            'empaque:id,nombre',
            'unidadMedida:id,nombre,abreviatura',
        ]);

        return response()->json([
            'mensaje'    => 'Suministro actualizado correctamente.',
            'suministro' => $suministro,
        ]);
    }

    /**
     * Elimina un suministro.
     * DELETE /api/suministros/{id}
     */
    public function destroy($id)
    {
        $suministro = Suministro::findOrFail($id);

        try {
            $suministro->delete();
        } catch (QueryException $e) {
            return response()->json([
                'mensaje' => 'No se puede eliminar un suministro con entradas o salidas registradas. Puede inactivarlo desde edicion.',
            ], 409);
        }

        return response()->json([
            'mensaje' => 'Suministro eliminado correctamente.',
        ]);
    }

    // ─── MÉTODOS TRANSACCIONALES DE MOVIMIENTOS DE STOCK ────────────────────────

    /**
     * Registrar una entrada de stock y sumar al inventario.
     * POST /api/suministros/{id}/entrada
     */
    public function registrarEntrada(Request $request, $id)
    {
        $request->validate([
            'proveedor_id'      => 'nullable|exists:proveedores,id',
            'cantidad'          => 'required|numeric|min:0.01',
            'precio_unitario'   => 'required|numeric|min:0',
            'costo_total'       => 'required|numeric|min:0',
            'fecha_compra'      => 'required|date',
            'fecha_vencimiento' => 'nullable|date|after_or_equal:fecha_compra',
            'observaciones'     => 'nullable|string',
        ]);

        try {
            $resultado = DB::transaction(function () use ($request, $id) {
                $suministro = Suministro::findOrFail($id);

                // 1. Crear el registro histórico de la entrada usando la relación de Eloquent
                $entrada = $suministro->entradas()->create([
                    'proveedor_id'      => $request->proveedor_id,
                    'cantidad'          => $request->cantidad,
                    'precio_unitario'   => $request->precio_unitario,
                    'costo_total'       => $request->costo_total,
                    'fecha_compra'      => $request->fecha_compra,
                    'fecha_vencimiento' => $request->fecha_vencimiento,
                    'observaciones'     => $request->observaciones,
                ]);

                // 2. Incrementar el stock actual de forma atómica
                $suministro->increment('stock_actual', $request->cantidad);

                return $entrada;
            });

            return response()->json([
                'mensaje' => 'Entrada de suministro registrada correctamente.',
                'entrada' => $resultado
            ], 201);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo registrar la entrada', 'detalles' => $e->getMessage()], 500);
        }
    }

    /**
     * Registrar una salida de stock (merma, producción, etc.) y restar del inventario.
     * POST /api/suministros/{id}/salida
     */
    public function registrarSalida(Request $request, $id)
    {
        $request->validate([
            'cantidad'       => 'required|numeric|min:0.01',
            'motivo'         => 'required|string|in:produccion,merma,devolucion',
            'monto_devuelto' => 'nullable|numeric|min:0',
            'fecha_salida'   => 'required|date',
            'observaciones'  => 'nullable|string',
        ]);

        try {
            $suministro = Suministro::findOrFail($id);

            // Validar que haya stock suficiente para la salida
            if ($suministro->stock_actual < $request->cantidad) {
                return response()->json(['error' => 'Stock insuficiente para realizar la salida'], 422);
            }

            $resultado = DB::transaction(function () use ($request, $suministro) {
                // 1. Crear el registro histórico de la salida usando la relación de Eloquent
                $salida = $suministro->salidas()->create([
                    'cantidad'       => $request->cantidad,
                    'motivo'         => $request->motivo,
                    'monto_devuelto' => $request->monto_devuelto ?? 0,
                    'fecha_salida'   => $request->fecha_salida,
                    'observaciones'  => $request->observaciones,
                ]);

                // 2. Decrementar el stock actual de forma atómica
                $suministro->decrement('stock_actual', $request->cantidad);

                return $salida;
            });

            return response()->json([
                'mensaje' => 'Salida de suministro registrada correctamente.',
                'salida'  => $resultado
            ], 201);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo registrar la salida', 'detalles' => $e->getMessage()], 500);
        }
    }
}
