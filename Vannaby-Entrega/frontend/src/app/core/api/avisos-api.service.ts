import { Injectable, inject, signal } from '@angular/core';
import { Router, NavigationStart } from '@angular/router';

// K.I.S.S: Keep on simple stupid

@Injectable({ providedIn: 'root' })
export class AvisosApiService {
  readonly fallos = signal<string[]>([]);

  constructor() {
    inject(Router).events.subscribe(evento => {
      if (evento instanceof NavigationStart) {
        this.fallos.set([]);
      }
    });
  }

  reportar(url: string): void {
    const ruta = url.split('?')[0].replace(/^https?:\/\/[^/]+/, '');
    this.fallos.update(lista =>
      lista.includes(ruta) ? lista : [...lista, ruta]
    );
  }
}
