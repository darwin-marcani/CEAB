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

// Service e interfaces propias del módulo
import { ProveedoresService, Proveedor, ProveedorPayload } from '../core/proveedores.service';

@Component({
  selector: 'app-proveedores',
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
  templateUrl: './proveedores.html',
  styleUrl: './proveedores.css',
})
export class Proveedores implements OnInit {
  // ─── Lista de proveedores cargados desde el backend ───────────────────────
  proveedores: Proveedor[] = [];

  // ─── Estado del formulario (crear o editar) ───────────────────────────────
  editando = false;
  proveedorIdEditando: number | null = null;

  // ─── Mensajes de feedback al usuario ──────────────────────────────────────
  mensaje = '';
  error = '';

  // ─── Flags de carga ───────────────────────────────────────────────────────
  cargando = false;
  cargandoDatos = false;

  // ─── Modelo del formulario ────────────────────────────────────────────────
  nuevoProveedor: ProveedorPayload = {
    nombre: '',
    contacto: '',
    telefono: '',
    correo: '',
    direccion: '',
    descripcion_suministros: '',
    estado: true,
  };

  constructor(
    private proveedoresService: ProveedoresService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarProveedores();
  }

  // ─── Carga inicial de proveedores ─────────────────────────────────────────
  cargarProveedores(): void {
    this.cargandoDatos = true;

    this.proveedoresService
      .listar()
      .pipe(
        finalize(() => {
          this.cargandoDatos = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (data) => {
          this.proveedores = data;
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Crear proveedor ──────────────────────────────────────────────────────
  crearProveedor(): void {
    const errorValidacion = this.validarProveedor();
    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.proveedoresService
      .crear(this.prepararPayload())
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          // Agrega el nuevo proveedor a la lista y reordena
          this.proveedores = [...this.proveedores, response.proveedor].sort((a, b) =>
            a.nombre.localeCompare(b.nombre),
          );
          this.reiniciarFormulario();
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Actualizar proveedor ─────────────────────────────────────────────────
  actualizarProveedor(): void {
    const errorValidacion = this.validarProveedor();
    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.proveedoresService
      .actualizar(this.proveedorIdEditando!, this.prepararPayload())
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          // Reemplaza el proveedor editado en la lista
          this.proveedores = this.proveedores
            .map((p) => (p.id === this.proveedorIdEditando ? response.proveedor : p))
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.cancelarEdicion();
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Eliminar proveedor ───────────────────────────────────────────────────
  eliminarProveedor(proveedor: Proveedor): void {
    if (!confirm(`¿Eliminar el proveedor "${proveedor.nombre}"?`)) return;



    this.cargando = true;
    this.limpiarMensajes();

    this.proveedoresService
      .eliminar(proveedor.id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          // Elimina el proveedor de la lista local sin recargar
          this.proveedores = this.proveedores.filter((p) => p.id !== proveedor.id);
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }
  seleccionarProveedor(proveedor: Proveedor): void {
    this.editando = true;
    this.proveedorIdEditando = proveedor.id;
    this.limpiarMensajes();

    // Forzamos cast a booleano real — MySQL devuelve 1/0, no true/false
    this.nuevoProveedor = {
      nombre: proveedor.nombre,
      contacto: proveedor.contacto ?? '',
      telefono: proveedor.telefono ?? '',
      correo: proveedor.correo ?? '',
      direccion: proveedor.direccion ?? '',
      descripcion_suministros: proveedor.descripcion_suministros ?? '',
      estado: proveedor.estado === true || (proveedor.estado as any) === 1,
    };

    this.cdr.detectChanges();
  }

  // ─── Cancelar edición y limpiar formulario ────────────────────────────────
  cancelarEdicion(): void {
    this.editando = false;
    this.proveedorIdEditando = null;
    this.limpiarMensajes();
    this.reiniciarFormulario();
    this.cdr.detectChanges();
  }

  // ─── Helpers privados ─────────────────────────────────────────────────────

  /** Limpia el formulario a valores iniciales */
  private reiniciarFormulario(): void {
    this.nuevoProveedor = {
      nombre: '',
      contacto: '',
      telefono: '',
      correo: '',
      direccion: '',
      descripcion_suministros: '',
      estado: true,
    };
  }

  /** Limpia mensajes de éxito y error */
  private limpiarMensajes(): void {
    this.mensaje = '';
    this.error = '';
  }

  /** Validaciones frontend antes de enviar al backend */
  private validarProveedor(): string {
    if (!this.nuevoProveedor.nombre.trim()) {
      return 'El nombre del proveedor es obligatorio.';
    }

    if (this.nuevoProveedor.nombre.trim().length > 100) {
      return 'El nombre no puede superar 100 caracteres.';
    }

    if (
      this.nuevoProveedor.correo &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.nuevoProveedor.correo.trim())
    ) {
      return 'El correo no tiene un formato válido.';
    }

    if (this.nuevoProveedor.telefono && !/^[0-9+ \-]+$/.test(this.nuevoProveedor.telefono.trim())) {
      return 'El teléfono solo puede tener números, espacios, + o guion medio.';
    }

    return '';
  }

  /** Prepara el payload limpiando espacios antes de enviar */
  private prepararPayload(): ProveedorPayload {
    return {
      nombre: this.nuevoProveedor.nombre.trim(),
      contacto: this.nuevoProveedor.contacto?.trim(),
      telefono: this.nuevoProveedor.telefono?.trim(),
      correo: this.nuevoProveedor.correo?.trim(),
      direccion: this.nuevoProveedor.direccion?.trim(),
      descripcion_suministros: this.nuevoProveedor.descripcion_suministros?.trim(),
      estado: this.nuevoProveedor.estado,
    };
  }

  /** Extrae el mensaje de error del backend o muestra uno genérico */
  private mostrarError(error: HttpErrorResponse): void {
    const errores = error.error?.errors;
    if (errores) {
      this.error = Object.values(errores).flat().join(' ');
      return;
    }
    this.error = error.error?.mensaje || 'No se pudo completar la acción.';
  }
}
