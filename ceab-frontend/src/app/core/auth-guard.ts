import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {

  // Inyectamos el Router para poder redirigir
  const router = inject(Router);
  const authService = inject(AuthService);

  if (authService.estaAutenticado()) {
    // Está logueado - puede entrar
    return true;
  } else {
    // No está logueado - regresa al login
    router.navigate(['/login']);
    return false;
  }
};
