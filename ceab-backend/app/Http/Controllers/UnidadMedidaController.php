<?php

namespace App\Http\Controllers;

use App\Models\UnidadMedida;
use Illuminate\Http\Request;

class UnidadMedidaController extends Controller
{
    /**
     * Lista todas las unidades de medida ordenadas por nombre.
     * GET /api/unidades-medida
     */
    public function index()
    {
        return response()->json(UnidadMedida::orderBy('nombre')->get());
    }

    /**
     * Crea una nueva unidad de medida.
     * POST /api/unidades-medida
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre'      => 'required|string|max:50|unique:unidades_medida,nombre',
            'abreviatura' => 'required|string|max:10|unique:unidades_medida,abreviatura',
            'descripcion' => 'nullable|string|max:150',
            'estado'      => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $unidad = UnidadMedida::create($datos);

        return response()->json([
            'mensaje' => 'Unidad de medida creada correctamente.',
            'unidad'  => $unidad,
        ], 201);
    }

    /**
     * Actualiza una unidad de medida existente.
     * PUT /api/unidades-medida/{id}
     */
    public function update(Request $request, $id)
    {
        $unidad = UnidadMedida::findOrFail($id);

        $datos = $request->validate([
            'nombre'      => 'required|string|max:50|unique:unidades_medida,nombre,' . $id,
            'abreviatura' => 'required|string|max:10|unique:unidades_medida,abreviatura,' . $id,
            'descripcion' => 'nullable|string|max:150',
            'estado'      => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $unidad->update($datos);

        return response()->json([
            'mensaje' => 'Unidad de medida actualizada correctamente.',
            'unidad'  => $unidad,
        ]);
    }

    /**
     * Elimina una unidad de medida.
     * DELETE /api/unidades-medida/{id}
     */
    public function destroy($id)
    {
        $unidad = UnidadMedida::findOrFail($id);
        $unidad->delete();

        return response()->json([
            'mensaje' => 'Unidad de medida eliminada correctamente.',
        ]);
    }
}