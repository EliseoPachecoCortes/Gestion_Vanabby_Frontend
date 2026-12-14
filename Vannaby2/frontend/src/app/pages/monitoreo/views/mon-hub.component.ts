import { Component, inject } from '@angular/core';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «hub» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-hub', imports: [], templateUrl: './mon-hub.component.html' })
export class MonHubComponent {
  readonly mon = inject(MonitoreoStore);
}
