import { Component, inject } from '@angular/core';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «inspeccion» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-inspeccion', imports: [], templateUrl: './mon-inspeccion.component.html' })
export class MonInspeccionComponent {
  readonly mon = inject(MonitoreoStore);
}
