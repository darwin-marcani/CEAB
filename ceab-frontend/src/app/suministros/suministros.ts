import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';

// Angular Material
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

// Servicios propios del ecosistema
import {
  EntradaSuministroPayload,
  SalidaSuministroPayload,
  SuministrosService,
  Suministro,
  SuministroPayload,
} from '../core/suministros.service';
import { ProveedoresService, Proveedor } from '../core/proveedores.service';
import { EmpaquessService, Empaque } from '../core/empaques.service';
import { UnidadesMedidaService, UnidadMedida } from '../core/unidades-medida.service';

@Component({
  selector: 'app-suministros',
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
  templateUrl: './suministros.html',
  styleUrl: './suministros.css',
})
export class Suministros implements OnInit {
  // ─── Colecciones de datos reales del sistema ───────────────────────────────
  suministros: Suministro[] = [];
  proveedores: Proveedor[] = [];
  empaques: Empaque[] = [];
  unidadesMedida: UnidadMedida[] = [];

  // ─── Estado del formulario ────────────────────────────────────────────────
  editando = false;
  suministroIdEditando: number | null = null;
  tipoMovimiento: 'entrada' | 'salida' | null = null;
  suministroMovimiento: Suministro | null = null;

  mensaje = '';
  error = '';
  cargando = false;
  cargandoDatos = false;

  nuevoSuministro: SuministroPayload = {
    nombre: '',
    descripcion: '',
    proveedor_id: null,
    empaque_id: null,
    unidad_medida_id: null,
    stock_actual: 0,
    stock_minimo: 0,
    precio_unitario: 0,
    imagen_url: '',
    estado: true,
  };

  nuevaEntrada: EntradaSuministroPayload = {
    suministro_id: 0,
    proveedor_id: null,
    cantidad: 0,
    precio_unitario: 0,
    fecha_compra: this.fechaActual(),
    fecha_vencimiento: null,
    observaciones: '',
  };

  nuevaSalida: SalidaSuministroPayload = {
    suministro_id: 0,
    cantidad: 0,
    motivo: 'produccion',
    monto_devuelto: 0,
    fecha_salida: this.fechaActual(),
    observaciones: '',
  };

  constructor(
    private suministrosService: SuministrosService,
    private proveedoresService: ProveedoresService,
    private empaquesService: EmpaquessService,
    private unidadesService: UnidadesMedidaService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarTodoElecosistema();
  }

