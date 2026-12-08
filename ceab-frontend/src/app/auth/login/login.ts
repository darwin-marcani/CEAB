import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';

// Imports de Angular Material necesarios para el login
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

// Necesario para usar ngModel en los campos del formulario
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    // Módulos de Material para el diseño
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    // FormsModule para capturar lo que escribe el usuario
    FormsModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  // Variables que guardan lo que escribe el usuario
  usuario: string = '';
  password: string = '';
  cargando: boolean = false;
  mensajeError: string = '';

  // Router nos permite navegar entre pantallas
  constructor(
    private router: Router,
    private authService: AuthService,
  ) {}

  // Función que se ejecuta al hacer clic en "Iniciar Sesión"
  iniciarSesion() {
    // Validar que los campos no estén vacíos
    if (this.usuario.trim() === '' || this.password.trim() === '') {
      this.mensajeError = 'Por favor complete todos los campos';
      return;
    }

    this.cargando = true;
    this.mensajeError = '';

    this.authService.login(this.usuario, this.password).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (error: HttpErrorResponse) => {
        this.cargando = false;
        this.mensajeError = error.error?.mensaje || 'No se pudo iniciar sesión';
      },
      complete: () => {
        this.cargando = false;
      },
    });
  }
}
