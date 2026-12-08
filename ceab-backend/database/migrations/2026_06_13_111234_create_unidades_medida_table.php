<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('unidades_medida', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 50)->unique();     // Ej: Kilogramo, Litro
            $table->string('abreviatura', 10)->unique(); // Ej: kg, L, ml
            $table->string('descripcion', 150)->nullable();
            $table->boolean('estado')->default(true);
            $table->timestamps();
        });

        // Unidades más comunes en una panadería
        DB::table('unidades_medida')->insert([
            ['nombre' => 'Kilogramo',  'abreviatura' => 'kg',  'descripcion' => 'Peso en kilogramos',   'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Gramo',      'abreviatura' => 'g',   'descripcion' => 'Peso en gramos',       'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Litro',      'abreviatura' => 'L',   'descripcion' => 'Volumen en litros',    'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Mililitro',  'abreviatura' => 'ml',  'descripcion' => 'Volumen en mililitros','estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Unidad',     'abreviatura' => 'ud',  'descripcion' => 'Pieza o unidad suelta','estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Docena',     'abreviatura' => 'doc', 'descripcion' => '12 unidades',          'estado' => true, 'created_at' => now(), 'updated_at' => now()],
            ['nombre' => 'Centilitro', 'abreviatura' => 'cl',  'descripcion' => 'Volumen en centilitros','estado' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('unidades_medida');
    }
};