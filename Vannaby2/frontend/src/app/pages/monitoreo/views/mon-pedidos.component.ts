import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MonitoreoStore } from '../monitoreo.store';

/** Vista «pedidos» del tablero. Presentacional: lee y modifica estado solo a través de MonitoreoStore (mon). */
@Component({ selector: 'app-mon-pedidos', imports: [FormsModule], templateUrl: './mon-pedidos.component.html' })
export class MonPedidosComponent {
  readonly mon = inject(MonitoreoStore);
}
