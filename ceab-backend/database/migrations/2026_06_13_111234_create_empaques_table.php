<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('empaques', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 50)->unique(); // Ej: bolsa, costal, maple, canasta
            $table->string('descripcion', 150)->nullable();
            $table->boolean('estado')->default(true);
            $table->timestamps();
        });

        // Empaques más comunes en una panadería
        DB::table('empaques')->insert([
            ['nombre' => 'Bolsa',    'descripcion' => 'Bolsa plástica o de papel',   'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Costal',   'descripcion' => 'Saco grande de tela o yute',  'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Maple',    'descripcion' => 'Bandeja para huevos',          'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Canasta',  'descripcion' => 'Canasta de mimbre o plástico', 'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Caja',     'descripcion' => 'Caja de cartón o madera',      'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Bidón',    'descripcion' => 'Recipiente para líquidos',     'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Unidad',   'descripcion' => 'Pieza suelta sin empaque',     'estado' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('empaques');
    }
};