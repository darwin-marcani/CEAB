<?php

namespace App\Http\Controllers;

use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RolController extends Controller
{
    public function index()
    {
        return Rol::where('estado', true)
            ->orderBy('nombre')
            ->get();
    }

    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z_-]+$/', 'unique:roles,nombre'],
            'descripcion' => ['nullable', 'string', 'max:150'],
        ]);

        $datos['nombre'] = strtolower(trim($datos['nombre']));

        $rol = Rol::create($datos);

        return response()->json([
            'mensaje' => 'Rol creado correctamente',
            'rol' => $rol,
        ], 201);
    }

    public function update(Request $request, Rol $role)
    {
        $datos = $request->validate([
            'nombre' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z_-]+$/', Rule::unique('roles', 'nombre')->ignore($role->id)],
            'descripcion' => ['nullable', 'string', 'max:150'],
            'estado' => ['required', 'boolean'],
        ]);

        $datos['nombre'] = strtolower(trim($datos['nombre']));
        $role->update($datos);

        return response()->json([
            'mensaje' => 'Rol actualizado correctamente',
            'rol' => $role,
        ]);
    }

    public function destroy(Rol $role)
    {
        $usuariosConRol = Usuario::where('rol', $role->nombre)->exists();

        if ($usuariosConRol) {
            return response()->json([
                'mensaje' => 'No se puede eliminar un rol que tiene usuarios asignados',
            ], 409);
        }

        $role->delete();

        return response()->json([
            'mensaje' => 'Rol eliminado correctamente',
        ]);
    }
}
