<?php

namespace App\Http\Controllers;

use App\Models\Empaque;
use Illuminate\Http\Request;

class EmpaqueController extends Controller
{
    /**
     * Lista todos los empaques ordenados por nombre.
     * GET /api/empaques
     */
    public function index()
    {
        return response()->json(Empaque::orderBy('nombre')->get());
    }

    /**
     * Crea un nuevo tipo de empaque.
     * POST /api/empaques
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre'      => 'required|string|max:50|unique:empaques,nombre',
            'descripcion' => 'nullable|string|max:150',
            'estado'      => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $empaque = Empaque::create($datos);

        return response()->json([
            'mensaje' => 'Empaque creado correctamente.',
            'empaque' => $empaque,
        ], 201);
    }

    /**
     * Actualiza un empaque existente.
     * PUT /api/empaques/{id}
     */
    public function update(Request $request, $id)
    {
        $empaque = Empaque::findOrFail($id);

        $datos = $request->validate([
            'nombre'      => 'required|string|max:50|unique:empaques,nombre,' . $id,
            'descripcion' => 'nullable|string|max:150',
            'estado'      => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $empaque->update($datos);

        return response()->json([
            'mensaje' => 'Empaque actualizado correctamente.',
            'empaque' => $empaque,
        ]);
    }

    /**
     * Elimina un empaque.
     * DELETE /api/empaques/{id}
     */
    public function destroy($id)
    {
        $empaque = Empaque::findOrFail($id);
        $empaque->delete();

        return response()->json([
            'mensaje' => 'Empaque eliminado correctamente.',
        ]);
    }
}