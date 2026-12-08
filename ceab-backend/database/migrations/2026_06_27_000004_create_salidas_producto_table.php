<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salidas_producto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('producto_id')                        // Producto que sale
                  ->constrained('productos')
                  ->restrictOnDelete();                              // Bloquea borrar producto si tiene salidas
            $table->decimal('cantidad', 10, 2);                     // Cantidad que sale del stock
            $table->string('motivo', 100);                          // venta, merma, devolucion
            $table->date('fecha_salida');                           // Fecha en que salió el stock
            $table->text('observaciones')->nullable();               // Notas adicionales
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salidas_producto');
    }
};
