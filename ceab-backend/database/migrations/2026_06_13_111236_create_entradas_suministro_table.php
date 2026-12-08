<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('entradas_suministro', function (Blueprint $table) {
            $table->id();
            $table->foreignId('suministro_id')                          // Suministro que ingresa
                  ->constrained('suministros')
                  ->restrictOnDelete();                                   // Si se elimina el suministro, se eliminan sus entradas
            $table->foreignId('proveedor_id')                           // Proveedor de esta compra específica
                  ->nullable()
                  ->constrained('proveedores')
                  ->nullOnDelete();
            $table->decimal('cantidad', 10, 2);                         // Cantidad que ingresó
            $table->decimal('precio_unitario', 10, 2)->default(0);      // Precio pagado por unidad en EUR
            $table->decimal('costo_total', 10, 2)->default(0);          // cantidad * precio_unitario (calculado)
            $table->date('fecha_compra');                                // Fecha en que se realizó la compra
            $table->date('fecha_vencimiento')->nullable();               // Fecha de vencimiento del producto
            $table->text('observaciones')->nullable();                   // Notas adicionales
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('entradas_suministro');
    }
};