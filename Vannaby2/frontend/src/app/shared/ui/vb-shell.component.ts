import { Component, ViewEncapsulation, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FechaCortaPipe } from '../../core/fecha-actual.pipe';

/**
 * Marco común de las pantallas con base.css (barra lateral + barra superior).
 * Antes este marcado estaba copiado en pedidos, compras y monitoreo.
 */
@Component({
  selector: 'vb-shell',
  imports: [RouterLink, FechaCortaPipe],
  templateUrl: './vb-shell.component.html',
  styleUrl: '../base.css',
  encapsulation: ViewEncapsulation.None,
})
export class VbShellComponent {
  readonly auth = inject(AuthService);
  /** Texto de la barra superior (p. ej. el título de la vista activa en Monitoreo). */
  titulo = input('');
  readonly hoy = new Date();

  cerrarSesion(ev: Event) {
    ev.preventDefault();
    if (confirm('¿Deseas cerrar sesión?')) this.auth.cerrarSesion();
  }
}
