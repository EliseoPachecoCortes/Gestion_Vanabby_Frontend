import { inject as injectAvisos } from '@angular/core';
import { AvisosApiService } from './core/api/avisos-api.service';
import { Component, HostListener, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IntegrationStyleService } from './core/integration-style.service';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  readonly avisosApi = injectAvisos(AvisosApiService);

  constructor() {
    inject(IntegrationStyleService);
  }

  /**
   * Los campos type="number" aceptan e, E, + y - (notación científica y signos). Ninguno es válido en esta
   * aplicación, así que se bloquean al teclear. Para quitar el bloqueo, eliminar este método.
   */
  @HostListener('keydown', ['$event'])
  bloquearSimbolosNumericos(ev: KeyboardEvent): void {
    const campo = ev.target as HTMLInputElement | null;

    if (campo?.type === 'number' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ['e', 'E', '+', '-'].includes(ev.key)) {
      ev.preventDefault();
    }
  }
}
