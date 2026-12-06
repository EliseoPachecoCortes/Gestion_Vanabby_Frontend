import { Component, input, output } from '@angular/core';
import { VbModalComponent } from './vb-modal.component';

/** Diálogo de confirmación de borrado (reemplaza los modales "Eliminar ..." duplicados). */
@Component({
  selector: 'vb-confirm',
  imports: [VbModalComponent],
  template: `
    <vb-modal (cerrar)="cancelar.emit()">
      <div class="modal">
        <div class="modal__body">
          <div class="modal-icon"><i class="bi bi-trash" aria-hidden="true"></i></div>
          <h3>{{ titulo() }}</h3>
          <p class="muted small">{{ mensaje() }}</p>
          <p class="chip-nombre">{{ nombre() }}</p>
          <p class="muted small">Esta acción no se puede deshacer.</p>
        </div>
        <div class="modal__foot end">
          <button class="btn btn-light" (click)="cancelar.emit()">Cancelar</button>
          <button class="btn btn-salmon" (click)="confirmar.emit()">{{ textoConfirmar() }}</button>
        </div>
      </div>
    </vb-modal>`,
})
export class VbConfirmComponent {
  titulo = input('Eliminar');
  mensaje = input('¿Estás seguro de que deseas eliminar este registro?');
  nombre = input('');
  textoConfirmar = input('Eliminar');
  confirmar = output<void>();
  cancelar = output<void>();
}
