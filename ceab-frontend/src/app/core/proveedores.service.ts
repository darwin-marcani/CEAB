import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

// ─── Interfaces ───────────────────────────────────────────────────────────────

/** Estructura de un proveedor recibido desde el backend */
export interface Proveedor {
  id: number;
  nombre: string;
  contacto?: string | null;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  descripcion_suministros?: string | null;
  estado: boolean;
}

/** Datos para crear o actualizar un proveedor */
export interface ProveedorPayload {
  nombre: string;
  contacto?: string;
  telefono?: string;
  correo?: string;
  direccion?: string;
  descripcion_suministros?: string;
  estado?: boolean;
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable({
  providedIn: 'root',
})
export class ProveedoresService {
  /** URL base de la API — mismo origen que AdminService */
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  /** GET /api/proveedores — Lista todos los proveedores */
  listar(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(`${this.apiUrl}/proveedores`);
  }

  /** POST /api/proveedores — Crea un nuevo proveedor */
  crear(payload: ProveedorPayload): Observable<{ mensaje: string; proveedor: Proveedor }> {
    return this.http.post<{ mensaje: string; proveedor: Proveedor }>(
      `${this.apiUrl}/proveedores`,
      payload
    );
  }

  /** PUT /api/proveedores/{id} — Actualiza un proveedor existente */
  actualizar(id: number, payload: ProveedorPayload): Observable<{ mensaje: string; proveedor: Proveedor }> {
    return this.http.put<{ mensaje: string; proveedor: Proveedor }>(
      `${this.apiUrl}/proveedores/${id}`,
      payload
    );
  }

  /** DELETE /api/proveedores/{id} — Elimina un proveedor */
  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/proveedores/${id}`);
  }
}