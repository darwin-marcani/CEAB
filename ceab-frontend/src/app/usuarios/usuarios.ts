import { Component, OnInit, ChangeDetectorRef } from '@angular/core'; 
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { AdminService, CrearUsuario, Rol } from '../core/admin.service';
import { UsuarioAutenticado } from '../core/auth.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCheckboxModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css',
})
export class Usuarios implements OnInit {
  roles: Rol[] = [];
  usuarios: UsuarioAutenticado[] = [];

  nuevoRol = {
    nombre: '',
    descripcion: '',
  };

  nuevoUsuario = {
    usuario: '',
    password: '',
    rol: '',
    nombre_completo: '',
    dni: '',
    correo: '',
    telefono: '',
    direccion: '',
    edad: null as number | null,
    modulos: {
      usuarios: false,
      proveedores: false,
      suministros: false,
      productos: false,
      clientes: false,
      ventas: false,
      rep_ventas: false,
      rep_ventas_usuario: false,
      rep_almacen: false,
      rep_mermas: false,
      rep_productos: false,
      rep_proveedores: false,
      rep_caja: false,
      rep_usuarios: false
    }
  };

  mensaje = '';
  error = '';
  cargando = false;
  cargandoDatos = false;
  ocultarPassword = true;
  editando = false;
  usuarioIdEditando: number | null = null;

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargandoDatos = true;

