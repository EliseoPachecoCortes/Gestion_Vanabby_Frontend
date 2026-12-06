import { Component, input } from '@angular/core';

/** Presentacional: tarjetas de indicadores del almacén. */
@Component({
  selector: 'app-resumen-almacen',
  templateUrl: './resumen-almacen.component.html',
})
export class ResumenAlmacenComponent {
  total = input(0);
  bajo = input(0);
  porCaducar = input(0);
}
