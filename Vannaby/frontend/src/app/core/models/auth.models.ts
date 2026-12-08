/** Permisos definidos en vanabby.permiso (Roles y permisos.sql). */
export const PERMISOS = [
  'CLIENTES_CONSULTAR', 'CLIENTES_GESTIONAR', 'EMPLEADOS_GESTIONAR', 'PRODUCTOS_CONSULTAR', 'PRODUCTOS_GESTIONAR',
  'INGREDIENTES_CONSULTAR', 'INGREDIENTES_GESTIONAR', 'INVENTARIO_CONSULTAR', 'INVENTARIO_GESTIONAR',
  'COMPRAS_CONSULTAR', 'COMPRAS_GESTIONAR', 'PEDIDOS_CONSULTAR', 'PEDIDOS_GESTIONAR', 'VENTAS_CONSULTAR',
  'VENTAS_GESTIONAR', 'PAGOS_GESTIONAR', 'ENVIOS_CONSULTAR', 'ENVIOS_GESTIONAR', 'AGENDA_CONSULTAR',
  'AGENDA_GESTIONAR', 'ROLES_GESTIONAR', 'AUDITORIAS_CONSULTAR', 'RECETAS_CONSULTAR', 'RECETAS_GESTIONAR',
] as const;
export type Permiso = (typeof PERMISOS)[number];

export type RolCodigo =
  | 'ADMIN'
  | 'REPOSTERO'
  | 'CAJERO'
  | 'REPARTIDOR';

export type ModuloRuta =
  | 'clientes'
  | 'productos'
  | 'envios'
  | 'pagos'
  | 'almacen'
  | 'compras'
  | 'pedidos'
  | 'monitoreo';

export interface DefinicionRol {
  id_rol: number;
  codigo: RolCodigo;
  descripcion: string;
  modulos: readonly ModuloRuta[];
  permisos: readonly Permiso[];
  puedeEliminar: boolean;
}

export const ROLES_SISTEMA: Record<RolCodigo, DefinicionRol> = {
  ADMIN: {
    id_rol: 1,
    codigo: 'ADMIN',
    descripcion: 'Administrador total del sistema',
    modulos: ['clientes', 'productos', 'envios', 'pagos', 'almacen', 'compras', 'pedidos', 'monitoreo'],
    permisos: [...PERMISOS],
    puedeEliminar: true,
  },
  REPOSTERO: {
    id_rol: 2,
    codigo: 'REPOSTERO',
    descripcion: 'Personal de producción (repostería)',
    modulos: ['pedidos', 'productos', 'almacen'],
    permisos: [
      'PEDIDOS_CONSULTAR', 'PEDIDOS_GESTIONAR', 'PRODUCTOS_CONSULTAR',
      'INGREDIENTES_CONSULTAR', 'INVENTARIO_CONSULTAR', 'RECETAS_CONSULTAR',
    ],
    puedeEliminar: false,
  },
  CAJERO: {
    id_rol: 3,
    codigo: 'CAJERO',
    descripcion: 'Atiende ventas y caja',
    modulos: ['pedidos', 'pagos', 'clientes'],
    permisos: [
      'PEDIDOS_CONSULTAR', 'PEDIDOS_GESTIONAR', 'PAGOS_GESTIONAR',
      'VENTAS_CONSULTAR', 'VENTAS_GESTIONAR', 'CLIENTES_CONSULTAR', 'CLIENTES_GESTIONAR',
    ],
    puedeEliminar: false,
  },
  REPARTIDOR: {
    id_rol: 4,
    codigo: 'REPARTIDOR',
    descripcion: 'Entrega de pedidos',
    modulos: ['envios', 'pedidos'],
    permisos: ['ENVIOS_CONSULTAR', 'ENVIOS_GESTIONAR', 'PEDIDOS_CONSULTAR'],
    puedeEliminar: false,
  },
};

const ID_A_ROL: Record<number, RolCodigo> = {
  1: 'ADMIN',
  2: 'REPOSTERO',
  3: 'CAJERO',
  4: 'REPARTIDOR',
};

export function resolverRolCodigo(rol?: string | null, idRol?: number | null): RolCodigo {
  if (idRol && ID_A_ROL[idRol]) return ID_A_ROL[idRol];
  const normalizado = (rol ?? '').trim().toUpperCase();
  if (normalizado === 'ADMINISTRADOR' || normalizado === 'ADMIN') return 'ADMIN';
  if (normalizado in ROLES_SISTEMA) return normalizado as RolCodigo;
  throw new Error('Rol no reconocido por el sistema');
}

export interface Usuario {
  id: number;
  nombre: string;
  id_rol: number;
  rol: RolCodigo | (string & {});
  permisos: string[];
  modulos?: ModuloRuta[];
}

export interface LoginRespuesta {
  token: string;
  usuario: Usuario;
}

/** Contrato JSON devuelto por POST /api/empleados/login. */
export interface LoginRespuestaApi {
  token: string;
  usuario: {
    id: number;
    nombre: string;
    id_rol: number;
    rol?: string | null;
    permisos?: string[];
  };
}

/** Claims públicos del JWT. La firma siempre la valida el backend. */
export interface JwtClaims {
  iss: string;
  sub: string;
  rol: number;
  iat: number;
  exp: number;
}

/** Cuerpo de la petición de inicio de sesión (POST RUTAS_API.auth.login). */
export interface CredencialesLogin {
  nombre_usuario: string;
  clave: string;
}
