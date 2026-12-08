import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

// 🌿 EL MOLDE: Añadimos la sub-estructura "modulos" para controlar el menú lateral
export interface UsuarioAutenticado {
  id: number;
  usuario: string;
  rol: string;
  nombre_completo: string;
  dni: string;
  direccion?: string | null;
  telefono?: string | null;
  correo?: string | null;
  edad?: number | null;
  estado?: boolean;
  ultimo_login?: string | null;
  
  // 🌟 Agregamos esto para que Angular sepa qué permisos existen en el sistema
  modulos?: {
    usuarios: boolean;
    proveedores: boolean;
    suministros: boolean;
    productos: boolean;
    clientes: boolean;
    ventas: boolean;
    // Permisos de Reportes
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

interface LoginResponse {
  mensaje: string;
  token: string;
  usuario: UsuarioAutenticado;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';
  private readonly tokenKey = 'ceab_token';
  private readonly usuarioKey = 'ceab_usuario';

  constructor(private http: HttpClient) {}

  // Intenta iniciar sesión mandando datos a Laravel
  login(usuario: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${`${this.apiUrl}/auth/login`}`, { usuario, password })
      .pipe(
        tap((response) => {
          // Si Laravel dice "OK", guardamos token y usuario con sus módulos en el navegador
          this.guardarSesion(response.token, response.usuario);
        }),
      );
  }

  // Avisa al Backend que destruya la sesión activa
  logout(): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${`${this.apiUrl}/auth/logout`}`, {});
  }

  // Borra los datos del navegador (limpieza local)
  cerrarSesionLocal(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.usuarioKey);
  }

  // Pregunta rápida: ¿Tenemos un token guardado? (True/False)
  estaAutenticado(): boolean {
    return Boolean(this.obtenerToken());
  }

  // Lee el token de seguridad del almacenamiento
  obtenerToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  // Recupera el objeto de usuario y lo transforma de texto plano a Objeto manipulable
  obtenerUsuario(): UsuarioAutenticado | null {
    const usuario = localStorage.getItem(this.usuarioKey);
    return usuario ? (JSON.parse(usuario) as UsuarioAutenticado) : null;
  }

  // Escribe físicamente en la memoria del navegador
  private guardarSesion(token: string, usuario: UsuarioAutenticado): void {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.usuarioKey, JSON.stringify(usuario));
  }
}