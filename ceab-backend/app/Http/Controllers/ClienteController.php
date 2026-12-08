<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Venta;
use Illuminate\Http\Request;
use Illuminate\Database\QueryException;

class ClienteController extends Controller
{
    /**
     * Lista todos los clientes.
     * GET /api/clientes
     */
    public function index()
    {
        $clientes = Cliente::orderBy('nombre')->get();

        return response()->json($clientes);
    }

    /**
     * Muestra un cliente.
     * GET /api/clientes/{id}
     */
    public function show($id)
    {
        $cliente = Cliente::findOrFail($id);

        return response()->json($cliente);
    }

    /**
     * Crea un nuevo cliente.
     * POST /api/clientes
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre'         => 'required|string|max:100',
            'tipo_cliente'   => 'required|in:particular,negocio',
            'nombre_negocio' => 'nullable|required_if:tipo_cliente,negocio|string|max:100',
            'telefono'       => 'nullable|string|max:20',
            'email'          => 'nullable|email|max:100',
            'direccion'      => 'nullable|string|max:200',
            'nit_ci'         => 'nullable|string|max:20',
            'estado'         => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $cliente = Cliente::create($datos);

        return response()->json([
            'mensaje' => 'Cliente creado correctamente.',
            'cliente' => $cliente,
        ], 201);
    }

    /**
     * Actualiza un cliente existente.
     * PUT /api/clientes/{id}
     */
    public function update(Request $request, $id)
    {
        $cliente = Cliente::findOrFail($id);

        $datos = $request->validate([
            'nombre'         => 'required|string|max:100',
            'tipo_cliente'   => 'required|in:particular,negocio',
            'nombre_negocio' => 'nullable|required_if:tipo_cliente,negocio|string|max:100',
            'telefono'       => 'nullable|string|max:20',
            'email'          => 'nullable|email|max:100',
            'direccion'      => 'nullable|string|max:200',
            'nit_ci'         => 'nullable|string|max:20',
            'estado'         => 'nullable|boolean',
        ]);

        $datos['estado'] = filter_var($request->input('estado', true), FILTER_VALIDATE_BOOLEAN);

        $cliente->update($datos);

        return response()->json([
            'mensaje' => 'Cliente actualizado correctamente.',
            'cliente' => $cliente,
        ]);
    }

    /**
     * Elimina un cliente.
     * DELETE /api/clientes/{id}
     */
    public function destroy($id)
    {
        $cliente = Cliente::findOrFail($id);

        try {
            Venta::where('cliente_id', $cliente->id)->update(['cliente_id' => null]);
            $cliente->delete();
        } catch (QueryException $e) {
            return response()->json([
                'mensaje' => 'No se pudo eliminar el cliente. Si tiene ventas asociadas, esos registros se mantendrán sin cliente.',
            ], 409);
        }

        return response()->json([
            'mensaje' => 'Cliente eliminado correctamente.',
        ]);
    }
}