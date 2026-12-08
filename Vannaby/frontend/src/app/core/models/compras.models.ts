export type EstadoCompra = 'Pendiente' | 'Recibida' | 'Cancelada';

export interface Proveedor {
  id: number; nombre: string; contacto: string; telefono: string; correo: string; notas: string;
  calle: string; numExt: string; numInt: string; colonia: string; municipio: string; estado: string; cp: string;
}
export type ProveedorForm = Omit<Proveedor, 'id'>;

export interface DetalleCompra {
  ingredienteId: number; nombre: string; cantidad: number; precioUnitario: number; subtotal: number;
}
export interface Compra {
  id: number; proveedorId: number; proveedor: string; creadaEn: string; fechaEsperada: string | null;
  estado: EstadoCompra; total: number; detalles: DetalleCompra[];
}
export interface LineaOrden { ingredienteId: number; cantidad: number; }
export interface RecepcionLinea { ingredienteId: number; numeroLote: string; fechaCaducidad: string; }

// ---- DTOs reales: Modelos/Proveedor.java + DireccionProveedor.java + Compra.java + DetalleCompra.java ----
export interface ProveedorApi {
  proveedorId: number; nombre: string; contactoNombre: string | null; telefono: string | null; correo: string | null;
  notas: string | null; calle: string | null; numero: string | null; colonia: string | null; ciudad: string | null;
  estadoGeo: string | null; cp: string | null;
}
export interface DetalleCompraApi {
  ingredienteId: number; nombreIngrediente?: string; cantidad: number; precioUnitario: number; subtotal: number;
}
export interface CompraApi {
  compraId: number; proveedorId: number; nombreProveedor?: string; creadoEn: string; fechaEsperada: string | null;
  nombreEstado: EstadoCompra; total: number; detalles: DetalleCompraApi[];
}
