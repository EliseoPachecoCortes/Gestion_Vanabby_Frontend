export type Identificador = string | number;
export type TipoMetodoPago = '' | 'tarjeta' | 'efectivo' | 'transferencia' | string;

export interface MetodoPago {
  metodo_pago_id: Identificador;
  nombre: string;
  tipo: TipoMetodoPago;
}

export interface Pago {
  pago_id: Identificador;
  venta_id?: Identificador | null;
  cliente?: string | null;
  fecha_hora?: string | null;
  metodo_pago_id?: Identificador | null;
  metodo_pago?: string | null;
  monto?: string | number | null;
}

export interface ProductoVenta {
  nombre: string;
  cantidad?: string | number | null;
}

export interface VentaPago {
  venta_id: Identificador;
  pedido_referencia?: string | null;
  productos?: ProductoVenta[] | null;
  total?: string | number | null;
  saldo?: string | number | null;
  cliente?: string | null;
}

export function monedaPago(cantidad: unknown): string {
  const valor = Number(cantidad);
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number.isFinite(valor) && valor !== 0 ? valor : 0);
}

export function normalizarPago(texto: unknown): string {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Valores tal como los captura el formulario de pago. */
export interface PagoFormulario {
  venta_id: string;
  metodo_pago_id: string;
  monto: string | number;
  efectivo_recibido: string | number;
  referencia_transferencia: string;
  requiere_factura: boolean;
  rfc: string;
  razon_social: string;
  uso_cfdi: string;
}

/** Cuerpo JSON limpio y tipado del pago (campos que no aplican como null). */
export interface PagoPayload {
  venta_id: number;
  metodo_pago_id: number;
  monto: number;
  efectivo_recibido: number | null;
  referencia_transferencia: string | null;
  requiere_factura: boolean;
  rfc: string | null;
  razon_social: string | null;
  uso_cfdi: string | null;
}

export interface CorteCajaPayload {
  efectivo_contado: number | null;
  efectivo_esperado: number | null;
  diferencia: number | null;
}

export interface ExportacionPayload {
  fecha_desde: string;
  fecha_hasta: string;
  formato_exportacion: 'pdf' | 'xlsx' | 'csv';
  cliente: boolean;
  estado_venta: boolean;
  pedido: boolean;
  monto: boolean;
  fecha: boolean;
  indicadores: boolean;
  metodo_pago: boolean;
}

export interface TicketPayload {
  venta_id: number | null;
  impresora: 'termica' | 'estandar';
  copias: number;
  papel: 58 | 80;
  ajustar_ancho: boolean;
}

export interface FacturaPayload {
  venta_id: number;
}
