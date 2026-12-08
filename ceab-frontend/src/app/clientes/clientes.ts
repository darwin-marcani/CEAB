import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

// Angular Material
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

// Servicio
import { ClientesService, Cliente, ClientePayload } from '../core/clientes.service';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './clientes.html',
  styleUrl: './clientes.css',
})
export class Clientes implements OnInit {
  // ─── Colección ────────────────────────────────────────────────────────────
  clientes: Cliente[] = [];

  // ─── Estado ───────────────────────────────────────────────────────────────
  editando = false;
  clienteIdEditando: number | null = null;

  mensaje = '';
  error = '';
  cargando = false;
  cargandoDatos = false;

  nuevoCliente: ClientePayload = this.payloadClienteVacio();

  constructor(
    private clientesService: ClientesService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarClientes();
  }

  // ─── Carga ────────────────────────────────────────────────────────────────
  cargarClientes(): void {
    this.cargandoDatos = true;
    this.limpiarMensajes();

    this.clientesService.listar()
      .pipe(finalize(() => { this.cargandoDatos = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.clientes = res;
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────
  crearCliente(): void {
    const err = this.validarCliente();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.clientesService.crear(this.prepararPayloadCliente())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.clientes = [...this.clientes, res.cliente].sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.reiniciarFormularioCliente();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  actualizarCliente(): void {
    const err = this.validarCliente();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.clientesService.actualizar(this.clienteIdEditando!, this.prepararPayloadCliente())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.clientes = this.clientes
            .map(c => c.id === this.clienteIdEditando ? res.cliente : c)
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.cancelarEdicion();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  eliminarCliente(cliente: Cliente): void {
    if (!confirm(`¿Eliminar el cliente "${cliente.nombre}"?`)) return;

    this.cargando = true;
    this.limpiarMensajes();

    this.clientesService.eliminar(cliente.id)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.clientes = this.clientes.filter(c => c.id !== cliente.id);
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  seleccionarCliente(cliente: Cliente): void {
    this.editando = true;
    this.clienteIdEditando = cliente.id;
    this.limpiarMensajes();

    this.nuevoCliente = {
      nombre:          cliente.nombre,
      tipo_cliente:    cliente.tipo_cliente,
      nombre_negocio:  cliente.nombre_negocio ?? '',
      telefono:        cliente.telefono ?? '',
      email:           cliente.email ?? '',
      direccion:       cliente.direccion ?? '',
      nit_ci:          cliente.nit_ci ?? '',
      estado:          cliente.estado === true || (cliente.estado as any) === 1,
    };

    this.cdr.detectChanges();
  }

  cancelarEdicion(): void {
    this.editando = false;
    this.clienteIdEditando = null;
    this.limpiarMensajes();
    this.reiniciarFormularioCliente();
    this.cdr.detectChanges();
  }

  // ─── Helpers privados ─────────────────────────────────────────────────────
  private reiniciarFormularioCliente(): void {
    this.nuevoCliente = this.payloadClienteVacio();
  }

  private payloadClienteVacio(): ClientePayload {
    return {
      nombre:         '',
      tipo_cliente:   'particular',
      nombre_negocio: '',
      telefono:       '',
      email:          '',
      direccion:      '',
      nit_ci:         '',
      estado:         true,
    };
  }

  private limpiarMensajes(): void {
    this.mensaje = '';
    this.error = '';
  }

  private validarCliente(): string {
    if (!this.nuevoCliente.nombre.trim()) return 'El nombre del cliente es obligatorio.';
    if (this.nuevoCliente.nombre.trim().length > 100) return 'El nombre no puede superar los 100 caracteres.';
    if (this.nuevoCliente.tipo_cliente === 'negocio' && !this.nuevoCliente.nombre_negocio?.trim()) {
      return 'El nombre del negocio es obligatorio para clientes tipo negocio.';
    }
    if (this.nuevoCliente.email && !/^\S+@\S+\.\S+$/.test(this.nuevoCliente.email)) {
      return 'El correo electrónico no es válido.';
    }
    return '';
  }

  private prepararPayloadCliente(): ClientePayload {
    return {
      nombre:         this.nuevoCliente.nombre.trim(),
      tipo_cliente:   this.nuevoCliente.tipo_cliente,
      nombre_negocio: this.nuevoCliente.tipo_cliente === 'negocio' ? (this.nuevoCliente.nombre_negocio?.trim() || null) : null,
      telefono:       this.nuevoCliente.telefono?.trim() || null,
      email:          this.nuevoCliente.email?.trim() || null,
      direccion:      this.nuevoCliente.direccion?.trim() || null,
      nit_ci:         this.nuevoCliente.nit_ci?.trim() || null,
      estado:         this.nuevoCliente.estado,
    };
  }

  private mostrarError(error: HttpErrorResponse): void {
    const errores = error.error?.errors;
    if (errores) {
      this.error = Object.values(errores).flat().join(' ');
      return;
    }
    this.error = error.error?.mensaje || 'No se pudo completar la acción.';
  }
}