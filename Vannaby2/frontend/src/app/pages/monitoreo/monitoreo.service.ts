import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { RUTAS_API } from '../../core/api/api.config';
import { ApiService } from '../../core/api/api.service';
import {
  bitacoraMock, demandaMock, historialClienteMock, kpisPedidosPorPeriodoMock, materiaCriticaMock, pasosMock, porCaducarMock,
  proveedoresTiempoMock, rankingMock, resenasMock, trackingMock, ventasPorPeriodoMock,
} from '../../core/mock/monitoreo.mock';
import { Bitacora, KpiPedidos, Paso, Periodo, Ranking, Resena, Tracking, Venta } from '../../core/models/monitoreo.models';

const PERIODOS: Periodo[] = ['hoy', 'semana', 'mes'];
const FACTOR: Record<Periodo, number> = { hoy: 1, semana: 6.5, mes: 27 };
const KPI_VACIO: KpiPedidos = { pend: 0, prep: 0, ruta: 0, inc: 0, efi: 0, entreg: 0, cancel: 0, retraso: 0, prom: '—' };
const VENTA_VACIA: Venta = { etiquetas: [], valores: [], total: 0 };
const porPeriodo = <T>(v: T): Record<Periodo, T> => ({ hoy: v, semana: v, mes: v });

/**
 * Datos de solo lectura del tablero. NINGUNA de estas rutas existe hoy en el backend (no hay servlet
 * de reportes/auditoría) — quedan en modo mock (environment.usarMock = true) hasta que se implemente
 * esa capa en el servidor. Cuando exista, basta con apagar usarMock; este archivo no cambia.
 */
@Injectable({ providedIn: 'root' })
export class MonitoreoService {
  private api = inject(ApiService);

  readonly kpis = signal<Record<Periodo, KpiPedidos>>(porPeriodo(KPI_VACIO));
  readonly tracking = signal<Tracking[]>([]);
  readonly ranking = signal<Record<Periodo, Ranking[]>>(porPeriodo([]));
  readonly materiaCritica = signal<[string, number][]>([]);
  readonly porCaducar = signal<[string, string, string][]>([]);
  readonly resenas = signal<Resena[]>([]);
  readonly ventas = signal<Record<Periodo, Venta>>(porPeriodo(VENTA_VACIA));
  readonly demanda = signal<number[][]>([]);
  readonly bitacora = signal<Bitacora[]>([]);
  readonly historialCliente = signal<string[][]>([]);
  readonly proveedoresTiempo = signal<[string, string, number, string][]>([]);
  readonly pasos = signal<Paso[]>([]);

  /** Carga todo el tablero. Se imprime un resumen de las consultas disparadas al entrar a la pantalla. */
  cargar(): void {
    void registrarJsonCifrado('[MONITOREO] JSON:', {
      consultas: Object.values(RUTAS_API.monitoreo),
      periodos: PERIODOS,
    });

    const porCadaPeriodo = <T>(ruta: string, mock: (p: Periodo) => T) =>
      forkJoin(PERIODOS.map((p) => this.api.get<T>(ruta, () => mock(p), { periodo: p })));
    const aRecord = <T>(l: T[]): Record<Periodo, T> => ({ hoy: l[0], semana: l[1], mes: l[2] });

    porCadaPeriodo<KpiPedidos>(RUTAS_API.monitoreo.kpis, (p) => kpisPedidosPorPeriodoMock[p]).subscribe((l) => this.kpis.set(aRecord(l)));
    porCadaPeriodo<Ranking[]>(RUTAS_API.monitoreo.ranking, (p) => rankingMock.map((r) => ({ ...r, ventas: Math.round(r.ventas * FACTOR[p]) })))
      .subscribe((l) => this.ranking.set(aRecord(l)));
    porCadaPeriodo<Venta>(RUTAS_API.monitoreo.ventas, (p) => ventasPorPeriodoMock[p]).subscribe((l) => this.ventas.set(aRecord(l)));

    this.api.get<Tracking[]>(RUTAS_API.monitoreo.seguimiento, () => trackingMock).subscribe((v) => this.tracking.set(v));
    this.api.get<[string, number][]>(RUTAS_API.monitoreo.materiaCritica, () => materiaCriticaMock).subscribe((v) => this.materiaCritica.set(v));
    this.api.get<[string, string, string][]>(RUTAS_API.monitoreo.porCaducar, () => porCaducarMock).subscribe((v) => this.porCaducar.set(v));
    this.api.get<Resena[]>(RUTAS_API.monitoreo.resenas, () => resenasMock).subscribe((v) => this.resenas.set(v));
    this.api.get<number[][]>(RUTAS_API.monitoreo.demanda, () => demandaMock).subscribe((v) => this.demanda.set(v));
    this.api.get<Bitacora[]>(RUTAS_API.monitoreo.auditoria, () => bitacoraMock).subscribe((v) => this.bitacora.set(v));
    this.api.get<string[][]>(RUTAS_API.monitoreo.historialClientes, () => historialClienteMock).subscribe((v) => this.historialCliente.set(v));
    this.api.get<[string, string, number, string][]>(RUTAS_API.monitoreo.tiemposProveedores, () => proveedoresTiempoMock).subscribe((v) => this.proveedoresTiempo.set(v));
    this.api.get<Paso[]>(RUTAS_API.monitoreo.pasos, () => pasosMock).subscribe((v) => this.pasos.set(v));
  }
}
