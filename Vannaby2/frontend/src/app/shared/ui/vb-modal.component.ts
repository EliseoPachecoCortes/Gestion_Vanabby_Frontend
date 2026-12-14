import { Component, HostListener, input, output } from '@angular/core';

/**
 * Superposición de modal reutilizable (clases .modal-overlay / .modal de base.css).
 * El contenido proyectado aporta el elemento `.modal` (div o form).
 * Cierra con clic en el fondo o con Escape.
 */
@Component({
  selector: 'vb-modal',
  template: `<div class="modal-overlay" [hidden]="!abierto()" (click)="fondo($event)"><ng-content /></div>`,
  styles: [':host { display: contents; }'],
})
export class VbModalComponent {
  abierto = input(true);
  cerrar = output<void>();

  fondo(ev: Event) {
    if ((ev.target as HTMLElement).classList.contains('modal-overlay')) this.cerrar.emit();
  }

  @HostListener('document:keydown.escape')
  onEsc() { if (this.abierto()) this.cerrar.emit(); }
}
