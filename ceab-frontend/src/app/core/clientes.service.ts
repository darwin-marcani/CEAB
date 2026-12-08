import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Cliente {
  id: number;
  nombre: string;
  tipo_cliente: 'particular' | 'negocio';
  nombre_negocio?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  nit_ci?: string | null;
  estado: boolean;
}

export interface ClientePayload {
  nombre: string;
  tipo_cliente: 'particular' | 'negocio';
  nombre_negocio?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  nit_ci?: string | null;
  estado: boolean;
}

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  listar(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(`${this.apiUrl}/clientes`);
  }

  crear(payload: ClientePayload): Observable<{ mensaje: string; cliente: Cliente }> {
    return this.http.post<{ mensaje: string; cliente: Cliente }>(`${this.apiUrl}/clientes`, payload);
  }

  actualizar(id: number, payload: ClientePayload): Observable<{ mensaje: string; cliente: Cliente }> {
    return this.http.put<{ mensaje: string; cliente: Cliente }>(`${this.apiUrl}/clientes/${id}`, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/clientes/${id}`);
  }
}