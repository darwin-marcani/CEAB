<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\RolController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\ProveedorController;
use App\Http\Controllers\SuministroController;
use App\Http\Controllers\EmpaqueController;
use App\Http\Controllers\UnidadMedidaController;
use App\Http\Controllers\EntradaSuministroController;
use App\Http\Controllers\SalidaSuministroController;
use App\Http\Controllers\ProductoController;
use App\Http\Controllers\CategoriaController;
use App\Http\Controllers\ClienteController;
use App\Http\Controllers\VentaController;

// ─── Rutas públicas ───────────────────────────────────────────────────────────
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login',    [AuthController::class, 'login']);
});

// ─── Rutas protegidas (requieren token) ───────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    Route::post('auth/logout', [AuthController::class, 'logout']);
    
    // ─── Gestión de Inventario y Suministros ───
    Route::apiResource('proveedores', ProveedorController::class);
    Route::apiResource('suministros', SuministroController::class);
    Route::apiResource('entradas-suministro', EntradaSuministroController::class)->only(['index', 'store', 'destroy']);
    Route::apiResource('salidas-suministro', SalidaSuministroController::class)->only(['index', 'store', 'destroy']);
    Route::apiResource('empaques', EmpaqueController::class);
    Route::apiResource('unidades-medida', UnidadMedidaController::class);
    Route::apiResource('categorias', CategoriaController::class);
    Route::apiResource('productos',  ProductoController::class);
    Route::post('productos/{id}/entrada', [ProductoController::class, 'registrarEntrada']);
    Route::post('productos/{id}/salida',  [ProductoController::class, 'registrarSalida']);
    Route::apiResource('clientes', ClienteController::class);
    Route::apiResource('ventas', VentaController::class);
    Route::post('ventas/{id}/confirmar', [VentaController::class, 'confirmar']);

    // Solo admin gestiona usuarios y roles
    Route::middleware('admin')->group(function () {
        Route::apiResource('usuarios', UsuarioController::class)->except(['show', 'index']);
        Route::apiResource('roles',    RolController::class)->except(['show']);
    });

    // Listar usuarios — accesible para quien tenga el módulo activado
    Route::get('usuarios', [UsuarioController::class, 'index']);
});
