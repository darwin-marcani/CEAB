<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Usuario;
use App\Models\Rol;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Crear rol Admin si no existe
        $rolAdmin = Rol::firstOrCreate(
            ['nombre' => 'admin'],
            [
                'descripcion' => 'Administrador del sistema con acceso total',
                'estado' => true,
            ]
        );

        // 2. Crear usuario admin si no existe
        Usuario::firstOrCreate(
            ['usuario' => 'admin'],
            [
                'password' => Hash::make(env('SEED_ADMIN_PASSWORD', 'cambiar-esta-clave')),
                'rol' => 'admin',
                'nombre_completo' => 'Administrador CEAB',
                'dni' => 'ADMIN-001',
                'estado' => true,
                'ultimo_login' => null,
            ]
        );

        // Usuario de prueba opcional (comentado)
        // User::factory()->create([
        //     'name' => 'Test User',
        //     'email' => 'test@example.com',
        // ]);
    }
}
