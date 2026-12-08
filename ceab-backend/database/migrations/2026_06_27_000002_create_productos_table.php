<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('productos', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 100);                          // Nombre del producto
            $table->text('descripcion')->nullable();                 // Descripción opcional
            $table->foreignId('categoria_id')                       // Categoría del producto
                  ->nullable()
                  ->constrained('categorias')
                  ->nullOnDelete();                                  // Si se elimina la categoría, queda null
            $table->foreignId('unidad_medida_id')                   // Unidad de medida (hereda a ventas)
                  ->nullable()
                  ->constrained('unidades_medida')
                  ->nullOnDelete();                                  // Si falla unidades_medida, queda null
            $table->decimal('precio_unitario', 10, 2)->default(0);  // Precio de venta por unidad en EUR
            $table->decimal('stock_actual', 10, 2)->default(0);     // Stock disponible actual
            $table->decimal('stock_minimo', 10, 2)->default(0);     // Alerta cuando baje de este valor
            $table->string('imagen_url', 500)->nullable();           // URL de imagen referencial
            $table->boolean('estado')->default(true);               // Activo/Inactivo
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('productos');
    }
};
