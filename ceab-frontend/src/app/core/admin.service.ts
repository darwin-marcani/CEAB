import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UsuarioAutenticado } from './auth.service';

export interface Rol {
  id: number;
  nombre: string;
  descripcion?: string | null;
  estado: boolean;
}

export interface CrearRol {
  nombre: string;
  descripcion?: string;
}

export interface CrearUsuario {
  usuario: string;
  password: string;
  rol: string;
  nombre_completo: string;
  dni: string;
  direccion?: string;
  telefono?: string;
  correo?: string;
  edad?: number | null;
  // Permisos de módulos del usuario
  modulos?: {
    usuarios: boolean;
    proveedores: boolean;
    suministros: boolean;
    productos: boolean;
    clientes: boolean;
    ventas: boolean;
    rep_ventas: boolean;
    rep_ventas_usuario: boolean;
    rep_almacen: boolean;
    rep_mermas: boolean;
    rep_productos: boolean;
    rep_proveedores: boolean;
    rep_caja: boolean;
    rep_usuarios: boolean;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  listarRoles(): Observable<Rol[]> {
    return this.http.get<Rol[]>(`${this.apiUrl}/roles`);
  }

  crearRol(rol: CrearRol): Observable<{ mensaje: string; rol: Rol }> {
    return this.http.post<{ mensaje: string; rol: Rol }>(`${this.apiUrl}/roles`, rol);
  }

  eliminarRol(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/roles/${id}`);
  }

  listarUsuarios(): Observable<UsuarioAutenticado[]> {
    return this.http.get<UsuarioAutenticado[]>(`${this.apiUrl}/usuarios`);
  }

  crearUsuario(usuario: CrearUsuario): Observable<{ mensaje: string; usuario: UsuarioAutenticado }> {
    return this.http.post<{ mensaje: string; usuario: UsuarioAutenticado }>(`${this.apiUrl}/usuarios`, usuario);
  }

  eliminarUsuario(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/usuarios/${id}`);
  }
  actualizarUsuario(id: number, datos: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/usuarios/${id}`, datos);
  }
}
