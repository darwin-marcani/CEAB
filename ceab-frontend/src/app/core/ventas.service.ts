import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface VentaItemPayload {
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
}

export interface VentaPayload {
  cliente_id: number | null;
  tipo: 'venta' | 'reservada';
  fecha_venta: string;
  confirmada: boolean;
  observaciones?: string | null;
  items: VentaItemPayload[];
}

export interface VentaItem {
  id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  producto?: {
    id: number;
    nombre: string;
    precio_unitario: number;
  };
}

export interface Venta {
  id: number;
  cliente_id: number | null;
  cliente_nombre?: string | null;
  cliente_tipo_cliente?: 'particular' | 'negocio' | null;
  cliente_nombre_negocio?: string | null;
  tipo: 'venta' | 'reservada';
  fecha_venta: string;
  monto_total: number;
  observaciones?: string | null;
  confirmada: boolean;
  cliente?: {
    id: number;
    nombre: string;
    tipo_cliente: 'particular' | 'negocio';
    nombre_negocio?: string | null;
  };
  items: VentaItem[];
}

@Injectable({ providedIn: 'root' })
export class VentasService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  listar(params?: { fecha_desde?: string; fecha_hasta?: string }): Observable<Venta[]> {
    let httpParams = new HttpParams();

    if (params?.fecha_desde) {
      httpParams = httpParams.set('fecha_desde', params.fecha_desde);
    }
    if (params?.fecha_hasta) {
      httpParams = httpParams.set('fecha_hasta', params.fecha_hasta);
    }

    return this.http.get<Venta[]>(`${this.apiUrl}/ventas`, { params: httpParams });
  }

  obtener(id: number): Observable<Venta> {
    return this.http.get<Venta>(`${this.apiUrl}/ventas/${id}`);
  }

  crear(payload: VentaPayload): Observable<{ mensaje: string; venta: Venta }> {
    return this.http.post<{ mensaje: string; venta: Venta }>(`${this.apiUrl}/ventas`, payload);
  }

  actualizar(id: number, payload: VentaPayload): Observable<{ mensaje: string; venta: Venta }> {
    return this.http.put<{ mensaje: string; venta: Venta }>(`${this.apiUrl}/ventas/${id}`, payload);
  }

  confirmar(id: number): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/ventas/${id}/confirmar`, {});
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/ventas/${id}`);
  }
}
