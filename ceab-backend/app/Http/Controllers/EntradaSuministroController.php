<?php

namespace App\Http\Controllers;

use App\Models\EntradaSuministro;
use App\Models\Suministro;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EntradaSuministroController extends Controller
{
    /**
     * Lista todas las entradas de un suministro específico.
     * GET /api/entradas-suministro?suministro_id=1
     */
    public function index(Request $request)
    {
        $entradas = EntradaSuministro::with([
            'suministro:id,nombre',
            'proveedor:id,nombre',
        ])
        ->when($request->suministro_id, function ($query) use ($request) {
            // Filtra por suministro si se pasa el parámetro
            $query->where('suministro_id', $request->suministro_id);
        })
        ->orderBy('fecha_compra', 'desc')
        ->get();

        return response()->json($entradas);
    }

    /**
     * Registra una nueva entrada de stock.
     * POST /api/entradas-suministro
     * Suma automáticamente la cantidad al stock_actual del suministro.
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'suministro_id'     => 'required|exists:suministros,id',
            'proveedor_id'      => 'nullable|exists:proveedores,id',
            'cantidad'          => 'required|numeric|min:0.01',
            'precio_unitario'   => 'nullable|numeric|min:0',
            'fecha_compra'      => 'required|date',
            'fecha_vencimiento' => 'nullable|date|after_or_equal:fecha_compra',
            'observaciones'     => 'nullable|string',
        ]);

        // Calculamos el costo total automáticamente
        $datos['costo_total'] = $datos['cantidad'] * ($datos['precio_unitario'] ?? 0);

        // Usamos transacción para que si algo falla, no quede el stock desincronizado
        DB::transaction(function () use ($datos) {
            // Creamos el registro de entrada
            $this->entrada = EntradaSuministro::create($datos);

            // Sumamos la cantidad al stock actual del suministro
            Suministro::findOrFail($datos['suministro_id'])
                ->increment('stock_actual', $datos['cantidad']);
        });

        $entrada = $this->entrada->load([
            'suministro:id,nombre',
            'proveedor:id,nombre',
        ]);

        return response()->json([
            'mensaje'  => 'Entrada registrada y stock actualizado correctamente.',
            'entrada'  => $entrada,
        ], 201);
    }

    /**
     * Elimina una entrada y resta la cantidad del stock.
     * DELETE /api/entradas-suministro/{id}
     */
    public function destroy($id)
    {
        $entrada = EntradaSuministro::findOrFail($id);

        try {
            DB::transaction(function () use ($entrada) {
                $suministro = Suministro::whereKey($entrada->suministro_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($suministro->stock_actual < $entrada->cantidad) {
                    throw new \RuntimeException('No se puede eliminar la entrada porque el stock ya fue consumido.');
                }

            // Restamos la cantidad del stock antes de eliminar
                $suministro->decrement('stock_actual', $entrada->cantidad);

                $entrada->delete();
            });
        } catch (\RuntimeException $e) {
            return response()->json([
                'mensaje' => $e->getMessage(),
            ], 409);
        }

        return response()->json([
            'mensaje' => 'Entrada eliminada y stock actualizado correctamente.',
        ]);
    }
}
