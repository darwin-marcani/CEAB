<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Producto;
use App\Models\Venta;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VentaController extends Controller
{
    /**
     * Lista todas las ventas con cliente e items.
     * GET /api/ventas
     */
    public function index(Request $request)
    {
        $query = Venta::with([
            'cliente:id,nombre,tipo_cliente,nombre_negocio',
            'items.producto:id,nombre,precio_unitario',
        ])->orderByDesc('fecha_venta');

        if ($request->filled('fecha_desde')) {
            $query->where('fecha_venta', '>=', $request->input('fecha_desde'));
        }

        if ($request->filled('fecha_hasta')) {
            $query->where('fecha_venta', '<=', $request->input('fecha_hasta'));
        }

        $ventas = $query->get();

        return response()->json($ventas);
    }

    /**
     * Muestra una venta concreta.
     * GET /api/ventas/{id}
     */
    public function show($id)
    {
        $venta = Venta::with([
            'cliente:id,nombre,tipo_cliente,nombre_negocio',
            'items.producto:id,nombre,precio_unitario',
        ])->findOrFail($id);

        return response()->json($venta);
    }

    /**
     * Crea una venta o reserva de venta y actualiza stock según corresponda.
     * POST /api/ventas
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'cliente_id' => 'nullable|exists:clientes,id',
            'tipo'       => 'required|in:venta,reservada',
            'fecha_venta'=> 'required|date',
            'observaciones' => 'nullable|string',
            'items'      => 'required|array|min:1',
            'items.*.producto_id'     => 'required|exists:productos,id',
            'items.*.cantidad'        => 'required|numeric|min:0.01',
            'items.*.precio_unitario' => 'required|numeric|min:0',
        ]);

        try {
            $venta = DB::transaction(function () use ($datos) {
                $clienteData = $this->obtenerDatosCliente($datos['cliente_id']);

                $venta = Venta::create([
                    'cliente_id'             => $datos['cliente_id'],
                    'cliente_nombre'         => $clienteData['nombre'],
                    'cliente_tipo_cliente'   => $clienteData['tipo_cliente'],
                    'cliente_nombre_negocio' => $clienteData['nombre_negocio'],
                    'tipo'                   => $datos['tipo'],
                    'fecha_venta'            => $datos['fecha_venta'],
                    'monto_total'            => 0,
                    'observaciones'          => $datos['observaciones'] ?? null,
                    'confirmada'             => false,
                ]);

                $this->verificarStockDisponible($datos['items'], $datos['tipo']);
                $cantidadPorProducto = $this->calcularCantidadPorProducto($datos['items']);
                $montoTotal = 0;

                foreach ($datos['items'] as $item) {
                    $subtotal = round($item['cantidad'] * $item['precio_unitario'], 2);
                    $montoTotal += $subtotal;

                    $venta->items()->create([
                        'producto_id'      => $item['producto_id'],
                        'cantidad'         => $item['cantidad'],
                        'precio_unitario'  => $item['precio_unitario'],
                        'subtotal'         => $subtotal,
                    ]);
                }

                if ($datos['tipo'] === 'venta') {
                    foreach ($cantidadPorProducto as $productoId => $cantidadTotal) {
                        Producto::where('id', $productoId)->decrement('stock_actual', $cantidadTotal);
                    }
                }

                $venta->monto_total = round($montoTotal, 2);
                $venta->save();

                return $venta->load(['cliente:id,nombre,tipo_cliente,nombre_negocio', 'items.producto:id,nombre,precio_unitario']);
            });

            return response()->json([
                'mensaje' => 'Venta registrada correctamente.',
                'venta'   => $venta,
            ], 201);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo registrar la venta.', 'detalles' => $e->getMessage()], 500);
        }
    }

    /**
     * Confirma una venta pendiente y decrementa el stock.
     * POST /api/ventas/{id}/confirmar
     */
    public function confirmar($id)
    {
        $venta = Venta::with('items.producto')->findOrFail($id);

        if ($venta->confirmada) {
            return response()->json(['error' => 'La venta ya está confirmada.'], 409);
        }

        try {
            DB::transaction(function () use ($venta) {
                if ($venta->tipo === 'reservada') {
                    $cantidadesPorProducto = $venta->items
                        ->groupBy('producto_id')
                        ->map(fn($items) => $items->sum('cantidad'));

                    foreach ($cantidadesPorProducto as $productoId => $cantidadTotal) {
                        $producto = Producto::findOrFail($productoId);

                        if ($producto->stock_actual < $cantidadTotal) {
                            throw new \Exception('Stock insuficiente para confirmar la venta reservada: ' . $producto->nombre);
                        }

                        $producto->decrement('stock_actual', $cantidadTotal);
                    }
                }

                $venta->confirmada = true;
                $venta->save();
            });

            return response()->json(['mensaje' => 'Venta confirmada correctamente.']);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo confirmar la venta.', 'detalles' => $e->getMessage()], 500);
        }
    }

    /**
     * Elimina la venta. Solo se permite si no está confirmada o si es reservada.
     * DELETE /api/ventas/{id}
     */
    public function update(Request $request, $id)
    {
        $venta = Venta::with('items')->findOrFail($id);

        if ($venta->confirmada) {
            return response()->json(['error' => 'No se puede editar una venta confirmada.'], 409);
        }

        $datos = $request->validate([
            'cliente_id' => 'nullable|exists:clientes,id',
            'tipo'       => 'required|in:venta,reservada',
            'fecha_venta'=> 'required|date',
            'observaciones' => 'nullable|string',
            'confirmada' => 'nullable|boolean',
            'items'      => 'required|array|min:1',
            'items.*.producto_id'     => 'required|exists:productos,id',
            'items.*.cantidad'        => 'required|numeric|min:0.01',
            'items.*.precio_unitario' => 'required|numeric|min:0',
        ]);

        $datos['confirmada'] = filter_var($request->input('confirmada', false), FILTER_VALIDATE_BOOLEAN);

        try {
            $venta = DB::transaction(function () use ($venta, $datos) {
                if ($venta->tipo === 'venta' && !$venta->confirmada) {
                    foreach ($venta->items as $item) {
                        $item->producto->increment('stock_actual', $item->cantidad);
                    }
                }

                $clienteData = $this->obtenerDatosCliente($datos['cliente_id']);

                $venta->update([
                    'cliente_id'             => $datos['cliente_id'],
                    'cliente_nombre'         => $clienteData['nombre'],
                    'cliente_tipo_cliente'   => $clienteData['tipo_cliente'],
                    'cliente_nombre_negocio' => $clienteData['nombre_negocio'],
                    'tipo'                   => $datos['tipo'],
                    'fecha_venta'            => $datos['fecha_venta'],
                    'observaciones'          => $datos['observaciones'] ?? null,
                    'confirmada'             => false,
                ]);

                $venta->items()->delete();

                $this->verificarStockDisponible($datos['items'], $datos['tipo']);
                $cantidadPorProducto = $this->calcularCantidadPorProducto($datos['items']);
                $montoTotal = 0;

                foreach ($datos['items'] as $item) {
                    $subtotal = round($item['cantidad'] * $item['precio_unitario'], 2);
                    $montoTotal += $subtotal;

                    $venta->items()->create([
                        'producto_id'      => $item['producto_id'],
                        'cantidad'         => $item['cantidad'],
                        'precio_unitario'  => $item['precio_unitario'],
                        'subtotal'         => $subtotal,
                    ]);
                }

                if ($datos['tipo'] === 'venta') {
                    foreach ($cantidadPorProducto as $productoId => $cantidadTotal) {
                        Producto::where('id', $productoId)->decrement('stock_actual', $cantidadTotal);
                    }
                }

                $venta->monto_total = round($montoTotal, 2);
                $venta->save();

                return $venta->load(['cliente:id,nombre,tipo_cliente,nombre_negocio', 'items.producto:id,nombre,precio_unitario']);
            });

            return response()->json([
                'mensaje' => 'Venta actualizada correctamente.',
                'venta'   => $venta,
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => 'No se pudo actualizar la venta.', 'detalles' => $e->getMessage()], 500);
        }
    }

    public function destroy($id)
    {
        $venta = Venta::with('items.producto')->findOrFail($id);

        if ($venta->confirmada && $venta->tipo === 'venta') {
            return response()->json(['error' => 'No se puede eliminar una venta confirmada.'], 409);
        }

        if ($venta->tipo === 'venta' && !$venta->confirmada) {
            foreach ($venta->items as $item) {
                if ($item->producto) {
                    $item->producto->increment('stock_actual', $item->cantidad);
                }
            }
        }

        if ($venta->tipo === 'reservada' && $venta->confirmada) {
            foreach ($venta->items as $item) {
                if ($item->producto) {
                    $item->producto->increment('stock_actual', $item->cantidad);
                }
            }
        }

        $venta->delete();

        return response()->json(['mensaje' => 'Venta eliminada correctamente.']);
    }

    private function calcularCantidadPorProducto(array $items): array
    {
        $totales = [];

        foreach ($items as $item) {
            $productoId = $item['producto_id'];
            $totales[$productoId] = ($totales[$productoId] ?? 0) + $item['cantidad'];
        }

        return $totales;
    }

    private function verificarStockDisponible(array $items, string $tipo): void
    {
        if ($tipo !== 'venta') {
            return;
        }

        $cantidadesPorProducto = $this->calcularCantidadPorProducto($items);

        foreach ($cantidadesPorProducto as $productoId => $cantidadTotal) {
            $producto = Producto::findOrFail($productoId);

            if ($producto->stock_actual < $cantidadTotal) {
                throw new \Exception('Stock insuficiente para el producto: ' . $producto->nombre);
            }
        }
    }

    private function obtenerDatosCliente($clienteId): array
    {
        if (!$clienteId) {
            return [
                'nombre' => null,
                'tipo_cliente' => null,
                'nombre_negocio' => null,
            ];
        }

        $cliente = Cliente::find($clienteId);

        return [
            'nombre' => $cliente?->nombre,
            'tipo_cliente' => $cliente?->tipo_cliente,
            'nombre_negocio' => $cliente?->nombre_negocio,
        ];
    }
}
