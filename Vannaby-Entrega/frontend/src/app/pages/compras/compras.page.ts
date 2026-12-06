import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Component, OnInit, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { Compra, LineaOrden, Proveedor, ProveedorForm, RecepcionLinea } from '../../core/models/compras.models';
import { VanabbyService } from '../../core/vanabby.service';
import { VbConfirmComponent } from '../../shared/ui/vb-confirm.component';
import { VbShellComponent } from '../../shared/ui/vb-shell.component';
import { AlmacenService } from '../almacen/almacen.service';
import { ComprasService } from './compras.service';
import { validarOrdenCampos } from './validaciones';
import { validarIdentificador, validarDecimal } from '../../core/utils/validaciones';
import { HistorialComprasComponent } from './components/historial-compras.component';
import { InsumosPanelComponent } from './components/insumos-panel.component';
import { LineaVista, OrdenCompraComponent } from './components/orden-compra.component';
import { ProveedorFormModalComponent } from './components/proveedor-form-modal.component';
import { ProveedoresListaModalComponent } from './components/proveedores-lista-modal.component';
import { RecibirCompraModalComponent } from './components/recibir-compra-modal.component';

/**
 * CONTROLADOR de Compras. Conserva el estado de la orden en construcción y los modales abiertos;
 * los datos viven en ComprasService / AlmacenService y el marcado en components/.
 */
@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [
    VbShellComponent, VbConfirmComponent, InsumosPanelComponent, OrdenCompraComponent, HistorialComprasComponent,
    ProveedorFormModalComponent, ProveedoresListaModalComponent, RecibirCompraModalComponent,
  ],
  templateUrl: './compras.page.html',
  styleUrl: './compras.page.css',
  encapsulation: ViewEncapsulation.None,
})
export class ComprasPage implements OnInit {
  readonly svc = inject(ComprasService);
  readonly almacen = inject(AlmacenService);
  readonly auth = inject(AuthService);
  private v = inject(VanabbyService);

  // Orden en construcción
  orden = signal<LineaOrden[]>([]);
  proveedorSel = signal('');
  fechaEsperada = signal('');
  guardando = signal(false);
  erroresOrden = signal<Record<string, string>>({});

  lineas = computed<LineaVista[]>(() =>
    this.orden().flatMap((o) => {
      const insumo = this.almacen.insumos().find((i) => i.id === o.ingredienteId);
      return insumo ? [{ ...o, insumo }] : [];
    }),
  );
  total = computed(() => this.lineas().reduce((s, l) => s + l.cantidad * l.insumo.costo, 0));

  // Modales
  formProveedor = signal<{ editando: Proveedor | null } | null>(null);
  listaAbierta = signal(false);
  eliminando = signal<Proveedor | null>(null);
  recibiendo = signal<Compra | null>(null);

  ngOnInit() { this.svc.cargar(); }

  verProveedores() {
    void registrarJsonCifrado('[COMPRAS - Proveedores] JSON:', this.svc.proveedores());
    this.listaAbierta.set(true);
    this.v.toast(`Listado de proveedores consultado: ${this.svc.proveedores().length} proveedor(es).`, 'consultar');
  }

  confirmarConsultaInsumos(consulta: { termino: string; resultados: number }) {
    const detalle = consulta.termino ? ` para «${consulta.termino}»` : '';
    this.v.toast(`Consulta de insumos completada${detalle}: ${consulta.resultados} resultado(s).`, 'consultar');
  }

  filtrarCompras(estado: string) {
    const cantidad = this.svc.compras().filter((c) => !estado || c.estado === estado).length;
    this.v.toast(estado
      ? `Filtro aplicado: ${cantidad} compra(s) con estado «${estado}».`
      : `Filtro aplicado: se muestran las ${cantidad} compras.`, 'consultar');
  }

  // ---------- Orden ----------
  agregar(id: number) {
    this.orden.update((l) => (l.some((x) => x.ingredienteId === id)
      ? l.map((x) => (x.ingredienteId === id ? { ...x, cantidad: x.cantidad + 1 } : x))
      : [...l, { ingredienteId: id, cantidad: 1 }]));
    this.revisarErroresOrden();
  }
  cambiar(id: number, delta: number) { this.fijar(id, Math.max(0, (this.orden().find((x) => x.ingredienteId === id)?.cantidad ?? 0) + delta)); }
  /** Cantidad <= 0 equivale a quitar el renglón. */
  fijar(id: number, cantidad: number) {
    if (!validarDecimal(cantidad)) {
      this.erroresOrden.update((errores) => ({ ...errores, lineas: 'Introduce una cantidad válida para el insumo.' }));
      return;
    }

    this.orden.update((l) => l.map((x) => (x.ingredienteId === id ? { ...x, cantidad } : x)).filter((x) => x.cantidad > 0));
    this.revisarErroresOrden();
  }
  quitar(id: number) {
    this.orden.update((l) => l.filter((x) => x.ingredienteId !== id));
    this.revisarErroresOrden();
  }

