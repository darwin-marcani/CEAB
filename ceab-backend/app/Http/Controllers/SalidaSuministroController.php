<?php

namespace App\Http\Controllers;

use App\Models\SalidaSuministro;
use App\Models\Suministro;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SalidaSuministroController extends Controller
{
    /**
     * Lista todas las salidas de un suministro específico.
     * GET /api/salidas-suministro?suministro_id=1
     */
    public function index(Request $request)
    {
        $salidas = SalidaSuministro::with([
            'suministro:id,nombre',
        ])
        ->when($request->suministro_id, function ($query) use ($request) {
            // Filtra por suministro si se pasa el parámetro
            $query->where('suministro_id', $request->suministro_id);
        })
        ->orderBy('fecha_salida', 'desc')
        ->get();

        return response()->json($salidas);
    }

    /**
     * Registra una nueva salida de stock.
     * POST /api/salidas-suministro
     * Resta automáticamente la cantidad al stock_actual del suministro.
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'suministro_id'  => 'required|exists:suministros,id',
            'cantidad'       => 'required|numeric|min:0.01',
            'motivo'         => 'required|in:produccion,merma,devolucion',
            'monto_devuelto' => 'nullable|numeric|min:0',
            'fecha_salida'   => 'required|date',
            'observaciones'  => 'nullable|string',
        ]);

        try {
            // Usamos transacción para que si algo falla, no quede el stock desincronizado
            DB::transaction(function () use ($datos) {
                $suministro = Suministro::whereKey($datos['suministro_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($suministro->stock_actual < $datos['cantidad']) {
                    throw new \RuntimeException('Stock insuficiente. Stock actual: ' . $suministro->stock_actual);
                }

                // Creamos el registro de salida
                $this->salida = SalidaSuministro::create($datos);

                // Restamos la cantidad del stock actual
                $suministro->decrement('stock_actual', $datos['cantidad']);
            });
        } catch (\RuntimeException $e) {
            return response()->json([
                'mensaje' => $e->getMessage(),
            ], 422);
        }

        $salida = $this->salida->load([
            'suministro:id,nombre',
        ]);

        return response()->json([
            'mensaje' => 'Salida registrada y stock actualizado correctamente.',
            'salida'  => $salida,
        ], 201);
    }

    /**
     * Elimina una salida y devuelve la cantidad al stock.
     * DELETE /api/salidas-suministro/{id}
     */
    public function destroy($id)
    {
        $salida = SalidaSuministro::findOrFail($id);

        DB::transaction(function () use ($salida) {
            // Devolvemos la cantidad al stock antes de eliminar
            Suministro::findOrFail($salida->suministro_id)
                ->increment('stock_actual', $salida->cantidad);

            $salida->delete();
        });

        return response()->json([
            'mensaje' => 'Salida eliminada y stock restaurado correctamente.',
        ]);
    }
}
