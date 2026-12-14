import { UnidadMedidaApi, IngredienteApi } from '../models/almacen.models';

/** Catálogo de unidades de medida (combo del formulario). Viene de GET /api/catalogos/unidades-medida. */
export const unidadesMock: UnidadMedidaApi[] = [
  { unidadMedidaId: 1, simbolo: 'kg', descripcion: 'Kilogramos' },
  { unidadMedidaId: 2, simbolo: 'g', descripcion: 'Gramos' },
  { unidadMedidaId: 3, simbolo: 'L', descripcion: 'Litros' },
  { unidadMedidaId: 4, simbolo: 'ml', descripcion: 'Mililitros' },
  { unidadMedidaId: 5, simbolo: 'pzas', descripcion: 'Piezas' },
];

/** "Base de datos" en memoria; solo se usa con environment.usarMock = true. Vacía: se llena desde PostgreSQL. */
export const ingredientesMock: IngredienteApi[] = [];
