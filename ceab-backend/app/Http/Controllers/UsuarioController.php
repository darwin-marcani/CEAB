<?php

namespace App\Http\Controllers;

use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UsuarioController extends Controller
{
    public function index()
    {
        return Usuario::orderBy('nombre_completo')->get();
    }

    public function store(Request $request)
    {
        $datos = $request->validate([
            'usuario' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z0-9_-]+$/', 'unique:usuarios,usuario'],
            'password' => ['required', 'string', 'min:6'],
            'rol' => ['required', 'string', 'max:50', Rule::exists('roles', 'nombre')->where('estado', true)],
            'nombre_completo' => ['required', 'string', 'max:100', 'regex:/^[\pL ]+$/u'],
            'dni' => ['required', 'string', 'max:20', 'regex:/^[0-9A-Za-z-]+$/', 'unique:usuarios,dni'],
            'direccion' => ['nullable', 'string', 'max:150'],
            'telefono' => ['nullable', 'string', 'max:20', 'regex:/^[0-9+ -]+$/'],
            'correo' => ['nullable', 'email', 'max:100'],
            'edad' => ['nullable', 'integer', 'min:0', 'max:120'],
            'modulos' => ['nullable', 'array'],
        ]);

        $datos['password'] = Hash::make($datos['password']);
        $datos['rol'] = strtolower(trim($datos['rol']));

        $usuario = Usuario::create($datos);

        return response()->json([
            'mensaje' => 'Usuario creado correctamente',
            'usuario' => $usuario,
        ], 201);
    }
public function update(Request $request, $usuario)
{
    // 1. Buscamos al usuario por el ID que viene en la ruta
    $user = Usuario::findOrFail($usuario);

    // 2. Validamos los datos
    $request->validate([
        'usuario'        => 'required|string|max:50|unique:usuarios,usuario,' . $usuario,
        'rol'            => ['required', 'string', 'max:50', Rule::exists('roles', 'nombre')->where('estado', true)],
        'nombre_completo'=> 'required|string|max:100',
        'password'       => ['nullable', function($attribute, $value, $fail) {
            if ($value !== null && $value !== '' && strlen($value) < 6) {
                $fail('La contraseña debe tener al menos 6 caracteres.');
            }
        }],
        'dni'            => 'nullable|string',
        'correo'         => 'nullable|email',
        'telefono'       => 'nullable|string',
        'direccion'      => 'nullable|string',
        'edad'           => 'nullable|integer',
        'modulos'        => 'nullable|array',
    ]);

    // 3. Obtenemos todos los campos excepto password vacío
    $datos = $request->except(['password']);
    $datos['rol'] = strtolower(trim($datos['rol']));

    // 4. Si vino contraseña nueva la encriptamos
    if ($request->filled('password')) {
        $datos['password'] = Hash::make($request->password);
    }

    // 5. Log para verificar que modulos llega correctamente
    \Log::info('Datos a guardar:', $datos);

    // 6. Guardamos
    $user->update($datos);

    return response()->json([
        'message' => 'Usuario actualizado con éxito.',
        'usuario' => $user
    ], 200);
}

    public function destroy(Request $request, Usuario $usuario)
    {
        if ($request->user()->id === $usuario->id) {
            return response()->json([
                'mensaje' => 'No puede eliminar su propio usuario mientras esta conectado',
            ], 409);
        }

        $usuario->tokens()->delete();
        $usuario->delete();

        return response()->json([
            'mensaje' => 'Usuario eliminado correctamente',
        ]);
    }
}
