import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Component, OnDestroy, OnInit, ViewEncapsulation, inject, signal } from '@angular/core';
import { BootstrapCssService } from '../../core/bootstrap-css.service';
import { Insumo, InsumoForm } from '../../core/models/almacen.models';
import { VanabbyService } from '../../core/vanabby.service';
import { VbShellComponent } from '../../shared/ui/vb-shell.component';
import { AlmacenService } from './almacen.service';
import { EliminarInsumoModalComponent } from './components/eliminar-insumo-modal.component';
import { InsumoDetalleComponent } from './components/insumo-detalle.component';
import { InsumoFormComponent } from './components/insumo-form.component';
import { InsumosListaComponent } from './components/insumos-lista.component';
import { ResumenAlmacenComponent } from './components/resumen-almacen.component';

import { validarIdentificador } from '../../core/utils/validaciones';

type Vista = 'listado' | 'detalle' | 'formulario';

/**
 * CONTROLADOR de Almacén: decide qué vista se muestra y coordina servicio ↔ componentes.
 * No contiene datos ni marcado de tablas/formularios (eso vive en components/ y en el servicio).
 */
@Component({
  selector: 'app-almacen',
  imports: [
    VbShellComponent, ResumenAlmacenComponent, InsumosListaComponent, EliminarInsumoModalComponent,
    InsumoDetalleComponent, InsumoFormComponent,
  ],
  templateUrl: './almacen.page.html',
  styleUrl: './almacen.page.css',
  encapsulation: ViewEncapsulation.None,
})
export class AlmacenPage implements OnInit, OnDestroy {
  private bootstrapCss = inject(BootstrapCssService);
  private v = inject(VanabbyService);
  readonly svc = inject(AlmacenService);

  vista = signal<Vista>('listado');
  seleccionado = signal<Insumo | null>(null);
  editando = signal(false);
  guardando = signal(false);
  eliminando = signal<Insumo | null>(null);

  ngOnInit() { this.bootstrapCss.enable(); this.svc.cargar(); }
  ngOnDestroy() { this.bootstrapCss.disable(); }

  mostrarVista(v: Vista) { this.vista.set(v); window.scrollTo(0, 0); }

  ver(i: Insumo) {
    void registrarJsonCifrado('[ALMACEN - Detalle] JSON:', i);
    this.seleccionado.set(i);
    this.mostrarVista('detalle');
    this.v.toast(`Detalle del insumo «${i.nombre}» consultado.`, 'consultar');
  }

  abrirFormulario(i?: Insumo) {
    this.editando.set(!!i);
    this.seleccionado.set(i ?? null);
    this.mostrarVista('formulario');
  }

  confirmarConsulta(consulta: { termino: string; resultados: number }) {
    const detalle = consulta.termino ? ` para «${consulta.termino}»` : '';
    this.v.toast(`Consulta de almacén completada${detalle}: ${consulta.resultados} insumo(s) encontrado(s).`, 'consultar');
  }

  guardar(f: InsumoForm) {
    if (this.guardando()) return;

    const i = this.editando() ? this.seleccionado() : null;
    const peticion = i ? this.svc.actualizar(i.id, f) : this.svc.crear(f);
    this.guardando.set(true);
    peticion.subscribe({
      next: (n) => {
        this.guardando.set(false);
        this.svc.cargar();
        this.v.toast(i ? `Insumo «${n.nombre}» actualizado correctamente.` : `Insumo «${n.nombre}» registrado correctamente en el almacén.`, i ? 'actualizar' : 'crear');
        this.mostrarVista('listado');
      },
      error: () => this.guardando.set(false),
    });
  }

  confirmarEliminar(i: Insumo) {
    if (!validarIdentificador(i.id)) {
      this.v.toast('El identificador del insumo no es válido.', 'error');
      return;
    }

    this.svc.eliminar(i.id).subscribe(() => {
      this.svc.cargar();
      this.v.toast(`Insumo «${i.nombre}» eliminado correctamente.`, 'eliminar');
      this.eliminando.set(null);
    });
  }
}
