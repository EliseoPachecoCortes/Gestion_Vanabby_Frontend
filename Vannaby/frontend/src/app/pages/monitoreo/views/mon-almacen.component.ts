import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «almacen» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-almacen', imports: [FormsModule], templateUrl: './mon-almacen.component.html' })
export class MonAlmacenComponent {
  readonly mon = inject(MonitoreoStore);
}
