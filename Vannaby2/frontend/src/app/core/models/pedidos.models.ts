export type ModalidadPedido = 'A domicilio' | 'Recoger en tienda';
export const MODALIDADES: ModalidadPedido[] = ['A domicilio', 'Recoger en tienda'];
export const MOTIVOS_CANCELACION = ['Cliente solicitó cancelación', 'Falta de insumos', 'Problema con la entrega', 'Otro'];

export interface ClientePedido {
  id: number; nombre: string; telefono: string; direccionId: number | null;
  calle: string; numExt: string; colonia: string; municipio: string; estado: string; cp: string;
}
export interface ProductoPedido { id: number; nombre: string; precio: number; }
export interface ItemPedido { productoId: number; cantidad: number; precio: number; }

export interface Pedido {
  id: number; folio: string; clienteId: number; cliente: string;
  fecha: string; hora: string; modalidad: ModalidadPedido; estado: string; prioridad: string;
  items: ItemPedido[]; subtotal: number; costoEnvio: number; total: number;
  motivoCancelacion?: string; comentario?: string;
}
export interface PedidoForm {
  clienteId: number; fecha: string; hora: string; modalidad: ModalidadPedido; prioridad: string; items: ItemPedido[];
}
export interface CancelacionForm { motivo: string; comentario: string; }

// ---- DTOs reales: Modelos/Pedido.java + Cliente.java + Producto.java + EstadoPedido.java + Prioridad.java ----
export interface PedidoApi {
  pedidoId: number; clienteId: number; nombreCliente?: string;
  estadoPedidoId: number; estadoPedido?: string; prioridadId: number; nombrePrioridad?: string;
  fechaPedido: string; fechaEntregaProgramada: string | null; ventaId?: number | null;
  detalles: { productoId: number; cantidad: number; precioUnitario: number }[];
  envio: { envioId: number; direccionId: number; costoEnvio: number } | null;
  motivoCancelacion?: string | null; comentarioCancelacion?: string | null;
}
export interface ClienteApi {
  clienteId: number; nombre: string; apPaterno: string | null; apMaterno: string | null; telefono: string | null;
  direccionId?: number | null; calle?: string | null; numero?: string | null; colonia?: string | null;
  ciudad?: string | null; estadoGeo?: string | null; cp?: string | null;
}
export interface ProductoApi { productoId: number; nombre: string; precio: number; }
export interface EstadoPedidoApi { estadoPedidoId: number; nombreEstado: string; }
export interface PrioridadApi { prioridadId: number; nombrePrioridad: string; }
