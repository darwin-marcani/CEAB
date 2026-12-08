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

// Servicios
import {
  ProductosService,
  Producto,
  ProductoPayload,
  EntradaProductoPayload,
  SalidaProductoPayload,
} from '../core/productos.service';
import { CategoriasService, Categoria } from '../core/categorias.service';
import { UnidadesMedidaService, UnidadMedida } from '../core/unidades-medida.service';

@Component({
  selector: 'app-productos',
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
  templateUrl: './productos.html',
  styleUrl: './productos.css',
})
export class Productos implements OnInit {
  // ─── Vista activa ─────────────────────────────────────────────────────────
  vistaActual: 'productos' | 'categorias' = 'productos';

  // ─── Colecciones ──────────────────────────────────────────────────────────
  productos: Producto[] = [];
  categorias: Categoria[] = [];
  unidadesMedida: UnidadMedida[] = [];

  // ─── Estado productos ─────────────────────────────────────────────────────
  editando = false;
  productoIdEditando: number | null = null;
  tipoMovimiento: 'entrada' | 'salida' | null = null;
  productoMovimiento: Producto | null = null;

  // ─── Estado categorías ────────────────────────────────────────────────────
  editandoCategoria = false;
  categoriaIdEditando: number | null = null;

  mensaje = '';
  error = '';
  cargando = false;
  cargandoDatos = false;

  nuevoProducto: ProductoPayload = this.payloadProductoVacio();

  nuevaCategoria: { nombre: string; descripcion: string; estado: boolean } = this.payloadCategoriaVacio();

  nuevaEntrada: EntradaProductoPayload = {
    producto_id: 0,
    cantidad: 0,
    costo_produccion: 0,
    fecha_produccion: this.fechaActual(),
    fecha_vencimiento: null,
    observaciones: '',
  };

  nuevaSalida: SalidaProductoPayload = {
    producto_id: 0,
    cantidad: 0,
    motivo: 'venta',
    fecha_salida: this.fechaActual(),
    observaciones: '',
  };

  constructor(
    private productosService: ProductosService,
    private categoriasService: CategoriasService,
    private unidadesService: UnidadesMedidaService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarEcosistema();
  }

  // ─── Toggle de vista ──────────────────────────────────────────────────────
  cambiarVista(vista: 'productos' | 'categorias'): void {
    this.vistaActual = vista;
    this.limpiarMensajes();
    this.cancelarEdicion();
    this.cancelarEdicionCategoria();
    this.cdr.detectChanges();
  }

  // ─── Carga concurrente ────────────────────────────────────────────────────
  cargarEcosistema(): void {
    this.cargandoDatos = true;
    this.limpiarMensajes();

    forkJoin({
      productos:  this.productosService.listar(),
      categorias: this.categoriasService.listar(),
      unidades:   this.unidadesService.listar(),
    })
    .pipe(finalize(() => { this.cargandoDatos = false; this.cdr.detectChanges(); }))
    .subscribe({
      next: (res) => {
        this.productos      = res.productos;
        this.categorias     = res.categorias;
        this.unidadesMedida = res.unidades.filter(u => u.estado === true || (u as any).estado === 1);
        this.cdr.detectChanges();
      },
      error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
    });
  }

