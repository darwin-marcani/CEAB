<?php

namespace App\Http\Controllers;

use App\Models\Categoria;
use Illuminate\Http\Request;
use Illuminate\Database\QueryException;

class CategoriaController extends Controller
{
    /** GET /api/categorias */
    public function index()
    {
        return response()->json(Categoria::orderBy('nombre')->get());
    }

    /** POST /api/categorias */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre'      => 'required|string|max:100',
            'descripcion' => 'nullable|string',
            'estado'      => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $categoria = Categoria::create($datos);

        return response()->json([
            'mensaje'   => 'Categoría creada correctamente.',
            'categoria' => $categoria,
        ], 201);
    }

    /** PUT /api/categorias/{id} */
    public function update(Request $request, $id)
    {
        $categoria = Categoria::findOrFail($id);

        $datos = $request->validate([
            'nombre'      => 'required|string|max:100',
            'descripcion' => 'nullable|string',
            'estado'      => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);
        $categoria->update($datos);

        return response()->json([
            'mensaje'   => 'Categoría actualizada correctamente.',
            'categoria' => $categoria,
        ]);
    }

    /** DELETE /api/categorias/{id} */
    public function destroy($id)
    {
        $categoria = Categoria::findOrFail($id);

        try {
            $categoria->delete();
        } catch (QueryException $e) {
            return response()->json([
                'mensaje' => 'No se puede eliminar una categoría con productos asignados. Puede inactivarla.',
            ], 409);
        }

        return response()->json(['mensaje' => 'Categoría eliminada correctamente.']);
    }
}
