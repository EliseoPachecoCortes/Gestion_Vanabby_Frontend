import { Component, inject } from '@angular/core';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «consumo» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-consumo', imports: [], templateUrl: './mon-consumo.component.html' })
export class MonConsumoComponent {
  readonly mon = inject(MonitoreoStore);
}
