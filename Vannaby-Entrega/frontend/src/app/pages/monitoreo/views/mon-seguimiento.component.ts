import { Component, inject } from '@angular/core';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «seguimiento» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-seguimiento', imports: [], templateUrl: './mon-seguimiento.component.html' })
export class MonSeguimientoComponent {
  readonly mon = inject(MonitoreoStore);
}
