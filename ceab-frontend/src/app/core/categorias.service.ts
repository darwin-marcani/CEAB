import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string | null;
  estado: boolean;
}

export interface CategoriaPayload {
  nombre: string;
  descripcion?: string | null;
  estado: boolean;
}

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  listar(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.apiUrl}/categorias`);
  }

  crear(payload: CategoriaPayload): Observable<{ mensaje: string; categoria: Categoria }> {
    return this.http.post<{ mensaje: string; categoria: Categoria }>(`${this.apiUrl}/categorias`, payload);
  }

  actualizar(id: number, payload: CategoriaPayload): Observable<{ mensaje: string; categoria: Categoria }> {
    return this.http.put<{ mensaje: string; categoria: Categoria }>(`${this.apiUrl}/categorias/${id}`, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/categorias/${id}`);
  }
}