  // ─── CRUD Productos ───────────────────────────────────────────────────────
  crearProducto(): void {
    const err = this.validarProducto();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.productosService.crear(this.prepararPayloadProducto())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.productos = [...this.productos, res.producto].sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.reiniciarFormularioProducto();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  actualizarProducto(): void {
    const err = this.validarProducto();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.productosService.actualizar(this.productoIdEditando!, this.prepararPayloadProducto())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.productos = this.productos
            .map(p => p.id === this.productoIdEditando ? res.producto : p)
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.cancelarEdicion();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  eliminarProducto(producto: Producto): void {
    if (!confirm(`¿Eliminar el producto "${producto.nombre}"?`)) return;

    this.cargando = true;
    this.limpiarMensajes();

    this.productosService.eliminar(producto.id)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.cargarEcosistema();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  seleccionarProducto(producto: Producto): void {
    this.editando = true;
    this.productoIdEditando = producto.id;
    this.limpiarMensajes();

    this.nuevoProducto = {
      nombre:           producto.nombre,
      descripcion:      producto.descripcion ?? '',
      categoria_id:     producto.categoria_id ?? null,
      unidad_medida_id: producto.unidad_medida_id ?? null,
      precio_unitario:  producto.precio_unitario,
      stock_actual:     producto.stock_actual,
      stock_minimo:     producto.stock_minimo,
      imagen_url:       producto.imagen_url ?? '',
      estado:           producto.estado === true || (producto.estado as any) === 1,
    };

    this.cdr.detectChanges();
  }

  cancelarEdicion(): void {
    this.editando = false;
    this.productoIdEditando = null;
    this.limpiarMensajes();
    this.reiniciarFormularioProducto();
    this.cdr.detectChanges();
  }

  // ─── CRUD Categorías ──────────────────────────────────────────────────────
  crearCategoria(): void {
    if (!this.nuevaCategoria.nombre.trim()) { this.error = 'El nombre de la categoría es obligatorio.'; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.categoriasService.crear(this.nuevaCategoria)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.categorias = [...this.categorias, res.categoria].sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.reiniciarFormularioCategoria();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  actualizarCategoria(): void {
    if (!this.nuevaCategoria.nombre.trim()) { this.error = 'El nombre de la categoría es obligatorio.'; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.categoriasService.actualizar(this.categoriaIdEditando!, this.nuevaCategoria)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.categorias = this.categorias
            .map(c => c.id === this.categoriaIdEditando ? res.categoria : c)
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.cancelarEdicionCategoria();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  eliminarCategoria(categoria: Categoria): void {
    if (!confirm(`¿Eliminar la categoría "${categoria.nombre}"?`)) return;

    this.cargando = true;
    this.limpiarMensajes();

    this.categoriasService.eliminar(categoria.id)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.categorias = this.categorias.filter(c => c.id !== categoria.id);
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  seleccionarCategoria(categoria: Categoria): void {
    this.editandoCategoria = true;
    this.categoriaIdEditando = categoria.id;
    this.limpiarMensajes();

    this.nuevaCategoria = {
      nombre:      categoria.nombre,
      descripcion: categoria.descripcion ?? '',
      estado:      categoria.estado === true || (categoria.estado as any) === 1,
    };

    this.cdr.detectChanges();
  }

  cancelarEdicionCategoria(): void {
    this.editandoCategoria = false;
    this.categoriaIdEditando = null;
    this.limpiarMensajes();
    this.reiniciarFormularioCategoria();
    this.cdr.detectChanges();
  }

  // ─── Movimientos de stock ─────────────────────────────────────────────────
  abrirMovimiento(tipo: 'entrada' | 'salida', producto: Producto): void {
    this.tipoMovimiento = tipo;
    this.productoMovimiento = producto;
    this.limpiarMensajes();

    if (tipo === 'entrada') {
      this.nuevaEntrada = {
        producto_id:       producto.id,
        cantidad:          0,
        costo_produccion:  0,
        fecha_produccion:  this.fechaActual(),
        fecha_vencimiento: null,
        observaciones:     '',
      };
    } else {
      this.nuevaSalida = {
        producto_id:   producto.id,
        cantidad:      0,
        motivo:        'venta',
        fecha_salida:  this.fechaActual(),
        observaciones: '',
      };
    }

    this.cdr.detectChanges();
  }

  cancelarMovimiento(): void {
    this.tipoMovimiento = null;
    this.productoMovimiento = null;
    this.limpiarMensajes();
    this.cdr.detectChanges();
  }

  registrarEntrada(): void {
    const err = this.validarEntrada();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.productosService.registrarEntrada(this.prepararEntrada())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.cancelarMovimiento();
          this.cargarEcosistema();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  registrarSalida(): void {
    const err = this.validarSalida();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    this.productosService.registrarSalida(this.prepararSalida())
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.cancelarMovimiento();
          this.cargarEcosistema();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  // ─── Helpers privados ─────────────────────────────────────────────────────
  private reiniciarFormularioProducto(): void {
    this.nuevoProducto = this.payloadProductoVacio();
  }

  private reiniciarFormularioCategoria(): void {
    this.nuevaCategoria = this.payloadCategoriaVacio();
  }

  private payloadProductoVacio(): ProductoPayload {
    return {
      nombre:           '',
      descripcion:      '',
      categoria_id:     null,
      unidad_medida_id: null,
      precio_unitario:  0,
      stock_actual:     0,
      stock_minimo:     0,
      imagen_url:       '',
      estado:           true,
    };
  }

  private payloadCategoriaVacio(): { nombre: string; descripcion: string; estado: boolean } {
    return { nombre: '', descripcion: '', estado: true };
  }

  private limpiarMensajes(): void {
    this.mensaje = '';
    this.error = '';
  }

  private validarProducto(): string {
    if (!this.nuevoProducto.nombre.trim()) return 'El nombre del producto es obligatorio.';
    if (this.nuevoProducto.nombre.trim().length > 100) return 'El nombre no puede superar los 100 caracteres.';
    if ((this.nuevoProducto.stock_actual ?? 0) < 0) return 'El stock actual no puede ser negativo.';
    if ((this.nuevoProducto.stock_minimo ?? 0) < 0) return 'El stock mínimo no puede ser negativo.';
    if ((this.nuevoProducto.precio_unitario ?? 0) < 0) return 'El precio unitario no puede ser negativo.';
    return '';
  }

  private validarEntrada(): string {
    if (!this.productoMovimiento) return 'Seleccione un producto.';
    if (!this.nuevaEntrada.cantidad || this.nuevaEntrada.cantidad <= 0) return 'La cantidad de entrada debe ser mayor a 0.';
    if (!this.nuevaEntrada.fecha_produccion) return 'La fecha de producción es obligatoria.';
    if (
      this.nuevaEntrada.fecha_vencimiento &&
      this.nuevaEntrada.fecha_vencimiento < this.nuevaEntrada.fecha_produccion
    ) return 'La fecha de vencimiento no puede ser anterior a la de producción.';
    return '';
  }

  private validarSalida(): string {
    if (!this.productoMovimiento) return 'Seleccione un producto.';
    if (!this.nuevaSalida.cantidad || this.nuevaSalida.cantidad <= 0) return 'La cantidad de salida debe ser mayor a 0.';
    if (this.nuevaSalida.cantidad > this.productoMovimiento.stock_actual) return 'La salida no puede superar el stock actual.';
    if (!this.nuevaSalida.fecha_salida) return 'La fecha de salida es obligatoria.';
    return '';
  }

  private prepararPayloadProducto(): ProductoPayload {
    const payload: ProductoPayload = {
      nombre:           this.nuevoProducto.nombre.trim(),
      descripcion:      this.nuevoProducto.descripcion?.trim() || null,
      categoria_id:     this.nuevoProducto.categoria_id,
      unidad_medida_id: this.nuevoProducto.unidad_medida_id,
      precio_unitario:  this.nuevoProducto.precio_unitario ?? 0,
      stock_actual:     this.nuevoProducto.stock_actual ?? 0,
      stock_minimo:     this.nuevoProducto.stock_minimo ?? 0,
      imagen_url:       this.nuevoProducto.imagen_url?.trim() || null,
      estado:           this.nuevoProducto.estado,
    };

    if (this.editando) {
      delete (payload as Partial<ProductoPayload>).stock_actual;
    }

    return payload;
  }

  private prepararEntrada(): EntradaProductoPayload {
    return {
      ...this.nuevaEntrada,
      costo_produccion:  this.nuevaEntrada.costo_produccion ?? 0,
      fecha_vencimiento: this.nuevaEntrada.fecha_vencimiento || null,
      observaciones:     this.nuevaEntrada.observaciones?.trim() || null,
    };
  }

  private prepararSalida(): SalidaProductoPayload {
    return {
      ...this.nuevaSalida,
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
