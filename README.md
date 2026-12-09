# CEAB: sistema de gestión para una panadería

Aplicación web desarrollada como proyecto de grado.

## Módulos
- Inicio de sesión, usuarios y roles
- Productos y categorías
- Suministros (entradas y salidas)
- Proveedores y clientes
- Ventas
- Reportes(en desarrollo)

## Tecnologías
- **Frontend:** Angular, Angular Material
- **Backend:** Laravel (API REST), Sanctum
- **Base de datos:** MySQL

## Instalación
Requisitos: PHP, Composer, Node.js y MySQL (por ejemplo, XAMPP).

Crea una base de datos vacía llamada `ceab`.

```bash
cd ceab-backend
composer install
cp .env.example .env
php artisan key:generate
```

En `.env`, configura `DB_CONNECTION=mysql`, los datos de tu base de datos y `SEED_ADMIN_PASSWORD`.

```bash
php artisan migrate --seed
cd ../ceab-frontend
npm install
```

## Ejecución
En Windows, desde la raíz: `.\iniciar-ceab.ps1`

- API: http://127.0.0.1:8000
- Web: http://localhost:4200
