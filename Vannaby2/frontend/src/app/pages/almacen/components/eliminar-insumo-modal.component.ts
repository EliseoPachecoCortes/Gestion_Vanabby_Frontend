import { AfterViewInit, Component, ElementRef, OnDestroy, input, output, viewChild } from '@angular/core';
import { Modal } from 'bootstrap';
import { MonedaPipe } from '../../../core/fecha-actual.pipe';
import { Insumo } from '../../../core/models/almacen.models';
import { ESTILO_ESTADO, iconoInsumo } from '../../../core/utils/inventario';

/** Envuelve el modal de Bootstrap; el controlador lo abre/cierra con abrir() / cerrar(). */
@Component({
  selector: 'app-eliminar-insumo-modal',
  imports: [MonedaPipe],
  templateUrl: './eliminar-insumo-modal.component.html',
})
export class EliminarInsumoModalComponent implements AfterViewInit, OnDestroy {
  /** Insumo a eliminar; se renderiza completo dentro del recuadro (sin textos de prueba). */
  insumo = input<Insumo | null>(null);
  confirmar = output<void>();
  /** Se emite al cerrarse el modal por cualquier vía (Cancelar, clic fuera, Esc) para limpiar la selección. */
  oculto = output<void>();

  readonly estilosEstado = ESTILO_ESTADO;
  icono(i: Insumo) { return iconoInsumo(i); }

  private ref = viewChild.required<ElementRef<HTMLElement>>('modalEliminar');
  private modal?: Modal;

  ngAfterViewInit() {
    this.modal = Modal.getOrCreateInstance(this.ref().nativeElement);
    this.abrir();
  }
  abrir() { this.modal?.show(); }
  cerrar() { this.modal?.hide(); }

  ngOnDestroy() {
    this.modal?.dispose();
    document.querySelectorAll('.modal-backdrop').forEach((b) => b.remove());
    document.body.classList.remove('modal-open');
    document.body.style.removeProperty('overflow');
    document.body.style.removeProperty('padding-right');
  }
}
