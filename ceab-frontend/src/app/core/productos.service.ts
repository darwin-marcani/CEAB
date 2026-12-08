import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Producto {
  id: number;
  nombre: string;
  descripcion?: string | null;
  categoria_id?: number | null;
  unidad_medida_id?: number | null;
  precio_unitario: number;
  stock_actual: number;
  stock_minimo: number;
  imagen_url?: string | null;
  estado: boolean;
  categoria?: { id: number; nombre: string } | null;
  unidadMedida?: { id: number; nombre: string; abreviatura: string } | null;
}

export interface ProductoPayload {
  nombre: string;
  descripcion?: string | null;
  categoria_id?: number | null;
  unidad_medida_id?: number | null;
  precio_unitario?: number;
  stock_actual?: number;
  stock_minimo?: number;
  imagen_url?: string | null;
  estado: boolean;
}

export interface EntradaProductoPayload {
  producto_id: number;
  cantidad: number;
  costo_produccion?: number;
  fecha_produccion: string;
  fecha_vencimiento?: string | null;
  observaciones?: string | null;
}

export interface SalidaProductoPayload {
  producto_id: number;
  cantidad: number;
  motivo: 'venta' | 'merma' | 'devolucion';
  fecha_salida: string;
  observaciones?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  listar(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.apiUrl}/productos`);
  }

  crear(payload: ProductoPayload): Observable<{ mensaje: string; producto: Producto }> {
    return this.http.post<{ mensaje: string; producto: Producto }>(`${this.apiUrl}/productos`, payload);
  }

  actualizar(id: number, payload: ProductoPayload): Observable<{ mensaje: string; producto: Producto }> {
    return this.http.put<{ mensaje: string; producto: Producto }>(`${this.apiUrl}/productos/${id}`, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/productos/${id}`);
  }

  registrarEntrada(payload: EntradaProductoPayload): Observable<{ mensaje: string; entrada: any }> {
    return this.http.post<{ mensaje: string; entrada: any }>(
      `${this.apiUrl}/productos/${payload.producto_id}/entrada`, payload
    );
  }

  registrarSalida(payload: SalidaProductoPayload): Observable<{ mensaje: string; salida: any }> {
    return this.http.post<{ mensaje: string; salida: any }>(
      `${this.apiUrl}/productos/${payload.producto_id}/salida`, payload
    );
  }
}