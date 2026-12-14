import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { RUTAS_API } from '../../core/api/api.config';
import { ApiService } from '../../core/api/api.service';
import { comprasMock, proveedoresMock } from '../../core/mock/compras.mock';
import { Compra, CompraApi, EstadoCompra, LineaOrden, Proveedor, ProveedorApi, ProveedorForm, RecepcionLinea } from '../../core/models/compras.models';
import { diasPara } from '../../core/utils/fechas';
import { DIAS_POR_CADUCAR, calcularEstado } from '../../core/utils/inventario';
import { AlmacenService } from '../almacen/almacen.service';

function separarNumero(numero: string | null): { numExt: string; numInt: string } {
  const coincidencia = (numero ?? '').match(/^(.*?)\s+Int\.\s+(.+)$/u);
  return coincidencia
    ? { numExt: coincidencia[1].trim(), numInt: coincidencia[2].trim() }
    : { numExt: numero ?? '', numInt: '' };
}

function numeroProveedor(f: Pick<ProveedorForm, 'numExt' | 'numInt'>): string {
  return f.numInt ? `${f.numExt} Int. ${f.numInt}` : f.numExt;
}

export function aProveedor(r: ProveedorApi): Proveedor {
  const numero = separarNumero(r.numero);
  return {
    id: r.proveedorId, nombre: r.nombre, contacto: r.contactoNombre ?? '', telefono: r.telefono ?? '', correo: r.correo ?? '',
    notas: r.notas ?? '', calle: r.calle ?? '', ...numero, colonia: r.colonia ?? '', municipio: r.ciudad ?? '',
    estado: r.estadoGeo ?? '', cp: r.cp ?? '',
  };
}

const aCuerpoProveedor = (f: ProveedorForm) => ({
  nombre: f.nombre, contactoNombre: f.contacto || null, telefono: f.telefono, correo: f.correo, notas: f.notas || null,
  calle: f.calle, numero: numeroProveedor(f), colonia: f.colonia, ciudad: f.municipio, estadoGeo: f.estado, cp: f.cp,
});

export function aCompra(r: CompraApi): Compra {
  return {
    id: r.compraId, proveedorId: r.proveedorId, proveedor: r.nombreProveedor ?? '', creadaEn: r.creadoEn, fechaEsperada: r.fechaEsperada?.slice(0, 10) ?? null,
    estado: r.nombreEstado, total: Number(r.total),
    detalles: r.detalles.map((d) => ({
      ingredienteId: d.ingredienteId, nombre: d.nombreIngrediente ?? '', cantidad: Number(d.cantidad),
      precioUnitario: Number(d.precioUnitario), subtotal: Number(d.subtotal),
    })),
  };
}

/**
 * Proveedores: GET/POST reales contra /api/directorio/proveedores. Compras: solo POST real
 * (/api/operaciones/compras); listado, recepción y cancelación aún no tienen ruta — quedan en mock.
 */
@Injectable({ providedIn: 'root' })
export class ComprasService {
  private api = inject(ApiService);
  private almacen = inject(AlmacenService);

  readonly proveedores = signal<Proveedor[]>([]);
  readonly compras = signal<Compra[]>([]);

  cargar(): void {
    this.almacen.cargar();
    this.api.get<ProveedorApi[]>(RUTAS_API.compras.proveedores, () => proveedoresMock.map((p) => ({ ...p })))
      .subscribe((l) => this.proveedores.set(l.map(aProveedor)));
    this.api.get<CompraApi[]>(RUTAS_API.compras.compras, () => comprasMock.map((c) => ({ ...c })))
      .subscribe((l) => this.compras.set(l.map(aCompra).sort((a, b) => b.id - a.id)));
  }

  /** POST /api/directorio/proveedores | PUT /api/directorio/proveedores/:id (sin PUT real aún: mock). */
  guardarProveedor(id: number | null, f: ProveedorForm): Observable<Proveedor> {
    const cuerpo = aCuerpoProveedor(f);
    void registrarJsonCifrado('[COMPRAS] JSON:', { id, ...cuerpo });
    const mock = (pid: number): ProveedorApi => ({
      proveedorId: pid, nombre: f.nombre, contactoNombre: f.contacto || null, telefono: f.telefono, correo: f.correo, notas: f.notas || null,
      calle: f.calle, numero: numeroProveedor(f), colonia: f.colonia, ciudad: f.municipio, estadoGeo: f.estado, cp: f.cp,
    });
    const peticion = id
      ? this.api.put<ProveedorApi>(RUTAS_API.compras.proveedor(id), cuerpo, () => mock(id))
      : this.api.post<ProveedorApi>(RUTAS_API.compras.proveedores, cuerpo, () => mock(Date.now()));
    return peticion.pipe(
      map(aProveedor),
      tap((p) => this.proveedores.update((l) => (id ? l.map((x) => (x.id === id ? p : x)) : [...l, p]))),
    );
  }

  /** DELETE /api/directorio/proveedores/:id — TODO backend: no existe todavía. */
  eliminarProveedor(id: number): Observable<unknown> {
    void registrarJsonCifrado('[COMPRAS] JSON:', { id });
    return this.api.delete(RUTAS_API.compras.proveedor(id), () => null)
      .pipe(tap(() => this.proveedores.update((l) => l.filter((p) => p.id !== id))));
  }

