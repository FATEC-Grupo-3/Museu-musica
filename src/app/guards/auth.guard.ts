import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protege as rotas internas no navegador.
 * Em prerender/SSR (sem sessionStorage), permite renderização do shell e a sessão é validada no cliente.
 */
export const authGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const auth = inject(AuthService);
  if (auth.estaAutenticado()) {
    return true;
  }

  return inject(Router).createUrlTree(['/login']);
};
