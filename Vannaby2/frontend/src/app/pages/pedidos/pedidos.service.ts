import { HttpErrorResponse } from '@angular/common/http';
import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, tap, throwError, catchError, of } from 'rxjs';
import { RUTAS_API } from '../../core/api/api.config';
import { ApiService } from '../../core/api/api.service';
import { clientesMock, estadosPedidoMock, pedidosMock, prioridadesMock, productosMock } from '../../core/mock/pedidos.mock';
import {
  CancelacionForm, ClienteApi, ClientePedido, EstadoPedidoApi, ModalidadPedido, Pedido, PedidoApi, PedidoForm,
  PrioridadApi, ProductoApi, ProductoPedido,
} from '../../core/models/pedidos.models';
import { separarNumero } from '../../core/utils/direccion';

/** Tarifa de envío a domicilio. El backend real la guarda en Envio.costoEnvio por pedido. */
export const COSTO_ENVIO = 40;

export function aPedido(r: PedidoApi): Pedido {
  const [fecha, resto] = (r.fechaEntregaProgramada ?? r.fechaPedido).split('T');
  const items = r.detalles.map((d) => ({ productoId: d.productoId, cantidad: d.cantidad, precio: Number(d.precioUnitario) }));
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const costoEnvio = r.envio ? Number(r.envio.costoEnvio) : 0;
  return {
    id: r.pedidoId, folio: 'PED-' + r.pedidoId, clienteId: r.clienteId, cliente: r.nombreCliente ?? '',
    fecha, hora: (resto ?? '00:00').slice(0, 5),
    modalidad: r.envio ? 'A domicilio' : 'Recoger en tienda', estado: r.estadoPedido ?? '', prioridad: r.nombrePrioridad ?? '',
    items, subtotal, costoEnvio, total: subtotal + costoEnvio,
    motivoCancelacion: r.motivoCancelacion ?? undefined, comentario: r.comentarioCancelacion ?? undefined,
  };
}
export function aCliente(r: ClienteApi): ClientePedido {
  return {
    id: r.clienteId, nombre: [r.nombre, r.apPaterno, r.apMaterno].filter(Boolean).join(' '), telefono: r.telefono ?? '',
    direccionId: r.direccionId ?? null, calle: r.calle ?? '', numExt: r.numero ?? '', colonia: r.colonia ?? '', municipio: r.ciudad ?? '', estado: r.estadoGeo ?? '', cp: r.cp ?? '',
  };
}
/**
 * Pedidos y catálogos. GET /api/clientes y /api/productos ya existen en el backend real;
 * GET de pedidos y los catálogos de estado/prioridad aún no (quedan en modo mock).
 */
@Injectable({ providedIn: 'root' })
export class PedidosService {
  private api = inject(ApiService);

  readonly pedidos = signal<Pedido[]>([]);
  readonly clientes = signal<ClientePedido[]>([]);
  readonly productos = signal<ProductoPedido[]>([]);
  readonly estados = signal<string[]>([]);
  readonly prioridades = signal<string[]>([]);
  readonly cargando = signal(false);

  // Catálogos tal como los entrega el origen de datos (mock hoy, backend después); de aquí salen los IDs.
  private readonly catEstados = signal<EstadoPedidoApi[]>([]);
  private readonly catPrioridades = signal<PrioridadApi[]>([]);

  private idEstado = (n: string) => this.catEstados().find((e) => e.nombreEstado === n)?.estadoPedidoId;
  private idPrioridad = (n: string) => this.catPrioridades().find((p) => p.nombrePrioridad === n)?.prioridadId;

