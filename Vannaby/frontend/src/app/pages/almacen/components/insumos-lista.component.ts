import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Insumo } from '../../../core/models/almacen.models';
import { normalizarTexto } from '../../../core/utils/fechas';
import { ESTILO_ESTADO } from '../../../core/utils/inventario';

const POR_PAGINA = 8;

/** Presentacional: búsqueda, tabla y paginación. No conoce el servicio; emite eventos al controlador. */
@Component({
  selector: 'app-insumos-lista',
  imports: [FormsModule],
  templateUrl: './insumos-lista.component.html',
})
export class InsumosListaComponent {
  insumos = input.required<Insumo[]>();
  cargando = input(false);
  agregar = output<void>();
  ver = output<Insumo>();
  editar = output<Insumo>();
  eliminar = output<Insumo>();
  consultaAplicada = output<{ termino: string; resultados: number }>();

  readonly estilosEstado = ESTILO_ESTADO;
  busqueda = signal('');
  pagina = signal(1);

  visibles = computed(() => {
    const q = normalizarTexto(this.busqueda());
    return this.insumos().filter((i) => normalizarTexto(`${i.nombre} ${i.categoria}`).includes(q));
  });
  totalPaginas = computed(() => Math.max(1, Math.ceil(this.visibles().length / POR_PAGINA)));
  /** Si se elimina el último elemento de la última página, la vista retrocede sola. */
  readonly paginaSegura = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  paginas = computed(() => Array.from({ length: this.totalPaginas() }, (_, i) => i + 1));
  paginados = computed(() => {
    const ini = (this.paginaSegura() - 1) * POR_PAGINA;
    return this.visibles().slice(ini, ini + POR_PAGINA);
  });
  contador = computed(() => {
    const n = this.visibles().length;
    if (!n) return 'Sin resultados';
    const ini = (this.paginaSegura() - 1) * POR_PAGINA + 1;
    return `Mostrando ${ini}–${ini + this.paginados().length - 1} de ${n} insumos`;
  });

  buscar(q: string) { this.busqueda.set(q); this.pagina.set(1); }
  consultar(ev: Event) {
    ev.preventDefault();
    this.consultaAplicada.emit({ termino: this.busqueda().trim(), resultados: this.visibles().length });
  }
  irA(p: number) { this.pagina.set(Math.min(Math.max(1, p), this.totalPaginas())); }
}
