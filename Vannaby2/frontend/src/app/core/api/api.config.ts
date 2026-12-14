import { HttpContext } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { OMITIR_PANTALLA_HTTP } from './http.interceptor';

/** Une `environment.apiUrl` con una ruta relativa de `RUTAS_API`. */
export function urlApi(ruta: string): string {
  const base = environment.apiUrl.replace(/\/+$/, '');
  return base + (ruta.startsWith('/') ? ruta : '/' + ruta);
}

/** Opciones comunes de HttpClient para los módulos con servicio propio (Clientes, Productos, Envíos, Pagos). */
export const OPCIONES_HTTP = { withCredentials: false };

/**
 * Igual que OPCIONES_HTTP para escrituras de formularios que muestran el mensaje del servidor dentro del modal:
 * ante 400/409/422 el interceptor no navega a /http/:codigo y se conservan los datos capturados.
 */
export const OPCIONES_HTTP_ESCRITURA = {
  withCredentials: false,
  context: new HttpContext().set(OMITIR_PANTALLA_HTTP, true),
};

export const RUTAS_API = {
  // ── Rutas ya usadas por el frontend ──────────────────────────────────────────────
  auth: {
    login: '/empleados/login',
  },
  clientes: {
    base: '/clientes/gestion',
    porId: (id: string | number) => `/clientes/gestion/${encodeURIComponent(String(id))}`,
  },
  productos: {
    base: '/productos',
    categorias: '/catalogos/categorias',
    stock: '/produccion/stock-producto',
    porId: (id: string | number) => `/productos/${encodeURIComponent(String(id))}`,
  },
  almacen: {
    ingredientes: '/produccion/ingredientes',
    ingrediente: (id: number) => `/produccion/ingredientes/${id}`,
    unidades: '/catalogos/unidades-medida',
  },
  compras: {
    proveedores: '/directorio/proveedores',
    proveedor: (id: number) => `/directorio/proveedores/${id}`,
    compras: '/operaciones/compras',
    compra: (id: number) => `/operaciones/compras/${id}`,
    recibir: (id: number) => `/operaciones/compras/${id}/recibir`,
  },
  pedidos: {
    pedidos: '/ventas/pedidos',
    crear: '/operaciones/pedidos',
    pedido: (id: number) => `/operaciones/pedidos/${id}`,
    estado: (id: number) => `/operaciones/pedidos/${id}/estado`,
    prioridad: (id: number) => `/operaciones/pedidos/${id}/prioridad`,
    cancelar: (id: number) => `/operaciones/pedidos/${id}/cancelar`,
    clientes: '/clientes',
    productos: '/productos',
    estados: '/catalogos/estados-pedido',
    prioridades: '/catalogos/prioridades',
  },
  monitoreo: {
    kpis: '/monitoreo/pedidos/kpis',
    ranking: '/monitoreo/productos/ranking',
    ventas: '/monitoreo/ventas',
    seguimiento: '/monitoreo/pedidos/seguimiento',
    materiaCritica: '/monitoreo/almacen/materia-critica',
    porCaducar: '/monitoreo/almacen/por-caducar',
    resenas: '/monitoreo/clientes/resenas',
    demanda: '/monitoreo/demanda',
    auditoria: '/auditoria',
    historialClientes: '/monitoreo/clientes/historial',
    tiemposProveedores: '/monitoreo/proveedores/tiempos',
    pasos: '/monitoreo/pedidos/pasos',
  },

  // ── PROVISIONAL: sin contrato del backend ────────────────────────────────────────
  // Siguen la convención REST de Clientes/Productos. NO son rutas confirmadas:
  // reemplazarlas con las del documento de endpoints cuando se entregue.
  envios: {
    base: '/envios',
    porId: (id: string | number) => `/envios/${encodeURIComponent(String(id))}`,
    estado: (id: string | number) => `/envios/${encodeURIComponent(String(id))}/estado`,
    pedidos: '/envios/pedidos',
    direcciones: '/direcciones',
    empleados: '/empleados',
  },
  pagos: {
    base: '/pagos',
    ventas: '/ventas',
    metodos: '/catalogos/metodos-pago',
    corteCaja: '/pagos/corte-caja',
    exportar: '/pagos/exportar',
    ticket: '/pagos/ticket',
    factura: '/pagos/factura',
  },
} as const;
