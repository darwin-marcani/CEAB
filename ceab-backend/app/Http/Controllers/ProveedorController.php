<?php

namespace App\Http\Controllers;

use App\Models\Proveedor;
use Illuminate\Http\Request;

class ProveedorController extends Controller
{
    /**
     * Lista todos los proveedores ordenados por nombre.
     * GET /api/proveedores
     */
    public function index()
    {
        return response()->json(Proveedor::orderBy('nombre')->get());
    }

    /**
     * Crea un nuevo proveedor con validación de campos.
     * POST /api/proveedores
     */
    public function store(Request $request)
    {
        // Validamos los datos entrantes antes de guardar
        $datos = $request->validate([
            'nombre'                  => 'required|string|max:100',  // Obligatorio
            'contacto'                => 'nullable|string|max:100',  // Opcional
            'telefono'                => 'nullable|string|max:20',   // Opcional
            'correo'                  => 'nullable|email|max:100',   // Opcional, formato email
            'direccion'               => 'nullable|string|max:200',  // Opcional
            'descripcion_suministros' => 'nullable|string',          // Opcional, texto libre
            'estado'                  => 'boolean',                  // true=activo, false=inactivo
        ]);

        $proveedor = Proveedor::create($datos);

        return response()->json([
            'mensaje'   => 'Proveedor creado correctamente.',
            'proveedor' => $proveedor,
        ], 201); // 201 = recurso creado
    }

/**
 * Actualiza un proveedor existente.
 * PUT /api/proveedores/{id}
 * Usamos findOrFail para manejar correctamente el cast del estado booleano.
 */
public function update(Request $request, $id)
{
    // Buscamos el proveedor por ID manualmente para evitar problemas de cast
    $proveedor = Proveedor::findOrFail($id);

    $datos = $request->validate([
        'nombre'                  => 'required|string|max:100',
        'contacto'                => 'nullable|string|max:100',
        'telefono'                => 'nullable|string|max:20',
        'correo'                  => 'nullable|email|max:100',
        'direccion'               => 'nullable|string|max:200',
        'descripcion_suministros' => 'nullable|string',
        'estado'                  => 'nullable|boolean',
    ]);

    // Forzamos el cast del estado a booleano real antes de guardar
    $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

    $proveedor->update($datos);

    return response()->json([
        'mensaje'   => 'Proveedor actualizado correctamente.',
        'proveedor' => $proveedor,
    ]);
}

/**
 * Elimina un proveedor por su ID.
 * DELETE /api/proveedores/{id}
 */
public function destroy($id)
{
    // Buscamos manualmente igual que en update para evitar problemas de binding
    $proveedor = Proveedor::findOrFail($id);
    $proveedor->delete();

    return response()->json([
        'mensaje' => 'Proveedor eliminado correctamente.',
    ]);
}
}