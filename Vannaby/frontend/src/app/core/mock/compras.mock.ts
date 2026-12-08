import { CompraApi, ProveedorApi } from '../models/compras.models';

/** "Tablas" en memoria; solo se usan con environment.usarMock = true. Vacías: se llenan al conectar el backend. */
export const proveedoresMock: ProveedorApi[] = [];
export const comprasMock: CompraApi[] = [];
