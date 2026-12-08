<?php

namespace App\Http\Controllers;

use App\Models\Producto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;

class ProductoController extends Controller
{
    /**
     * Lista todos los productos con sus relaciones.
     * GET /api/productos
     */
    public function index()
    {
        $productos = Producto::with([
            'categoria:id,nombre',
            'unidadMedida:id,nombre,abreviatura',
        ])->orderBy('nombre')->get();

        return response()->json($productos);
    }

    /**
     * Muestra un producto con sus relaciones.
     * GET /api/productos/{id}
     */
    public function show($id)
    {
        $producto = Producto::with([
            'categoria:id,nombre',
            'unidadMedida:id,nombre,abreviatura',
        ])->findOrFail($id);

        return response()->json($producto);
    }

    /**
     * Crea un nuevo producto.
     * Al crear, registra el stock_inicial como primera entrada de inventario.
     * POST /api/productos
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre'           => 'required|string|max:100',
            'descripcion'      => 'nullable|string',
            'categoria_id'     => 'nullable|exists:categorias,id',
            'unidad_medida_id' => 'nullable|exists:unidades_medida,id',
            'precio_unitario'  => 'nullable|numeric|min:0',
            'stock_actual'     => 'nullable|numeric|min:0',
            'stock_minimo'     => 'nullable|numeric|min:0',
            'imagen_url'       => 'nullable|url|max:500',
            'estado'           => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        try {
            $producto = DB::transaction(function () use ($datos, $request) {
                $stockInicial = $datos['stock_actual'] ?? 0;

                // 1. Crear el producto
                $producto = Producto::create($datos);

                // 2. Si hay stock inicial, registrar como primera entrada
                if ($stockInicial > 0) {
                    $producto->entradas()->create([
                        'cantidad'          => $stockInicial,
                        'costo_produccion'  => 0,
                        'fecha_produccion'  => now()->toDateString(),
                        'fecha_vencimiento' => null,
                        'observaciones'     => 'Stock inicial al crear el producto.',
                    ]);
                }

                return $producto;
            });

            $producto->load([
                'categoria:id,nombre',
                'unidadMedida:id,nombre,abreviatura',
            ]);

            return response()->json([
                'mensaje'  => 'Producto creado correctamente.',
                'producto' => $producto,
            ], 201);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo crear el producto.', 'detalles' => $e->getMessage()], 500);
        }
    }

    /**
     * Actualiza un producto existente.
     * El stock_actual NO se puede modificar desde aquí — solo mediante entradas/salidas.
     * PUT /api/productos/{id}
     */
    public function update(Request $request, $id)
    {
        $producto = Producto::findOrFail($id);

        $datos = $request->validate([
            'nombre'           => 'required|string|max:100',
            'descripcion'      => 'nullable|string',
            'categoria_id'     => 'nullable|exists:categorias,id',
            'unidad_medida_id' => 'nullable|exists:unidades_medida,id',
            'precio_unitario'  => 'nullable|numeric|min:0',
            'stock_minimo'     => 'nullable|numeric|min:0',
            'imagen_url'       => 'nullable|url|max:500',
            'estado'           => 'nullable|boolean',
        ]);

        // stock_actual NO está en la validación — no se toca al editar
        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $producto->update($datos);

        $producto->load([
            'categoria:id,nombre',
            'unidadMedida:id,nombre,abreviatura',
        ]);

        return response()->json([
            'mensaje'  => 'Producto actualizado correctamente.',
            'producto' => $producto,
        ]);
    }

    /**
     * Elimina un producto.
     * DELETE /api/productos/{id}
     */
    public function destroy($id)
    {
        $producto = Producto::findOrFail($id);

        try {
            $producto->delete();
        } catch (QueryException $e) {
            return response()->json([
                'mensaje' => 'No se puede eliminar un producto con entradas o salidas registradas. Puede inactivarlo desde edición.',
            ], 409);
        }

        return response()->json([
            'mensaje' => 'Producto eliminado correctamente.',
        ]);
    }

    // ─── MÉTODOS TRANSACCIONALES DE MOVIMIENTOS DE STOCK ────────────────────────

    /**
     * Registrar una entrada de stock (producción) y sumar al inventario.
     * POST /api/productos/{id}/entrada
     */
    public function registrarEntrada(Request $request, $id)
    {
        $request->validate([
            'cantidad'          => 'required|numeric|min:0.01',
            'costo_produccion'  => 'nullable|numeric|min:0',
            'fecha_produccion'  => 'required|date',
            'fecha_vencimiento' => 'nullable|date|after_or_equal:fecha_produccion',
            'observaciones'     => 'nullable|string',
        ]);

        try {
            $resultado = DB::transaction(function () use ($request, $id) {
                $producto = Producto::findOrFail($id);

                // 1. Registrar la entrada
                $entrada = $producto->entradas()->create([
                    'cantidad'          => $request->cantidad,
                    'costo_produccion'  => $request->costo_produccion ?? 0,
                    'fecha_produccion'  => $request->fecha_produccion,
                    'fecha_vencimiento' => $request->fecha_vencimiento,
                    'observaciones'     => $request->observaciones,
                ]);

                // 2. Incrementar el stock actual de forma atómica
                $producto->increment('stock_actual', $request->cantidad);

                return $entrada;
            });

            return response()->json([
                'mensaje' => 'Entrada de producto registrada correctamente.',
                'entrada' => $resultado,
            ], 201);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo registrar la entrada.', 'detalles' => $e->getMessage()], 500);
        }
    }

    /**
     * Registrar una salida de stock (venta, merma, devolución) y restar del inventario.
     * POST /api/productos/{id}/salida
     */
    public function registrarSalida(Request $request, $id)
    {
        $request->validate([
            'cantidad'     => 'required|numeric|min:0.01',
            'motivo'       => 'required|string|in:venta,merma,devolucion',
            'fecha_salida' => 'required|date',
            'observaciones' => 'nullable|string',
        ]);

        try {
            $producto = Producto::findOrFail($id);

            // Validar stock suficiente
            if ($producto->stock_actual < $request->cantidad) {
                return response()->json(['error' => 'Stock insuficiente para realizar la salida.'], 422);
            }

            $resultado = DB::transaction(function () use ($request, $producto) {
                // 1. Registrar la salida
                $salida = $producto->salidas()->create([
                    'cantidad'      => $request->cantidad,
                    'motivo'        => $request->motivo,
                    'fecha_salida'  => $request->fecha_salida,
                    'observaciones' => $request->observaciones,
                ]);

                // 2. Decrementar el stock actual de forma atómica
                $producto->decrement('stock_actual', $request->cantidad);

                return $salida;
            });

            return response()->json([
                'mensaje' => 'Salida de producto registrada correctamente.',
                'salida'  => $resultado,
            ], 201);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo registrar la salida.', 'detalles' => $e->getMessage()], 500);
        }
    }
}