  /** POST /api/operaciones/compras — ruta real confirmada. */
  registrar(proveedorId: number, fechaEsperada: string | null, lineas: LineaOrden[]): Observable<Compra> {
    const insumos = this.almacen.insumos();
    const detalles = lineas.map((l) => {
      const i = insumos.find((x) => x.id === l.ingredienteId);
      return { ingredienteId: l.ingredienteId, cantidad: l.cantidad, precioUnitario: i?.costo ?? 0 };
    });
    const proveedor = this.proveedores().find((p) => p.id === proveedorId);
    const cuerpo = { proveedorId, fechaEsperada, estadoCompraId: 1, detalles };
    void registrarJsonCifrado('[COMPRAS] JSON:', cuerpo);
    return this.api.post<CompraApi>(RUTAS_API.compras.compras, cuerpo, () => ({
      compraId: Date.now(), proveedorId, nombreProveedor: proveedor?.nombre ?? '',
      creadoEn: new Date().toISOString(), fechaEsperada, nombreEstado: 'Pendiente',
      total: detalles.reduce((s, d) => s + d.cantidad * d.precioUnitario, 0),
      detalles: detalles.map((d) => ({
        ingredienteId: d.ingredienteId, nombreIngrediente: insumos.find((x) => x.id === d.ingredienteId)?.nombre ?? '',
        cantidad: d.cantidad, precioUnitario: d.precioUnitario, subtotal: d.cantidad * d.precioUnitario,
      })),
    })).pipe(map(aCompra), tap((c) => this.compras.update((l) => [c, ...l])));
  }

  /** POST /api/operaciones/compras/:id/recibir — TODO backend: no existe todavía. */
  recibir(id: number, lotes: RecepcionLinea[]): Observable<Compra> {
    const cuerpo = { lotes: lotes.map((l) => ({ ingredienteId: l.ingredienteId, numeroLote: l.numeroLote, fechaCaducidad: l.fechaCaducidad || null })) };
    void registrarJsonCifrado('[COMPRAS] JSON:', { id, ...cuerpo });
    return this.api.post<CompraApi>(RUTAS_API.compras.recibir(id), cuerpo, () => this.aFilaMock(id, 'Recibida'))
      .pipe(map(aCompra), tap((c) => {
        this.cambiarEstadoLocal(id, c.estado);
        this.aplicarRecepcionEnAlmacen(c, lotes);
      }));
  }

  /** PATCH /api/operaciones/compras/:id — TODO backend: no existe todavía. */
  cancelar(id: number): Observable<unknown> {
    void registrarJsonCifrado('[COMPRAS] JSON:', { id, estado: 'Cancelada' });
    return this.api.patch(RUTAS_API.compras.compra(id), { estado: 'Cancelada' }, () => null)
      .pipe(tap(() => this.cambiarEstadoLocal(id, 'Cancelada')));
  }

  private cambiarEstadoLocal(id: number, estado: EstadoCompra) {
    this.compras.update((l) => l.map((c) => (c.id === id ? { ...c, estado } : c)));
  }

  private aFilaMock(id: number, estado: EstadoCompra): CompraApi {
    const actual = this.compras().find((c) => c.id === id);
    return {
      compraId: id, proveedorId: actual?.proveedorId ?? 0, nombreProveedor: actual?.proveedor ?? '',
      creadoEn: actual?.creadaEn ?? new Date().toISOString(), fechaEsperada: actual?.fechaEsperada ?? null, nombreEstado: estado,
      total: actual?.total ?? 0,
      detalles: actual?.detalles.map((d) => ({
        ingredienteId: d.ingredienteId, nombreIngrediente: d.nombre, cantidad: d.cantidad, precioUnitario: d.precioUnitario, subtotal: d.subtotal,
      })) ?? [],
    };
  }

  /** Suma lo recibido a la existencia de cada insumo y adelanta su próxima caducidad si el lote la trae.
   *  Actualiza la señal real de Almacén (no un arreglo mock aparte) con las mismas reglas de almacen.service.ts. */
  private aplicarRecepcionEnAlmacen(c: Compra, lotes: RecepcionLinea[]): void {
    this.almacen.insumos.update((lista) => lista.map((ins) => {
      const detalle = c.detalles.find((d) => d.ingredienteId === ins.id);
      if (!detalle) return ins;
      const cadNueva = lotes.find((l) => l.ingredienteId === ins.id)?.fechaCaducidad;
      const caducidad = cadNueva && (!ins.caducidad || cadNueva < ins.caducidad) ? cadNueva : ins.caducidad;
      const existencia = ins.existencia + detalle.cantidad;
      const dias = caducidad ? diasPara(caducidad) : null;
      return {
        ...ins, existencia, caducidad,
        estado: calcularEstado(existencia, ins.minimo),
        caducado: dias !== null && dias < 0,
        porCaducar: dias !== null && dias >= 0 && dias <= DIAS_POR_CADUCAR,
      };
    }));
  }
}