    forkJoin({
      roles: this.adminService.listarRoles(),
      usuarios: this.adminService.listarUsuarios(),
    })
      .pipe(
        finalize(() => {
          this.cargandoDatos = false;
          this.cdr.detectChanges(); 
        }),
      )
      .subscribe({
        next: ({ roles, usuarios }) => {
          this.roles = roles;
          this.usuarios = usuarios;
          if (!this.nuevoUsuario.rol) {
            this.nuevoUsuario.rol =
              roles.find((rol) => rol.nombre === 'vendedor')?.nombre || roles[0]?.nombre || '';
          }
          this.cdr.detectChanges(); 
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  crearRol(): void {
    const nombreRol = this.nuevoRol.nombre.trim().toLowerCase();

    if (!/^[a-z_-]+$/.test(nombreRol)) {
      this.error = 'El rol solo puede tener letras, guion bajo o guion medio. No use numeros ni espacios.';
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.adminService
      .crearRol({
        nombre: nombreRol,
        descripcion: this.nuevoRol.descripcion.trim(),
      })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.nuevoRol = { nombre: '', descripcion: '' };
          this.roles = [...this.roles, response.rol].sort((a, b) =>
            a.nombre.localeCompare(b.nombre),
          );
          this.cdr.detectChanges(); 
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  crearUsuario(): void {
    const errorValidacion = this.validarUsuario();

    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.adminService
      .crearUsuario(this.prepararUsuario())
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.usuarios = [...this.usuarios, response.usuario].sort((a, b) =>
            a.nombre_completo.localeCompare(b.nombre_completo),
          );
          this.reiniciarUsuario();
          this.cdr.detectChanges(); 
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  eliminarRol(rol: Rol): void {
    if (!confirm(`Eliminar el rol "${rol.nombre}"?`)) {
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.adminService
      .eliminarRol(rol.id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.roles = this.roles.filter((item) => item.id !== rol.id);
          this.cdr.detectChanges(); 
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  eliminarUsuario(usuario: UsuarioAutenticado): void {
    if (!confirm(`Eliminar el usuario "${usuario.usuario}"?`)) {
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.adminService
      .eliminarUsuario(usuario.id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response) => {
          this.mensaje = response.mensaje;
          this.usuarios = this.usuarios.filter((item) => item.id !== usuario.id);
          this.cdr.detectChanges(); 
        },
        error: (error) => {
          this.mostrarError(error);
          this.cdr.detectChanges();
        },
      });
  }

  actualizarUsuario(): void {
    const errorValidacion = this.validarUsuario();

    if (errorValidacion) {
      this.error = errorValidacion;
      return;
    }

    this.cargando = true;
    this.limpiarMensajes();

    this.adminService.actualizarUsuario(this.usuarioIdEditando!, this.nuevoUsuario).subscribe({
      next: (res: any) => {
        this.mensaje = 'Usuario actualizado correctamente.';
        this.cargando = false;
        this.cancelarEdicion();
        this.cargarDatos(); 
      },
      error: (err: any) => {
        this.error = err.error?.message || 'Error al actualizar el usuario.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  seleccionarUsuario(usuario: any): void {
    this.editando = true;
    this.usuarioIdEditando = usuario.id;
    this.limpiarMensajes();

    this.nuevoUsuario = {
      usuario: usuario.usuario,
      password: '', 
      rol: usuario.rol,
      nombre_completo: usuario.nombre_completo,
      dni: usuario.dni || '',
      direccion: usuario.direccion || '',
      telefono: usuario.telefono || '',
      correo: usuario.correo || '',
      edad: usuario.edad || null,
      modulos: usuario.modulos ? {
        usuarios: !!usuario.modulos.usuarios,
        proveedores: !!usuario.modulos.proveedores,
        suministros: !!usuario.modulos.suministros,
        productos: !!usuario.modulos.productos,
        clientes: !!usuario.modulos.clientes,
        ventas: !!usuario.modulos.ventas,
        rep_ventas: !!usuario.modulos.rep_ventas,
        rep_ventas_usuario: !!usuario.modulos.rep_ventas_usuario,
        rep_almacen: !!usuario.modulos.rep_almacen,
        rep_mermas: !!usuario.modulos.rep_mermas,
        rep_productos: !!usuario.modulos.rep_productos,
        rep_proveedores: !!usuario.modulos.rep_proveedores,
        rep_caja: !!usuario.modulos.rep_caja,
        rep_usuarios: !!usuario.modulos.rep_usuarios
      } : {
        usuarios: false,
        proveedores: false,
        suministros: false,
        productos: false,
        clientes: false,
        ventas: false,
        rep_ventas: false,
        rep_ventas_usuario: false,
        rep_almacen: false,
        rep_mermas: false,
        rep_productos: false,
        rep_proveedores: false,
        rep_caja: false,
        rep_usuarios: false
      }
    };
    
    this.cdr.detectChanges();
  }

  cancelarEdicion(): void {
    this.editando = false;
    this.usuarioIdEditando = null;
    this.limpiarMensajes();
    this.reiniciarUsuario(); 
    this.cdr.detectChanges();
  }

  private reiniciarUsuario(): void {
    // Restaurada la limpieza completa de todo el objeto original
    this.nuevoUsuario = {
      usuario: '',
      password: '',
      rol: this.roles.find((rol) => rol.nombre === 'vendedor')?.nombre || this.roles[0]?.nombre || '',
      nombre_completo: '',
      dni: '',
      correo: '',
      telefono: '',
      direccion: '',
      edad: null,
      modulos: {
        usuarios: false,
        proveedores: false,
        suministros: false,
        productos: false,
        clientes: false,
        ventas: false,
        rep_ventas: false,
        rep_ventas_usuario: false,
        rep_almacen: false,
        rep_mermas: false,
        rep_productos: false,
        rep_proveedores: false,
        rep_caja: false,
        rep_usuarios: false
      }
    };
  }

  private limpiarMensajes(): void {
    this.mensaje = '';
    this.error = '';
  }

  private validarUsuario(): string {
    if (!/^[A-Za-z0-9_-]+$/.test(this.nuevoUsuario.usuario.trim())) {
      return 'El usuario solo puede tener letras, numeros, guion bajo o guion medio.';
    }

    if (!this.editando || this.nuevoUsuario.password.length > 0) {
      if (this.nuevoUsuario.password.length < 6) {
        return 'La contrasena debe tener al menos 6 caracteres.';
      }
    }

    if (!/^[\p{L} ]+$/u.test(this.nuevoUsuario.nombre_completo.trim())) {
      return 'El nombre completo solo puede tener letras y espacios.';
    }

    if (!/^[0-9A-Za-z-]+$/.test(this.nuevoUsuario.dni.trim())) {
      return 'El DNI solo puede tener letras, numeros o guion medio.';
    }

    if (this.nuevoUsuario.telefono && !/^[0-9+ -]+$/.test(this.nuevoUsuario.telefono.trim())) {
      return 'El telefono solo puede tener numeros, espacios, + o guion medio.';
    }

    if (
      this.nuevoUsuario.edad !== null &&
      this.nuevoUsuario.edad !== undefined &&
      (this.nuevoUsuario.edad < 0 || this.nuevoUsuario.edad > 120)
    ) {
      return 'La edad debe estar entre 0 y 120.';
    }

    return '';
  }

  private prepararUsuario(): CrearUsuario {
    return {
      ...this.nuevoUsuario,
      usuario: this.nuevoUsuario.usuario.trim(),
      rol: this.nuevoUsuario.rol.trim(),
      nombre_completo: this.nuevoUsuario.nombre_completo.trim(),
      dni: this.nuevoUsuario.dni.trim(),
      direccion: this.nuevoUsuario.direccion?.trim(),
      telefono: this.nuevoUsuario.telefono?.trim(),
      correo: this.nuevoUsuario.correo?.trim(),
    };
  }

  private mostrarError(error: HttpErrorResponse): void {
    const errores = error.error?.errors;

    if (errores) {
      this.error = Object.values(errores).flat().join(' ');
      return;
    }

    this.error = error.error?.mensaje || 'No se pudo completar la accion';
  }
}