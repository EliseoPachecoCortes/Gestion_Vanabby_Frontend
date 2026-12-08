import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MonedaPipe } from '../../../core/fecha-actual.pipe';
import { Insumo } from '../../../core/models/almacen.models';
import { Proveedor } from '../../../core/models/compras.models';
import { aISO } from '../../../core/utils/fechas';
import { iconoInsumo } from '../../../core/utils/inventario';

export interface LineaVista { ingredienteId: number; cantidad: number; insumo: Insumo; }

/** Presentacional: orden en construcción. El estado (líneas, proveedor) lo conserva el controlador. */
@Component({ selector: 'app-orden-compra', imports: [FormsModule, MonedaPipe], templateUrl: './orden-compra.component.html' })
export class OrdenCompraComponent {
  lineas = input.required<LineaVista[]>();
  proveedores = input.required<Proveedor[]>();
  proveedorSel = input('');
  fechaEsperada = input('');
  errores = input<Record<string, string>>({});
  total = input(0);
  guardando = input(false);

  proveedorCambio = output<string>();
  fechaCambio = output<string>();
  quitar = output<number>();
  cambiar = output<{ id: number; delta: number }>();
  fijar = output<{ id: number; cantidad: number }>();
  registrar = output<void>();

  readonly hoyISO = aISO(new Date());
  readonly icono = iconoInsumo;
}
