import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

// ─── Interfaces ───────────────────────────────────────────────────────────────

/** Estructura de un suministro recibido desde el backend con sus relaciones */
export interface Suministro {
  id: number;
  nombre: string;
  descripcion?: string | null;
  proveedor_id?: number | null;
  empaque_id?: number | null;
  unidad_medida_id?: number | null;
  stock_actual: number;
  stock_minimo: number;
  precio_unitario: number;
  imagen_url?: string | null;
  estado: boolean;
  // Relaciones cargadas vía Eager Loading en Laravel
  proveedor?: { id: number; nombre: string } | null;
  empaque?: { id: number; nombre: string } | null;
  unidadMedida?: { id: number; nombre: string; abreviatura: string } | null;
}

/** Datos para crear o actualizar un suministro */
export interface SuministroPayload {
  nombre: string;
  descripcion?: string | null;
  proveedor_id?: number | null;
  empaque_id?: number | null;
  unidad_medida_id?: number | null;
  stock_actual: number;
  stock_minimo: number;
  precio_unitario: number;
  imagen_url?: string | null;
  estado?: boolean;
}

export interface EntradaSuministroPayload {
  suministro_id: number;
  proveedor_id?: number | null;
  cantidad: number;
  precio_unitario?: number | null;
  fecha_compra: string;
  fecha_vencimiento?: string | null;
  observaciones?: string | null;
}

export interface SalidaSuministroPayload {
  suministro_id: number;
  cantidad: number;
  motivo: 'produccion' | 'merma' | 'devolucion';
  monto_devuelto?: number | null;
  fecha_salida: string;
  observaciones?: string | null;
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable({
  providedIn: 'root',
})
export class SuministrosService {
  /** URL base de la API */
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  /** GET /api/suministros — Lista todos los suministros */
  listar(): Observable<Suministro[]> {
    return this.http.get<Suministro[]>(`${this.apiUrl}/suministros`);
  }

  /** POST /api/suministros — Crea un nuevo suministro */
  crear(payload: SuministroPayload): Observable<{ mensaje: string; suministro: Suministro }> {
    return this.http.post<{ mensaje: string; suministro: Suministro }>(
      `${this.apiUrl}/suministros`,
      payload
    );
  }

  /** PUT /api/suministros/{id} — Actualiza un suministro existente */
  actualizar(id: number, payload: SuministroPayload): Observable<{ mensaje: string; suministro: Suministro }> {
    return this.http.put<{ mensaje: string; suministro: Suministro }>(
      `${this.apiUrl}/suministros/${id}`,
      payload
    );
  }

  /** DELETE /api/suministros/{id} — Elimina un suministro */
  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/suministros/${id}`);
  }

  /** POST /api/entradas-suministro — Registra entrada y suma stock */
  registrarEntrada(payload: EntradaSuministroPayload): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/entradas-suministro`, payload);
  }

  /** POST /api/salidas-suministro — Registra salida y resta stock */
  registrarSalida(payload: SalidaSuministroPayload): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/salidas-suministro`, payload);
  }
}
