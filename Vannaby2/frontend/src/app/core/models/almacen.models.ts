export type EstadoInsumo = 'Disponible' | 'Bajo' | 'Crítico';

export interface UnidadMedida { id: number; simbolo: string; descripcion: string; }

export interface Insumo {
  id: number; nombre: string; categoria: string; unidadId: number; unidad: string;
  existencia: number; minimo: number; costo: number;
  caducidad: string | null; estado: EstadoInsumo; caducado: boolean; porCaducar: boolean;
}

export interface InsumoForm {
  nombre: string; categoria: string; unidadId: number | null;
  cantidad: number | null; minimo: number | null; costo: number | null; caducidad: string;
}

/**
 * DTO real: Modelos/Ingrediente.java solo tiene ingredienteId/nombre/unidadMedidaId/costoPorUnidad.
 * `categoria`, `stockMinimo` y `proximaCaducidad` NO existen hoy en el backend — se marcan opcionales
 * y en modo mock se simulan; cuando el backend los agregue, el mapeo sigue funcionando igual.
 */
export interface IngredienteApi {
  ingredienteId: number;
  nombre: string;
  unidadMedidaId: number;
  costoPorUnidad: number;
  categoria?: string;
  stockMinimo?: number;
  existencia?: number;
  proximaCaducidad?: string | null;
}

export interface UnidadMedidaApi { unidadMedidaId: number; simbolo: string; descripcion: string | null; }

export const CATEGORIAS_INSUMO = ['Harinas', 'Endulzantes', 'Lácteos', 'Huevos', 'Chocolates', 'Esencias', 'Otros'];
