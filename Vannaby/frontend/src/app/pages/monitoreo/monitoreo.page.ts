import { Component, HostListener, ViewEncapsulation, inject } from '@angular/core';
import { VbShellComponent } from '../../shared/ui/vb-shell.component';
import { MonHubComponent } from './views/mon-hub.component';
import { MonPedidosComponent } from './views/mon-pedidos.component';
import { MonAlmacenComponent } from './views/mon-almacen.component';
import { MonClientesComponent } from './views/mon-clientes.component';
import { MonAuditoriaComponent } from './views/mon-auditoria.component';
import { MonConsumoComponent } from './views/mon-consumo.component';
import { MonClienteDetalleComponent } from './views/mon-cliente-detalle.component';
import { MonSeguimientoComponent } from './views/mon-seguimiento.component';
import { MonInspeccionComponent } from './views/mon-inspeccion.component';
import { MonitoreoStore } from './monitoreo.store';

/**
 * CONTROLADOR del tablero de monitoreo. Solo elige qué vista mostrar (según el fragmento de la URL, que gestiona
 * MonitoreoStore); cada vista es un componente en views/. Los datos vienen de MonitoreoService.
 */
@Component({
  selector: 'app-monitoreo',
  imports: [VbShellComponent, MonHubComponent, MonPedidosComponent, MonAlmacenComponent, MonClientesComponent, MonAuditoriaComponent, MonConsumoComponent, MonClienteDetalleComponent, MonSeguimientoComponent, MonInspeccionComponent],
  providers: [MonitoreoStore],
  templateUrl: './monitoreo.page.html',
  styleUrl: './monitoreo.page.css',
  encapsulation: ViewEncapsulation.None,
})
export class MonitoreoPage {
  readonly m = inject(MonitoreoStore);

  /** Cierra el menú contextual (kebab) al hacer clic fuera. */
  @HostListener('document:click', ['$event'])
  onDocClick(e: Event) { this.m.onDocClick(e); }
}
