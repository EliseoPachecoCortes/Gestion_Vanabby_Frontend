import { Injectable, OnDestroy, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { BootstrapCssService } from './bootstrap-css.service';

const INTEGRATED_ROUTES = new Set([
  'login',
  'inicio',
  'almacen',
  'compras',
  'pedidos',
  'monitoreo',
]);

const BOOTSTRAP_ROUTES = new Set([
  'login',
  'inicio',
  'almacen',
]);

@Injectable({ providedIn: 'root' })
export class IntegrationStyleService implements OnDestroy {
  private readonly router = inject(Router);
  private readonly bootstrapCss = inject(BootstrapCssService);
  private readonly subscription: Subscription;

  private activeRoute: string | null = null;

  constructor() {
    this.sync(window.location.pathname);

    this.subscription = this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        )
      )
      .subscribe((event) =>
        this.sync(event.urlAfterRedirects)
      );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    this.setIntegrated(false);
    this.bootstrapCss.disable();
    this.cleanupBootstrapState();
  }

  private sync(url: string): void {
    const route =
      url.split(/[?#]/, 1)[0]
        .split('/')
        .filter(Boolean)[0] ?? 'inicio';

    const integrated = INTEGRATED_ROUTES.has(route);
    const bootstrap = BOOTSTRAP_ROUTES.has(route);
    const changed = this.activeRoute !== route;

    this.setIntegrated(integrated);

    if (bootstrap) {
      this.bootstrapCss.enable();
    } else {
      this.bootstrapCss.disable();

      if (changed) {
        this.cleanupBootstrapState();
      }
    }

    this.activeRoute = route;
  }

  private setIntegrated(active: boolean): void {
    document.documentElement.classList.toggle(
      'vanabby-integrated', active
    );

    document.body.classList.toggle(
      'vanabby-integrated', active
    );
  }

  private cleanupBootstrapState(): void {
    document.querySelectorAll('.modal-backdrop')
      .forEach((backdrop) => backdrop.remove());

    document.getElementById('toasts')?.remove();
    document.body.classList.remove('modal-open');
    document.body.style.removeProperty('overflow');
    document.body.style.removeProperty('padding-right');
  }
}
