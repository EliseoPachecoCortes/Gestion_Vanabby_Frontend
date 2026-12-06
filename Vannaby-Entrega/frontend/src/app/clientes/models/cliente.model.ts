export type Identificador = string | number;
export type IndicadorPrincipal = '' | '0' | '1' | 0 | 1 | null;

export interface DireccionCliente {
  direccion_id?: Identificador | null;
  alias?: string | null;
  calle?: string | null;
  numero?: string | null;
  colonia?: string | null;
  ciudad?: string | null;
  estado_geo?: string | null;
  cp?: string | null;
  es_principal?: IndicadorPrincipal;
}

export interface Cliente {
  cliente_id: Identificador;
  nombre: string;
  ap_paterno?: string | null;
  ap_materno?: string | null;
  telefono?: string | null;
  correo?: string | null;
  creado_en?: string | null;
  direcciones?: DireccionCliente[] | null;
  direccion?: DireccionCliente | null;
}

export type CampoClienteFormulario =
  | 'nombre'
  | 'ap_paterno'
  | 'ap_materno'
  | 'telefono'
  | 'correo'
  | 'alias'
  | 'calle'
  | 'numero'
  | 'colonia'
  | 'ciudad'
  | 'estado_geo'
  | 'cp'
  | 'es_principal';

export interface ClienteFormulario {
  nombre: string;
  ap_paterno: string;
  ap_materno: string;
  telefono: string;
  correo: string;
  alias: string;
  calle: string;
  numero: string;
  colonia: string;
  ciudad: string;
  estado_geo: string;
  cp: string;
  es_principal: '' | '0' | '1';
}

export function nombreCliente(cliente: Cliente): string {
  return [cliente.nombre, cliente.ap_paterno, cliente.ap_materno]
    .filter(Boolean)
    .join(' ') || 'Sin nombre';
}

export function direccionCliente(cliente: Cliente): DireccionCliente | null {
  if (Array.isArray(cliente.direcciones)) {
    return cliente.direcciones.find((direccion) => Number(direccion.es_principal) === 1)
      ?? cliente.direcciones[0]
      ?? null;
  }

  return cliente.direccion && typeof cliente.direccion === 'object'
    ? cliente.direccion
    : null;
}

export function descripcionDireccion(direccion: DireccionCliente | null): string {
  if (!direccion) {
    return 'Sin dirección registrada';
  }

  const calleNumero = [direccion.calle, direccion.numero].filter(Boolean).join(' ');
  return [
    direccion.alias,
    calleNumero,
    direccion.colonia,
    direccion.ciudad,
    direccion.estado_geo,
    direccion.cp,
  ].filter(Boolean).join(', ') || 'Sin dirección registrada';
}

export function texto(valor: unknown, alternativa = 'No registrado'): string {
  return valor === null || valor === undefined || valor === ''
    ? alternativa
    : String(valor);
}
