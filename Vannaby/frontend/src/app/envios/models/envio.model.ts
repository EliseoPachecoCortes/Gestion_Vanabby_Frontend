export type Identificador = string | number;
export type EstadoEnvio = '' | 'Pendiente' | 'En camino' | 'Entregado';

export interface Envio {
  envio_id: Identificador;
  pedido_id?: Identificador | null;
  direccion_id?: Identificador | null;
  empleado_id?: Identificador | null;
  costo_envio?: string | number | null;
  fecha_salida?: string | null;
  fecha_entrega_real?: string | null;
  notas?: string | null;

  // Información proporcionada por las relaciones del envío.
  cliente?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  empleado?: string | null;

  // Campo provisional conservado para el modal original.
  estado?: EstadoEnvio | string | null;
}

export interface OpcionRelacionada {
  id: Identificador;
  descripcion: string;
}

export function textoEnvio(valor: unknown, alternativa = 'No registrado'): string {
  return valor === null || valor === undefined || valor === ''
    ? alternativa
    : String(valor);
}

export function monedaEnvio(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') {
    return 'No registrado';
  }

  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor));
}

export function fechaFormulario(valor: unknown): string {
  if (!valor) return '';
  return String(valor).replace(' ', 'T').slice(0, 16);
}

/** Valores tal como los captura el formulario de envíos (todo texto). */
export interface EnvioFormulario {
  envio_id: string;
  pedido_id: string;
  direccion_id: string;
  empleado_id: string;
  costo_envio: string | number;
  fecha_salida: string;
  fecha_entrega_real: string;
  notas: string;
}

/** Cuerpo JSON limpio y tipado que se envía al backend (campos vacíos como null). */
export interface EnvioPayload {
  pedido_id: number;
  direccion_id: number;
  empleado_id: number | null;
  costo_envio: number | null;
  fecha_salida: string | null;
  fecha_entrega_real: string | null;
  notas: string | null;
}

export interface EstadoEnvioFormulario {
  estado: string;
  notas: string;
}

export interface EstadoEnvioPayload {
  estado: EstadoEnvio;
  notas: string | null;
}
