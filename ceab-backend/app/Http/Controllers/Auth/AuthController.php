<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    // Registrar nuevo usuario
    public function register(Request $request)
    {
        $request->validate([
            'usuario'         => 'required|string|max:50|unique:usuarios',
            'password'        => 'required|string|min:6',
            'rol'             => ['required', 'string', 'max:20', Rule::exists('roles', 'nombre')->where('estado', true)],
            'nombre_completo' => 'required|string|max:100',
            'dni'             => 'required|string|max:20|unique:usuarios',
        ]);

        $rol = strtolower(trim($request->rol));

        $usuario = Usuario::create([
            'usuario'         => $request->usuario,
            'password'        => Hash::make($request->password),
            'rol'             => $rol,
            'nombre_completo' => $request->nombre_completo,
            'dni'             => $request->dni,
            'direccion'       => $request->direccion,
            'telefono'        => $request->telefono,
            'correo'          => $request->correo,
            'edad'            => $request->edad,
        ]);

        return response()->json([
            'mensaje' => 'Usuario creado correctamente',
            'usuario' => $usuario
        ], 201);
    }

    // Login Modificado Orgánicamente 🌟
   public function login(Request $request)
{
    $request->validate([
        'usuario'  => 'required|string',
        'password' => 'required|string',
    ]);

    $usuario = Usuario::where('usuario', $request->usuario)->first();

    if (!$usuario) {
        return response()->json(['mensaje' => 'Credenciales incorrectas'], 401);
    }

    if (!Hash::check($request->password, $usuario->password)) {
        return response()->json(['mensaje' => 'Credenciales incorrectas'], 401);
    }

    $rol = strtolower(trim($usuario->rol));

    // Admin siempre tiene todo activado sin importar lo que diga la BD
    if ($rol === 'admin' || $rol === 'administrador') {
        $usuario->modulos = [
            'usuarios'           => true,
            'proveedores'        => true,
            'suministros'        => true,
            'productos'          => true,
            'clientes'           => true,
            'ventas'             => true,
            'rep_ventas'         => true,
            'rep_ventas_usuario' => true,
            'rep_almacen'        => true,
            'rep_mermas'         => true,
            'rep_productos'      => true,
            'rep_proveedores'    => true,
            'rep_caja'           => true,
            'rep_usuarios'       => true,
        ];
    } else {
        // Para cualquier otro rol usamos los módulos guardados en BD
        $usuario->modulos = $usuario->modulos ?? [
            'usuarios'           => false,
            'proveedores'        => false,
            'suministros'        => false,
            'productos'          => false,
            'clientes'           => false,
            'ventas'             => false,
            'rep_ventas'         => false,
            'rep_ventas_usuario' => false,
            'rep_almacen'        => false,
            'rep_mermas'         => false,
            'rep_productos'      => false,
            'rep_proveedores'    => false,
            'rep_caja'           => false,
            'rep_usuarios'       => false,
        ];
    }

    $token = $usuario->createToken('auth_token')->plainTextToken;
    $usuario->update(['ultimo_login' => now()]);

    \Log::info('Login exitoso', ['usuario' => $usuario->usuario, 'rol' => $usuario->rol]);

    return response()->json([
        'mensaje' => 'Login exitoso',
        'token'   => $token,
        'usuario' => $usuario,
    ]);
}

    // Logout
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'mensaje' => 'Sesión cerrada correctamente'
        ]);
    }
}