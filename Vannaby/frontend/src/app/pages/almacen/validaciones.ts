import {
  InsumoForm,
  UnidadMedida,
} from '../../core/models/almacen.models';

import {
  Errores,
  LIMITES,
  excede,
  mismoTexto,
  primerError,
  validarCampo,
  validarObligatorio,
  validarIdentificador,
  validarDecimal,
  validarImporte,
  validarFecha,
  validarNombreComercial,
} from '../../core/utils/validaciones';

/**
 * Errores por campo (vacío = válido).
 * `existentes` e `idActual` sirven para detectar un insumo con el mismo nombre (al editar se ignora el propio).
 */
export function validarInsumoCampos(
  d: InsumoForm,
  categorias: string[],
  unidades: UnidadMedida[],
  existentes: { id: number; nombre: string }[] = [],
  idActual?: number
): Errores {
  const e: Errores = {};

  validarCampo(e, 'nombre',
    [!validarObligatorio(d.nombre), 'El nombre del insumo es obligatorio.'],
    [!validarNombreComercial(d.nombre), 'El nombre contiene caracteres no permitidos.'],
    [excede(d.nombre, LIMITES.nombreInsumo), `El nombre no debe superar los ${LIMITES.nombreInsumo} caracteres.`],
    [existentes.some(x => x.id !== idActual && mismoTexto(x.nombre, d.nombre)), 'Ya existe un insumo con ese nombre.']);

  validarCampo(e, 'categoria',
    [!categorias.includes(d.categoria), 'La categoría es obligatoria: selecciona una categoría válida.']);

  validarCampo(e, 'unidadId',
    [!validarIdentificador(d.unidadId) || !unidades.some(u => u.id === d.unidadId),
      'La unidad de medida es obligatoria: selecciona una válida.']);

  validarCampo(e, 'cantidad',
    [!validarDecimal(d.cantidad, 0, LIMITES.cantidadInsumoMax), 'La cantidad es obligatoria: un número no negativo y razonable.']);

  validarCampo(e, 'minimo',
    [!validarDecimal(d.minimo, 0, LIMITES.cantidadInsumoMax), 'El stock mínimo es obligatorio: un número no negativo y razonable.']);

  validarCampo(e, 'costo',
    [d.costo == null, 'El costo por unidad es obligatorio.'],
    [d.costo != null && !validarImporte(d.costo), 'El costo debe ser no negativo, con hasta dos decimales y un valor razonable.']);

  validarCampo(e, 'caducidad',
    [!!d.caducidad && !validarFecha(d.caducidad), 'La fecha de caducidad no es válida.']);

  return e;
}

export function validarInsumo(
  datos: InsumoForm,
  categorias: string[],
  unidades: UnidadMedida[]
): string {
  return primerError(validarInsumoCampos(datos, categorias, unidades));
}
