/** Modelos de pantalla del tablero de monitoreo. Cada uno se alimenta de una vista/consulta de la BD (ver MonitoreoService). */
export type Periodo = 'hoy' | 'semana' | 'mes';
export type PeriodoTab = Periodo | 'custom';
export type VistaId = 'v-hub' | 'v-pedidos' | 'v-almacen' | 'v-clientes' | 'v-auditoria' | 'v-consumo' | 'v-cliente-detalle' | 'v-seguimiento' | 'v-inspeccion';

export interface KpiPedidos { pend: number; prep: number; ruta: number; inc: number; efi: number; entreg: number; cancel: number; retraso: number; prom: string; }
export interface Tracking { folio: string; cliente: string; hora: string; estado: string; conductor: string; }
export interface Ranking { nombre: string; icono: string; cat: string; ventas: number; stock: number; }
export interface Resena { ini: string; nombre: string; tiempo: string; texto: string; }
export interface Venta { etiquetas: string[]; valores: number[]; total: number; }
export interface Bitacora {
  id: string; fecha: string; hora: string; usuario: string; rol: string; modulo: string; accion: string; sensible: boolean;
  registro: string; anterior: string; nuevo: string; ip: string; dispositivo: string; titulo: string;
}
export interface Paso { nombre: string; hora: string; clase: string; tiempo: string; }
