import { EstadoInsumo } from '../models/almacen.models';

/** Regla única de estado de existencias (antes estaba escrita a mano en cada insumo). */
export function calcularEstado(existencia: number, minimo: number): EstadoInsumo {
  if (existencia <= minimo * 0.5) return 'Crítico';
  if (existencia <= minimo) return 'Bajo';
  return 'Disponible';
}
export const DIAS_POR_CADUCAR = 7;

export const ESTILO_ESTADO: Record<EstadoInsumo, string> = {
  Disponible: 'estado-disponible',
  Bajo: 'estado-bajo',
  Crítico: 'estado-critico',
};

import { Insumo } from '../models/almacen.models';

const ICONO_CATEGORIA: Record<string, string> = {
  Harinas: 'bi-flower1', Endulzantes: 'bi-droplet', Lácteos: 'bi-cup-hot', Huevos: 'bi-egg-fried',
  Chocolates: 'bi-droplet-half', Esencias: 'bi-stars', Otros: 'bi-archive',
};
/** Icono de Bootstrap Icons según la categoría (la BD no guarda iconos). */
export const iconoInsumo = (i: Insumo): string => ICONO_CATEGORIA[i.categoria] ?? 'bi-archive';
export const claseStock = (i: Insumo): string => (i.estado === 'Crítico' ? 'badge-red' : i.estado === 'Bajo' ? 'badge-orange' : 'badge-green');