  cambiarProveedor(valor: string) {
    this.proveedorSel.set(valor);
    this.revisarErroresOrden();
  }

  cambiarFecha(valor: string) {
    this.fechaEsperada.set(valor);
    this.revisarErroresOrden();
  }

  revisarErroresOrden() {
    if (!Object.keys(this.erroresOrden()).length) return;
    this.erroresOrden.set(validarOrdenCampos(this.proveedorSel(), this.fechaEsperada(), this.orden()));
  }

  registrarCompra() {
  if (this.guardando()) return;

  const errores = validarOrdenCampos(
    this.proveedorSel(),
    this.fechaEsperada(),
    this.orden()
  );

  this.erroresOrden.set(errores);

  if (Object.keys(errores).length) {
    return;
  }

  if (!this.svc.proveedores().some(
    p => String(p.id) === this.proveedorSel()
  )) {
    this.erroresOrden.set({ proveedor: 'El proveedor seleccionado ya no existe. Elige otro.' });
    return;
  }

  if (this.orden().some(l => !this.almacen.insumos().some(
    i => i.id === l.ingredienteId && validarDecimal(i.costo)
  ))) {
    this.erroresOrden.set({ lineas: 'Hay insumos inexistentes o con costos inválidos. Quita o corrige esos renglones.' });
    return;
  }

  this.erroresOrden.set({});
  this.guardando.set(true);
  const cuerpo = { proveedorId: Number(this.proveedorSel()) || null, fechaEsperada: this.fechaEsperada() || null, items: this.orden() };
  void registrarJsonCifrado('[COMPRAS] JSON:', cuerpo);
  this.svc.registrar(Number(this.proveedorSel()), this.fechaEsperada() || null, this.orden()).subscribe({
    next: (c) => {
      this.guardando.set(false);
      this.svc.cargar();
      this.v.toast(`Compra CMP-${c.id} registrada correctamente con ${c.proveedor} por ${this.v.moneda(c.total)}. Queda pendiente de recibir.`, 'crear');
      this.orden.set([]); this.proveedorSel.set(''); this.fechaEsperada.set('');
      this.erroresOrden.set({});
    },
    error: () => this.guardando.set(false),
  });
}

  recibir(c: Compra, lotes: RecepcionLinea[]) {
    this.svc.recibir(c.id, lotes).subscribe(() => {
      this.svc.cargar();
      this.recibiendo.set(null);
      this.v.toast(`Compra CMP-${c.id} recibida correctamente; existencias actualizadas en el almacén.`, 'actualizar');
    });
  }

  cancelarCompra(c: Compra) {
    if (!validarIdentificador(c.id) || c.estado !== 'Pendiente') {
      this.v.toast('La compra no se puede cancelar.', 'error');
      return;
    }

    if (!confirm(`¿Cancelar la compra CMP-${c.id} con ${c.proveedor}?`)) return;
    this.svc.cancelar(c.id).subscribe(() => {
      this.svc.cargar();
      this.v.toast(`Compra CMP-${c.id} cancelada correctamente.`, 'eliminar');
    });
  }

  // ---------- Proveedores ----------
  abrirFormProveedor(p: Proveedor | null = null) { this.formProveedor.set({ editando: p }); }

  guardarProveedor(editando: Proveedor | null, f: ProveedorForm) {
    this.svc.guardarProveedor(editando?.id ?? null, f).subscribe(() => {
      this.svc.cargar();
      this.formProveedor.set(null);
      this.v.toast(editando ? 'Proveedor actualizado correctamente.' : 'Proveedor registrado correctamente.', editando ? 'actualizar' : 'crear');
    });
  }

  confirmarEliminar(p: Proveedor) {
    if (!validarIdentificador(p.id)) {
      this.v.toast('El identificador del proveedor no es válido.', 'error');
      return;
    }

    this.svc.eliminarProveedor(p.id).subscribe(() => {
      this.svc.cargar();
      this.eliminando.set(null);
      this.v.toast(`Proveedor «${p.nombre}» eliminado correctamente.`, 'eliminar');
    });
  }
}
