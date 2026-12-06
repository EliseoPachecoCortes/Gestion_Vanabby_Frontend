import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «auditoria» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-auditoria', imports: [FormsModule], templateUrl: './mon-auditoria.component.html' })
export class MonAuditoriaComponent {
  readonly mon = inject(MonitoreoStore);
}
