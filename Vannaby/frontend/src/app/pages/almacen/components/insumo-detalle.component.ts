import { Component, input, output } from '@angular/core';
import { Insumo } from '../../../core/models/almacen.models';
import { MonedaPipe } from '../../../core/fecha-actual.pipe';
import { formatearFecha } from '../../../core/utils/fechas';
import { ESTILO_ESTADO } from '../../../core/utils/inventario';

@Component({
  selector: 'app-insumo-detalle',
  imports: [MonedaPipe],
  templateUrl: './insumo-detalle.component.html',
})
export class InsumoDetalleComponent {
  insumo = input.required<Insumo>();
  volver = output<void>();
  editar = output<void>();
  readonly estilosEstado = ESTILO_ESTADO;
  readonly formatearFecha = formatearFecha;
}
