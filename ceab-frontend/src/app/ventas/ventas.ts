import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import { VentasService, Venta, VentaPayload, VentaItemPayload } from '../core/ventas.service';
import { ClientesService, Cliente } from '../core/clientes.service';
import { ProductosService, Producto } from '../core/productos.service';

@Component({
  selector: 'app-ventas',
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
    MatTableModule,
  ],
  templateUrl: './ventas.html',
  styleUrls: ['./ventas.css'],
})
export class Ventas implements OnInit {
  ventas: Venta[] = [];
  clientes: Cliente[] = [];
  productos: Producto[] = [];

  nuevaVenta: VentaPayload = this.payloadVentaVacia();
  nuevoItem: VentaItemPayload = this.payloadItemVacio();

  editandoVenta = false;
  ventaIdEditando: number | null = null;

  mensaje = '';
  error = '';
  cargando = false;
  cargandoDatos = false;

  constructor(
    private ventasService: VentasService,
    private clientesService: ClientesService,
    private productosService: ProductosService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  cargarDatosIniciales(): void {
    this.cargandoDatos = true;
    this.limpiarMensajes();

    forkJoin({
      ventas: this.ventasService.listar(),
      clientes: this.clientesService.listar(),
      productos: this.productosService.listar(),
    })
      .pipe(finalize(() => { this.cargandoDatos = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.ventas = res.ventas;
          this.clientes = res.clientes;
          this.productos = res.productos;
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  agregarItem(): void {
    const err = this.validarItem();
    if (err) { this.error = err; return; }

    const item: VentaItemPayload = {
      producto_id: this.nuevoItem.producto_id,
      cantidad: this.nuevoItem.cantidad,
      precio_unitario: this.nuevoItem.precio_unitario,
    };

    const existenteIndex = this.nuevaVenta.items.findIndex(i => i.producto_id === item.producto_id);

    if (existenteIndex >= 0) {
      this.nuevaVenta.items = this.nuevaVenta.items.map((i, index) => {
        if (index !== existenteIndex) return i;
        return {
          producto_id: i.producto_id,
          cantidad: i.cantidad + item.cantidad,
          precio_unitario: item.precio_unitario,
        };
      });
    } else {
      this.nuevaVenta.items = [...this.nuevaVenta.items, item];
    }

    this.nuevoItem = this.payloadItemVacio();
    this.limpiarMensajes();
    this.cdr.detectChanges();
  }

  quitarItem(index: number): void {
    this.nuevaVenta.items = this.nuevaVenta.items.filter((_, i) => i !== index);
    this.cdr.detectChanges();
  }

  crearVenta(): void {
    const err = this.validarVenta();
    if (err) { this.error = err; return; }

    this.cargando = true;
    this.limpiarMensajes();

    const request$ = this.editandoVenta && this.ventaIdEditando
      ? this.ventasService.actualizar(this.ventaIdEditando, this.nuevaVenta)
      : this.ventasService.crear(this.nuevaVenta);

    request$
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.refrescarProductos();

          if (this.editandoVenta && this.ventaIdEditando) {
            this.ventas = this.ventas.map(v => v.id === this.ventaIdEditando ? res.venta : v);
            this.cancelarEdicionVenta();
          } else {
            this.ventas = [res.venta, ...this.ventas];
            this.nuevaVenta = this.payloadVentaVacia();
          }
          this.nuevoItem = this.payloadItemVacio();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  confirmarVenta(venta: Venta): void {
    if (!confirm(`¿Confirmar la venta #${venta.id}?`)) return;

    this.cargando = true;
    this.limpiarMensajes();

    this.ventasService.confirmar(venta.id)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.refrescarProductos();
          this.cargarDatosIniciales();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  eliminarVenta(venta: Venta): void {
    if (!confirm(`¿Eliminar la venta #${venta.id}?`)) return;

    this.cargando = true;
    this.limpiarMensajes();

    this.ventasService.eliminar(venta.id)
      .pipe(finalize(() => { this.cargando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res) => {
          this.mensaje = res.mensaje;
          this.ventas = this.ventas.filter(v => v.id !== venta.id);
          this.refrescarProductos();
          this.cdr.detectChanges();
        },
        error: (err) => { this.mostrarError(err); this.cdr.detectChanges(); }
      });
  }

  obtenerProductoSeleccionado(): Producto | undefined {
    return this.productos.find(p => p.id === this.nuevoItem.producto_id);
  }

  getStockDisponible(producto: Producto): number {
    const cantidadEnCarrito = this.nuevaVenta.items
      .filter(item => item.producto_id === producto.id)
      .reduce((sum, item) => sum + item.cantidad, 0);

    return Math.max(producto.stock_actual - cantidadEnCarrito, 0);
  }

  refrescarProductos(): void {
    this.productosService.listar().subscribe({
      next: (productos) => {
        this.productos = productos;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mostrarError(err);
        this.cdr.detectChanges();
      }
    });
  }

  calcularSubTotal(item: VentaItemPayload): number {
    return Number((item.cantidad * item.precio_unitario).toFixed(2));
  }

  obtenerNombreCliente(venta: Venta): string {
    const nombre = venta.cliente_nombre || venta.cliente?.nombre;
    const negocio = venta.cliente_nombre_negocio || venta.cliente?.nombre_negocio;
    if (!nombre) {
      return 'Sin cliente';
    }
    return negocio ? `${nombre} (${negocio})` : nombre;
  }

  get montoTotal(): number {
    return this.nuevaVenta.items
      .reduce((acc, item) => acc + item.cantidad * item.precio_unitario, 0);
  }

  private payloadVentaVacia(): VentaPayload {
    return {
      cliente_id: null,
      tipo: 'venta',
      fecha_venta: new Date().toISOString().slice(0, 10),
      confirmada: false,
      observaciones: null,
      items: [],
    };
  }

  editarVenta(venta: Venta): void {
    this.editandoVenta = true;
    this.ventaIdEditando = venta.id;
    this.limpiarMensajes();

    this.nuevaVenta = {
      cliente_id: venta.cliente_id || null,
      tipo: venta.tipo,
      fecha_venta: venta.fecha_venta.slice(0, 10),
      confirmada: venta.confirmada,
      observaciones: venta.observaciones ?? null,
      items: venta.items.map(item => ({
        producto_id: item.producto_id,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
      })),
    };

    this.nuevoItem = this.payloadItemVacio();
    this.cdr.detectChanges();
  }

  cancelarEdicionVenta(): void {
    this.editandoVenta = false;
    this.ventaIdEditando = null;
    this.nuevaVenta = this.payloadVentaVacia();
    this.nuevoItem = this.payloadItemVacio();
    this.cdr.detectChanges();
  }

  onProductoChange(): void {
    const producto = this.obtenerProductoSeleccionado();
    this.nuevoItem.precio_unitario = producto ? producto.precio_unitario : 0;
  }

  private payloadItemVacio(): VentaItemPayload {
    return {
      producto_id: 0,
      cantidad: 0,
      precio_unitario: 0,
    };
  }

  private validarItem(): string {
    if (!this.nuevoItem.producto_id) return 'Debes seleccionar un producto.';
    if (this.nuevoItem.cantidad <= 0) return 'La cantidad debe ser mayor que cero.';
    if (this.nuevoItem.precio_unitario < 0) return 'El precio unitario no puede ser negativo.';

    const producto = this.obtenerProductoSeleccionado();
    if (!producto) return 'Producto inválido.';

    if (this.nuevaVenta.tipo === 'venta') {
      const cantidadActual = this.nuevaVenta.items
        .filter(item => item.producto_id === this.nuevoItem.producto_id)
        .reduce((sum, item) => sum + item.cantidad, 0);

      if (cantidadActual + this.nuevoItem.cantidad > producto.stock_actual) {
        return `No hay stock suficiente para ${producto.nombre}. Disponible: ${producto.stock_actual - cantidadActual} adicional(es).`;
      }
    }

    return '';
  }

  private validarVenta(): string {
    if (!this.nuevaVenta.items.length) return 'La venta debe contener al menos un producto.';
    if (!this.nuevaVenta.fecha_venta) return 'La fecha de venta es obligatoria.';

    if (this.nuevaVenta.tipo === 'venta') {
      for (const item of this.nuevaVenta.items) {
        const producto = this.productos.find(p => p.id === item.producto_id);
        if (!producto) return 'Producto inválido en el detalle de la venta.';
        if (item.cantidad > producto.stock_actual) {
          return `No hay stock suficiente para ${producto.nombre}. Disponible: ${producto.stock_actual}.`;
        }
      }
    }

    return '';
  }

  private limpiarMensajes(): void {
    this.error = '';
    this.mensaje = '';
  }

  private mostrarError(err: any): void {
    const errores = err.error?.errors;
    if (errores) {
      this.error = Object.values(errores).flat().join(' ');
      return;
    }
    this.error = err.error?.mensaje || 'No se pudo completar la acción.';
  }
}
