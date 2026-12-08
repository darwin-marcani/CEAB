import { Component } from '@angular/core';

// Imports de Angular Material para las tarjetas de estadísticas
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-bienvenida',
  imports: [
    // Módulos necesarios para mostrar las tarjetas
    MatCardModule,
    MatIconModule,
  ],
  templateUrl: './bienvenida.html',
  styleUrl: './bienvenida.css',
})
export class Bienvenida {}