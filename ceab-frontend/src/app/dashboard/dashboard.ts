import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

// Imports de Angular Material para el dashboard
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService, UsuarioAutenticado } from '../core/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    // Módulos de Material para el diseño del dashboard
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    // RouterModule para los routerLink del menú
    RouterModule,
    CommonModule,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {

  // Controla si el menú lateral está abierto o cerrado
  menuAbierto: boolean = true;
  usuario: UsuarioAutenticado | null = null;
  reportesAbierto: boolean = false;

  // Router para navegar entre pantallas
  constructor(
    private router: Router,
    private authService: AuthService,
  ) {
    this.usuario = this.authService.obtenerUsuario();
  }

  // Abre o cierra el menú lateral
  toggleMenu() {
    this.menuAbierto = !this.menuAbierto;
  }

// Cierra sesión - limpia localStorage y regresa al login
cerrarSesion() {
  this.authService.logout().subscribe({
    next: () => this.finalizarSesion(),
    error: () => this.finalizarSesion(),
  });
}

private finalizarSesion() {
  this.authService.cerrarSesionLocal();
  this.router.navigate(['/login']);
}
toggleReportes() {
  this.reportesAbierto = !this.reportesAbierto;
}
cerrarReportes() {
  this.reportesAbierto = false;
}
}
