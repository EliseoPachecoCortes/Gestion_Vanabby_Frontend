import { Component, inject } from '@angular/core';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «clientes» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-clientes', imports: [], templateUrl: './mon-clientes.component.html' })
export class MonClientesComponent {
  readonly mon = inject(MonitoreoStore);
}
