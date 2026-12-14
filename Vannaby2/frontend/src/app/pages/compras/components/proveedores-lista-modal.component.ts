import { Component, input, output } from '@angular/core';
import { Proveedor } from '../../../core/models/compras.models';
import { VbModalComponent } from '../../../shared/ui/vb-modal.component';

@Component({ selector: 'app-proveedores-lista-modal', imports: [VbModalComponent], templateUrl: './proveedores-lista-modal.component.html' })
export class ProveedoresListaModalComponent {
  proveedores = input.required<Proveedor[]>();
  editar = output<Proveedor>();
  eliminar = output<Proveedor>();
  cerrar = output<void>();
}
