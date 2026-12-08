<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('entradas_producto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('producto_id')                        // Producto que ingresa
                  ->constrained('productos')
                  ->restrictOnDelete();                              // Bloquea borrar producto si tiene entradas
            $table->decimal('cantidad', 10, 2);                     // Cantidad producida que ingresó
            $table->decimal('costo_produccion', 10, 2)->default(0); // Costo estimado de producción
            $table->date('fecha_produccion');                        // Fecha en que se produjo
            $table->date('fecha_vencimiento')->nullable();           // Fecha de vencimiento del lote
            $table->text('observaciones')->nullable();               // Notas adicionales
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('entradas_producto');
    }
};
