<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salidas_suministro', function (Blueprint $table) {
            $table->id();
            $table->foreignId('suministro_id')                          // Suministro que sale
                  ->constrained('suministros')
                  ->restrictOnDelete();                                 // Bloquea el borrado del suministro si tiene salidas registradas
            $table->decimal('cantidad', 10, 2);                         // Cantidad que sale del stock
            $table->string('motivo', 100);                              // Motivo de la salida (ej: produccion, merma, devolucion)
            $table->decimal('monto_devuelto', 10, 2)->default(0.00);    // Por consistencia con los casts, mejor inicializar en 0.00
            $table->date('fecha_salida');                               // Fecha en que salió el stock
            $table->text('observaciones')->nullable();                   // Notas adicionales
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salidas_suministro');
    }
};