<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ventas', function (Blueprint $table) {
            $table->string('cliente_nombre')->nullable()->after('cliente_id');
            $table->enum('cliente_tipo_cliente', ['particular', 'negocio'])->nullable()->after('cliente_nombre');
            $table->string('cliente_nombre_negocio')->nullable()->after('cliente_tipo_cliente');
        });

        DB::table('ventas')
            ->join('clientes', 'ventas.cliente_id', '=', 'clientes.id')
            ->update([
                'ventas.cliente_nombre' => DB::raw('clientes.nombre'),
                'ventas.cliente_tipo_cliente' => DB::raw('clientes.tipo_cliente'),
                'ventas.cliente_nombre_negocio' => DB::raw('clientes.nombre_negocio'),
            ]);
    }

    public function down(): void
    {
        Schema::table('ventas', function (Blueprint $table) {
            $table->dropColumn(['cliente_nombre', 'cliente_tipo_cliente', 'cliente_nombre_negocio']);
        });
    }
};
