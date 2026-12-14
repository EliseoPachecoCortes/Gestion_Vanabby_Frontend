import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FechaCortaPipe, MonedaPipe } from '../../../core/fecha-actual.pipe';
import { Pedido } from '../../../core/models/pedidos.models';

const slug = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-');
const CLASE_ESTADO: Record<string, string> = {
  'Entregado': 'est-entregado', 'En reparto': 'est-reparto', 'En preparación': 'est-preparacion', 'Pendiente': 'est-pendiente', 'Cancelado': 'est-cancelado',
};

/** Presentacional: tabla de pedidos con filtro por estado. Emite eventos; no modifica datos. */
@Component({
  selector: 'app-pedidos-tabla',
  imports: [FormsModule, FechaCortaPipe, MonedaPipe],
  templateUrl: './pedidos-tabla.component.html',
})
export class PedidosTablaComponent {
  pedidos = input.required<Pedido[]>();
  estados = input.required<string[]>();
  prioridades = input.required<string[]>();
  soloLectura = input(false);

  estadoCambio = output<{ pedido: Pedido; valor: string }>();
  prioridadCambio = output<{ pedido: Pedido; valor: string }>();
  editar = output<Pedido>();
  cancelar = output<Pedido>();
  ver = output<Pedido>();
  filtroEstadoCambio = output<string>();

  filtroEstado = signal('');
  lista = computed(() => this.pedidos().filter((p) => !this.filtroEstado() || p.estado === this.filtroEstado()));

  cambiarFiltroEstado(estado: string) {
    this.filtroEstado.set(estado);
    this.filtroEstadoCambio.emit(estado);
  }

  claseEstado = (e: string) => CLASE_ESTADO[e] ?? '';
  clasePrioridad = (p: string) => 'pri-' + slug(p);
  /** "Cancelado" solo aparece como opción en pedidos ya cancelados (se cancela con el botón, que pide motivo). */
  opcionesEstado = (p: Pedido) => this.estados().filter((e) => e !== 'Cancelado' || p.estado === 'Cancelado');
}
