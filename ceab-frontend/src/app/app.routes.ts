import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Dashboard } from './dashboard/dashboard';
import { Bienvenida } from './dashboard/bienvenida/bienvenida';
import { authGuard } from './core/auth-guard';
import { Usuarios } from './usuarios/usuarios';
import { Proveedores } from './proveedores/proveedores'; // Nuevo módulo de proveedores
import { Suministros } from './suministros/suministros'; // Nuevo módulo de suministros
import { Productos } from './productos/productos';
import { Clientes } from './clientes/clientes'; // Nuevo módulo de clientes
import { Ventas } from './ventas/ventas'; // Nuevo módulo de ventas
import { ReportesVentas } from './reportes/reportes-ventas';

export const routes: Routes = [
  // Ruta por defecto - redirige al login
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // Ruta del login
  { path: 'login', component: Login },

  // Ruta del dashboard - protegida por authGuard
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard], children: [
    { path: '', component: Bienvenida },
    { path: 'usuarios', component: Usuarios },
    { path: 'proveedores', component: Proveedores }, // Ruta del módulo de proveedores
    { path: 'suministros', component: Suministros }, // Ruta del módulo de suministros
    { path: 'productos', component: Productos },
    { path: 'clientes', component: Clientes }, // Ruta del módulo de clientes
    { path: 'ventas', component: Ventas }, // Ruta del módulo de ventas
    { path: 'reportes/ventas', component: ReportesVentas },
  ]},
];