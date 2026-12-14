import { Bitacora, KpiPedidos, Paso, Periodo, Ranking, Resena, Tracking, Venta } from '../models/monitoreo.models';

const KPI_VACIO: KpiPedidos = { pend: 0, prep: 0, ruta: 0, inc: 0, efi: 0, entreg: 0, cancel: 0, retraso: 0, prom: '—' };
export const kpisPedidosPorPeriodoMock: Record<Periodo, KpiPedidos> = {
  hoy: { ...KPI_VACIO }, semana: { ...KPI_VACIO }, mes: { ...KPI_VACIO },
};

/** "Base de datos" en memoria; solo se usa con environment.usarMock = true. Vacíos: se llenan al conectar el backend. */
export const trackingMock: Tracking[] = [];
export const rankingMock: Ranking[] = [];
export const materiaCriticaMock: [string, number][] = [];
export const porCaducarMock: [string, string, string][] = [];
export const resenasMock: Resena[] = [];

const VENTA_VACIA: Venta = { etiquetas: [], valores: [], total: 0 };
export const ventasPorPeriodoMock: Record<Periodo, Venta> = {
  hoy: { ...VENTA_VACIA }, semana: { ...VENTA_VACIA }, mes: { ...VENTA_VACIA },
};

/** Intensidad 0-4 por día (Lun-Dom) y franja horaria (8h..22h). Vacío: se llena desde la BD. */
export const demandaMock: number[][] = [];

export const bitacoraMock: Bitacora[] = [];
export const historialClienteMock: string[][] = [];
export const proveedoresTiempoMock: [string, string, number, string][] = [];
export const pasosMock: Paso[] = [];
