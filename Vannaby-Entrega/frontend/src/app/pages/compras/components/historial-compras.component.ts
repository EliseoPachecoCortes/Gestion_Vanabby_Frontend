import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FechaCortaPipe, MonedaPipe } from '../../../core/fecha-actual.pipe';
import { Compra, EstadoCompra } from '../../../core/models/compras.models';

@Component({
  selector: 'app-historial-compras',
  imports: [FormsModule, FechaCortaPipe, MonedaPipe],
  template: `
    <section class="card tabla-card">
      <div class="tabla-head">
        <h2>Compras recientes <span class="badge badge-lilac">{{ compras().length }}</span></h2>
        <div class="tabla-head__tools">
          <select class="mini-select" aria-label="Filtrar por estado" [ngModel]="filtro()" (ngModelChange)="cambiarFiltro($event)">
            <option value="">Todos los estados</option>
            @for (e of estados; track e) { <option [value]="e">{{ e }}</option> }
          </select>
        </div>
      </div>
      <div class="tabla-wrap zona-datos">
      <table class="tabla">
        <thead><tr><th>Folio</th><th>Proveedor</th><th>Registrada</th><th>Entrega esperada</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>
          @for (c of visibles(); track c.id) {
            <tr>
              <td><strong>CMP-{{ c.id }}</strong></td>
              <td>{{ c.proveedor }}</td>
              <td>{{ c.creadaEn.slice(0, 10) | fechaCorta }}</td>
              <td>{{ c.fechaEsperada ? (c.fechaEsperada | fechaCorta) : '—' }}</td>
              <td><strong>{{ c.total | moneda }}</strong></td>
              <td><span [class]="'badge ' + clase[c.estado]">{{ c.estado }}</span></td>
              <td class="acciones">
                @if (c.estado === 'Pendiente') {
                  <button class="btn-icon" title="Recibir mercancía" (click)="recibir.emit(c)"><i class="bi bi-box-arrow-in-down" aria-hidden="true"></i></button>
                  <button class="btn-icon" title="Cancelar compra" (click)="cancelar.emit(c)"><i class="bi bi-x-circle" aria-hidden="true"></i></button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="muted" style="text-align:center;padding:24px">Sin compras para este filtro.</td></tr>
          }
        </tbody>
      </table>
      </div>
    </section>`,
})
export class HistorialComprasComponent {
  compras = input.required<Compra[]>();
  recibir = output<Compra>();
  cancelar = output<Compra>();
  filtroCambio = output<string>();
  readonly estados: EstadoCompra[] = ['Pendiente', 'Recibida', 'Cancelada'];
  readonly clase: Record<EstadoCompra, string> = { Pendiente: 'badge-orange', Recibida: 'badge-green', Cancelada: 'badge-red' };
  filtro = signal('');
  visibles = computed(() => this.compras().filter((c) => !this.filtro() || c.estado === this.filtro()));

  cambiarFiltro(estado: string) {
    this.filtro.set(estado);
    this.filtroCambio.emit(estado);
  }
}
