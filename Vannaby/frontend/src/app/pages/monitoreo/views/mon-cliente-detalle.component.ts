import { Component, inject } from '@angular/core';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «cliente-detalle» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-cliente-detalle', imports: [], templateUrl: './mon-cliente-detalle.component.html' })
export class MonClienteDetalleComponent {
  readonly mon = inject(MonitoreoStore);
}
