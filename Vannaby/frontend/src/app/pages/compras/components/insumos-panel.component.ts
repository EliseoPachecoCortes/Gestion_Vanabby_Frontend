import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Insumo } from '../../../core/models/almacen.models';
import { MonedaPipe } from '../../../core/fecha-actual.pipe';
import { normalizarTexto } from '../../../core/utils/fechas';
import { claseStock, iconoInsumo } from '../../../core/utils/inventario';

/** Presentacional: catálogo de insumos con buscador; emite el id del insumo a agregar. */
@Component({ selector: 'app-insumos-panel', imports: [FormsModule, MonedaPipe], templateUrl: './insumos-panel.component.html' })
export class InsumosPanelComponent {
  insumos = input.required<Insumo[]>();
  agregar = output<number>();
  consultaAplicada = output<{ termino: string; resultados: number }>();
  busqueda = signal('');
  filtrados = computed(() => this.insumos().filter((i) => normalizarTexto(i.nombre).includes(normalizarTexto(this.busqueda()))));
  readonly icono = iconoInsumo;
  readonly claseStock = claseStock;

  consultar() {
    this.consultaAplicada.emit({ termino: this.busqueda().trim(), resultados: this.filtrados().length });
  }
}