  // ─── Carga concurrente paralela mediante forkJoin ─────────────────────────
  cargarTodoElecosistema(): void {
    this.cargandoDatos = true;
    this.limpiarMensajes();

    forkJoin({
      suministros: this.suministrosService.listar(),
      proveedores: this.proveedoresService.listar(),
      empaques: this.empaquesService.listar(),
      unidades: this.unidadesService.listar()
    })
    .pipe(
      finalize(() => {
        this.cargandoDatos = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({
      next: (res) => {
        this.suministros = res.suministros;
        // Filtramos solo los elementos activos para poblar los selectores del formulario
        this.proveedores = res.proveedores.filter(p => p.estado === true || (p as any).estado === 1);
        this.empaques = res.empaques.filter(e => e.estado === true || (e as any).estado === 1);
        this.unidadesMedida = res.unidades.filter(u => u.estado === true || (u as any).estado === 1);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mostrarError(err);
        this.cdr.detectChanges();
      }
    });
  }

  crearSuministro(): void {
    const errorValidacion = this.validarSuministro();
    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.suministrosService.crear(this.prepararPayload())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.suministros = [...this.suministros, response.suministro].sort((a, b) =>
            a.nombre.localeCompare(b.nombre)
          );
          this.reiniciarFormulario();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  actualizarSuministro(): void {
    const errorValidacion = this.validarSuministro();
    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.suministrosService.actualizar(this.suministroIdEditando!, this.prepararPayload())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.suministros = this.suministros
            .map((s) => (s.id === this.suministroIdEditando ? response.suministro : s))
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.cancelarEdicion();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  eliminarSuministro(suministro: Suministro): void {
    if (!confirm(`¿Eliminar el suministro "${suministro.nombre}"?`)) return;

    this.cargando = true;
    this.limpiarMensajes();

    this.suministrosService.eliminar(suministro.id)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.cargarTodoElecosistema();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  abrirMovimiento(tipo: 'entrada' | 'salida', suministro: Suministro): void {
    this.tipoMovimiento = tipo;
    this.suministroMovimiento = suministro;
    this.limpiarMensajes();

    if (tipo === 'entrada') {
      this.nuevaEntrada = {
        suministro_id: suministro.id,
        proveedor_id: suministro.proveedor_id ?? null,
        cantidad: 0,
        precio_unitario: suministro.precio_unitario ?? 0,
        fecha_compra: this.fechaActual(),
        fecha_vencimiento: null,
        observaciones: '',
      };
    } else {
      this.nuevaSalida = {
        suministro_id: suministro.id,
        cantidad: 0,
        motivo: 'produccion',
        monto_devuelto: 0,
        fecha_salida: this.fechaActual(),
        observaciones: '',
      };
    }

    this.cdr.detectChanges();
  }

  cancelarMovimiento(): void {
    this.tipoMovimiento = null;
    this.suministroMovimiento = null;
    this.limpiarMensajes();
    this.cdr.detectChanges();
  }

  registrarEntrada(): void {
    const errorValidacion = this.validarEntrada();
    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.suministrosService.registrarEntrada(this.prepararEntrada())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.cancelarMovimiento();
          this.cargarTodoElecosistema();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  registrarSalida(): void {
    const errorValidacion = this.validarSalida();
    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.suministrosService.registrarSalida(this.prepararSalida())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.cancelarMovimiento();
          this.cargarTodoElecosistema();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  seleccionarSuministro(suministro: Suministro): void {
    this.editando = true;
    this.suministroIdEditando = suministro.id;
    this.limpiarMensajes();

    this.nuevoSuministro = {
      nombre: suministro.nombre,
      descripcion: suministro.descripcion ?? '',
      proveedor_id: suministro.proveedor_id ?? null,
      empaque_id: suministro.empaque_id ?? null,
      unidad_medida_id: suministro.unidad_medida_id ?? null,
      stock_actual: suministro.stock_actual,
      stock_minimo: suministro.stock_minimo,
      precio_unitario: suministro.precio_unitario,
      imagen_url: suministro.imagen_url ?? '',
      estado: suministro.estado === true || (suministro.estado as any) === 1,
    };

    this.cdr.detectChanges();
  }

  cancelarEdicion(): void {
    this.editando = false;
    this.suministroIdEditando = null;
    this.limpiarMensajes();
    this.reiniciarFormulario();
    this.cdr.detectChanges();
  }

  private reiniciarFormulario(): void {
    this.nuevoSuministro = {
      nombre: '',
      descripcion: '',
      proveedor_id: null,
      empaque_id: null,
      unidad_medida_id: null,
      stock_actual: 0,
      stock_minimo: 0,
      precio_unitario: 0,
      imagen_url: '',
      estado: true,
    };
  }

  private limpiarMensajes(): void {
    this.mensaje = '';
    this.error = '';
  }

  private validarSuministro(): string {
    if (!this.nuevoSuministro.nombre.trim()) return 'El nombre del suministro es obligatorio.';
    if (this.nuevoSuministro.nombre.trim().length > 100) return 'El nombre no puede superar los 100 caracteres.';
    if (this.nuevoSuministro.stock_actual! < 0) return 'El stock actual no puede ser negativo.';
    if (this.nuevoSuministro.stock_minimo! < 0) return 'El stock mínimo no puede ser negativo.';
    if (this.nuevoSuministro.precio_unitario! < 0) return 'El precio unitario no puede ser negativo.';
    return '';
  }

  private validarEntrada(): string {
    if (!this.suministroMovimiento) return 'Seleccione un suministro.';
    if (!this.nuevaEntrada.cantidad || this.nuevaEntrada.cantidad <= 0) return 'La cantidad de entrada debe ser mayor a 0.';
    if ((this.nuevaEntrada.precio_unitario ?? 0) < 0) return 'El precio unitario no puede ser negativo.';
    if (!this.nuevaEntrada.fecha_compra) return 'La fecha de compra es obligatoria.';
    if (this.nuevaEntrada.fecha_vencimiento && this.nuevaEntrada.fecha_vencimiento < this.nuevaEntrada.fecha_compra) {
      return 'La fecha de vencimiento no puede ser anterior a la compra.';
    }
    return '';
  }

  private validarSalida(): string {
    if (!this.suministroMovimiento) return 'Seleccione un suministro.';
    if (!this.nuevaSalida.cantidad || this.nuevaSalida.cantidad <= 0) return 'La cantidad de salida debe ser mayor a 0.';
    if (this.nuevaSalida.cantidad > this.suministroMovimiento.stock_actual) return 'La salida no puede superar el stock actual.';
    if ((this.nuevaSalida.monto_devuelto ?? 0) < 0) return 'El monto devuelto no puede ser negativo.';
    if (!this.nuevaSalida.fecha_salida) return 'La fecha de salida es obligatoria.';
    return '';
  }

  private prepararPayload(): SuministroPayload {
    const payload: SuministroPayload = {
      nombre: this.nuevoSuministro.nombre.trim(),
      descripcion: this.nuevoSuministro.descripcion?.trim() || null,
      proveedor_id: this.nuevoSuministro.proveedor_id,
      empaque_id: this.nuevoSuministro.empaque_id,
      unidad_medida_id: this.nuevoSuministro.unidad_medida_id,
      stock_actual: this.nuevoSuministro.stock_actual ?? 0,
      stock_minimo: this.nuevoSuministro.stock_minimo ?? 0,
      precio_unitario: this.nuevoSuministro.precio_unitario ?? 0,
      imagen_url: this.nuevoSuministro.imagen_url?.trim() || null,
      estado: this.nuevoSuministro.estado,
    };

    if (this.editando) {
      delete (payload as Partial<SuministroPayload>).stock_actual;
    }

    return payload;
  }

  private prepararEntrada(): EntradaSuministroPayload {
    return {
      ...this.nuevaEntrada,
      precio_unitario: this.nuevaEntrada.precio_unitario ?? 0,
      fecha_vencimiento: this.nuevaEntrada.fecha_vencimiento || null,
      observaciones: this.nuevaEntrada.observaciones?.trim() || null,
    };
  }

  private prepararSalida(): SalidaSuministroPayload {
    return {
      ...this.nuevaSalida,
      monto_devuelto: this.nuevaSalida.monto_devuelto ?? 0,
      observaciones: this.nuevaSalida.observaciones?.trim() || null,
    };
  }

  private fechaActual(): string {
    return new Date().toISOString().slice(0, 10);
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
