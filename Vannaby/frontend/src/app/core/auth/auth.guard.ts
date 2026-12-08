import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.sesionVigente()) {
    return router.createUrlTree(['/login']);
  }

  const segmento = state.url.replace(/^\/+/, '').split('/')[0];
  if (!segmento || segmento === 'inicio' || segmento === 'http') {
    return true;
  }

  if (!auth.puedeAccederModulo(segmento)) {
    return router.createUrlTree(['/inicio']);
  }

  return true;
};