  /** GET /api/operaciones/pedidos (sin backend aún) + GET /api/clientes y /api/productos (reales) + catálogos (mock). */
  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      pedidos: this.api.get<PedidoApi[]>(RUTAS_API.pedidos.pedidos, () => pedidosMock.map((p) => ({ ...p }))).pipe(
        catchError(error =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of([] as PedidoApi[])
            : throwError(() => error)
        )
      ),
      clientes: this.api.get<ClienteApi[]>(RUTAS_API.pedidos.clientes, () => clientesMock),
      productos: this.api.get<ProductoApi[]>(RUTAS_API.pedidos.productos, () => productosMock),
      estados: this.api.get<EstadoPedidoApi[]>(RUTAS_API.pedidos.estados, () => estadosPedidoMock),
      prioridades: this.api.get<PrioridadApi[]>(RUTAS_API.pedidos.prioridades, () => prioridadesMock),
    }).subscribe({
      next: (d) => {
        this.pedidos.set(d.pedidos.map(aPedido).sort((a, b) => b.id - a.id));
        this.clientes.set(d.clientes.map(aCliente));
        this.productos.set(d.productos.map((p) => ({ id: p.productoId, nombre: p.nombre, precio: Number(p.precio) })));
        this.catEstados.set(d.estados);
        this.catPrioridades.set(d.prioridades);
        this.estados.set(d.estados.map((e) => e.nombreEstado));
        this.prioridades.set(d.prioridades.map((p) => p.nombrePrioridad));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  cliente(id: number) { return this.clientes().find((c) => c.id === id); }
  producto(id: number) { return this.productos().find((p) => p.id === id); }

  /** POST /api/operaciones/pedidos — ruta real confirmada, aunque el DAO aún no procesa detalles/envío en una sola transacción. */
  crear(f: PedidoForm): Observable<Pedido> {
    if (this.idPrioridad(f.prioridad) === undefined) return this.prioridadInexistente(f.prioridad);
    const cuerpo = this.aCuerpo(f);
    void registrarJsonCifrado('[PEDIDOS] JSON:', cuerpo);
    return this.api.post<PedidoApi>(RUTAS_API.pedidos.crear, cuerpo, () => this.aFilaMock(Date.now(), f, 'Pendiente'))
      .pipe(map(aPedido), tap((p) => this.pedidos.update((l) => [p, ...l])));
  }

  /** PUT /api/operaciones/pedidos/:id — TODO backend: no existe todavía. */
  actualizar(id: number, f: PedidoForm): Observable<Pedido> {
    if (this.idPrioridad(f.prioridad) === undefined) return this.prioridadInexistente(f.prioridad);
    const cuerpo = this.aCuerpo(f);
    void registrarJsonCifrado('[PEDIDOS] JSON:', { id, ...cuerpo });
    const estadoPrevio = this.pedidos().find((p) => p.id === id)?.estado ?? 'Pendiente';
    return this.api.put<PedidoApi>(RUTAS_API.pedidos.pedido(id), cuerpo, () => this.aFilaMock(id, f, estadoPrevio))
      .pipe(map(aPedido), tap((p) => this.reemplazar(p)));
  }

  /** PATCH /api/operaciones/pedidos/:id/estado — TODO backend: no existe todavía. */
  cambiarEstado(id: number, estado: string): Observable<Pedido> {
    const estadoPedidoId = this.idEstado(estado);
    if (estadoPedidoId === undefined) return throwError(() => new Error(`El estado «${estado}» no existe en el catálogo.`));
    const cuerpo = { estadoPedidoId };
    void registrarJsonCifrado('[PEDIDOS] JSON:', { id, ...cuerpo });
    return this.api.patch<PedidoApi>(RUTAS_API.pedidos.estado(id), cuerpo, () => this.aFilaDesdeActual(id, { estado }))
      .pipe(map(aPedido), tap((p) => this.reemplazar(p)));
  }

  /** PATCH /api/operaciones/pedidos/:id/prioridad — TODO backend: no existe todavía. */
  cambiarPrioridad(id: number, prioridad: string): Observable<Pedido> {
    const prioridadId = this.idPrioridad(prioridad);
    if (prioridadId === undefined) return this.prioridadInexistente(prioridad);
    const cuerpo = { prioridadId };
    void registrarJsonCifrado('[PEDIDOS] JSON:', { id, ...cuerpo });
    return this.api.patch<PedidoApi>(RUTAS_API.pedidos.prioridad(id), cuerpo, () => this.aFilaDesdeActual(id, { prioridad }))
      .pipe(map(aPedido), tap((p) => this.reemplazar(p)));
  }

  /** POST /api/operaciones/pedidos/:id/cancelar — TODO backend: no existe todavía. */
  cancelar(id: number, c: CancelacionForm): Observable<Pedido> {
    void registrarJsonCifrado('[PEDIDOS] JSON:', { id, ...c });
    return this.api.post<PedidoApi>(RUTAS_API.pedidos.cancelar(id), c, () => this.aFilaDesdeActual(id, { estado: 'Cancelado', motivoCancelacion: c.motivo, comentarioCancelacion: c.comentario }))
      .pipe(map(aPedido), tap((p) => this.reemplazar(p)));
  }

  private prioridadInexistente(prioridad: string) {
    return throwError(() => new Error(`La prioridad «${prioridad}» no existe en el catálogo.`));
  }

  private reemplazar(p: Pedido) { this.pedidos.update((l) => l.map((x) => (x.id === p.id ? p : x))); }

  private aCuerpo(f: PedidoForm) {
    const dir = this.cliente(f.clienteId)?.direccionId ?? null;
    return {
      clienteId: f.clienteId, prioridadId: this.idPrioridad(f.prioridad), fechaEntregaProgramada: `${f.fecha}T${f.hora}`,
      detalles: f.items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
      envio: f.modalidad === 'A domicilio' ? { direccionId: dir, costoEnvio: COSTO_ENVIO } : null,
    };
  }

  private aFilaMock(id: number, f: PedidoForm, estado: string): PedidoApi {
    const modalidad: ModalidadPedido = f.modalidad;
    return {
      pedidoId: id, clienteId: f.clienteId, nombreCliente: this.cliente(f.clienteId)?.nombre ?? '',
      estadoPedidoId: this.idEstado(estado) ?? 0, estadoPedido: estado, prioridadId: this.idPrioridad(f.prioridad) ?? 0, nombrePrioridad: f.prioridad,
      fechaPedido: new Date().toISOString(), fechaEntregaProgramada: `${f.fecha}T${f.hora}:00`, ventaId: id,
      detalles: f.items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad, precioUnitario: i.precio })),
      envio: modalidad === 'A domicilio' ? { envioId: id, direccionId: this.cliente(f.clienteId)?.direccionId ?? 0, costoEnvio: COSTO_ENVIO } : null,
    };
  }

  /** Reconstruye la fila "API" a partir del pedido que ya está en memoria (this.pedidos()), aplicando solo lo que cambió. Evita depender de un arreglo mock aparte para estas acciones parciales. */
  private aFilaDesdeActual(id: number, cambios: { estado?: string; prioridad?: string; motivoCancelacion?: string; comentarioCancelacion?: string }): PedidoApi {
    const actual = this.pedidos().find((p) => p.id === id);
    const estado = cambios.estado ?? actual?.estado ?? 'Pendiente';
    const prioridad = cambios.prioridad ?? actual?.prioridad ?? 'Normal';
    return {
      pedidoId: id, clienteId: actual?.clienteId ?? 0, nombreCliente: actual?.cliente ?? '',
      estadoPedidoId: this.idEstado(estado) ?? 0, estadoPedido: estado, prioridadId: this.idPrioridad(prioridad) ?? 0, nombrePrioridad: prioridad,
      fechaPedido: new Date().toISOString(), fechaEntregaProgramada: actual ? `${actual.fecha}T${actual.hora}:00` : null, ventaId: id,
      detalles: actual?.items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad, precioUnitario: i.precio })) ?? [],
      envio: actual && actual.modalidad === 'A domicilio'
        ? { envioId: id, direccionId: this.cliente(actual.clienteId)?.direccionId ?? 0, costoEnvio: actual.costoEnvio }
        : null,
      motivoCancelacion: cambios.motivoCancelacion ?? actual?.motivoCancelacion ?? null,
      comentarioCancelacion: cambios.comentarioCancelacion ?? actual?.comentario ?? null,
    };
  }
}
