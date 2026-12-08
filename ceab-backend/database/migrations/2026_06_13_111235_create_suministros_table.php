<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suministros', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 100);                          // Nombre del suministro
            $table->text('descripcion')->nullable();                 // Descripción opcional
            $table->foreignId('proveedor_id')                       // Proveedor principal
                  ->nullable()
                  ->constrained('proveedores')
                  ->nullOnDelete();                                  // Si se elimina el proveedor, queda null
            $table->foreignId('empaque_id')                         // Tipo de empaque
                  ->nullable()
                  ->constrained('empaques')
                  ->nullOnDelete();
            $table->foreignId('unidad_medida_id')                   // Unidad de medida
                  ->nullable()
                  ->constrained('unidades_medida')
                  ->nullOnDelete();
            $table->decimal('stock_actual', 10, 2)->default(0);     // Stock disponible actual
            $table->decimal('stock_minimo', 10, 2)->default(0);     // Alerta cuando baje de este valor
            $table->decimal('precio_unitario', 10, 2)->default(0);  // Precio por unidad en EUR
            $table->string('imagen_url', 500)->nullable();           // URL de imagen referencial
            $table->boolean('estado')->default(true);               // Activo/Inactivo
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suministros');
    }
};