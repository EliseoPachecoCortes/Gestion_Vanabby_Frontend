import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CancelacionForm, MOTIVOS_CANCELACION, Pedido } from '../../../core/models/pedidos.models';
import { VbModalComponent } from '../../../shared/ui/vb-modal.component';

import { validarCancelacionCampos } from '../validaciones';
import { mensajeDeErrores } from '../../../core/utils/validaciones';

@Component({ selector: 'app-cancelar-pedido-modal', imports: [FormsModule, VbModalComponent], templateUrl: './cancelar-pedido-modal.component.html' })
export class CancelarPedidoModalComponent {
  pedido = input.required<Pedido>();
  confirmado = output<CancelacionForm>();
  cerrar = output<void>();
  readonly motivos = MOTIVOS_CANCELACION;
  motivo = MOTIVOS_CANCELACION[0];
  comentario = '';

  readonly error = signal('');

  confirmar() {
    const datos = {
      motivo: this.motivo,
      comentario: this.comentario.trim()
    };

    const error = mensajeDeErrores(validarCancelacionCampos(this.pedido(), datos));
    this.error.set(error);

    if (error) return;

    this.confirmado.emit(datos);
  }
}
