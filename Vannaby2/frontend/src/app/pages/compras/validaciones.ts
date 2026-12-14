import {
  Compra,
  LineaOrden,
  ProveedorForm,
  RecepcionLinea,
} from '../../core/models/compras.models';

import {
  Errores,
  LIMITES,
  codigoValido,
  excede,
  hayTexto,
  mismoTexto,
  primerError,
  tieneEspaciosEnExtremos,
  validarCampo,
  validarObligatorio,
  validarNombre,
  validarNombreComercial,
  validarTelefono,
  validarCorreo,
  validarDireccion,
  validarCalle,
  validarCodigoPostal,
  validarTexto,
  validarIdentificador,
  validarDecimal,
  validarFecha,
} from '../../core/utils/validaciones';

import { aISO } from '../../core/utils/fechas';

/**
 * Errores por campo (vacío = válido).
 * `existentes` e `idActual` sirven para detectar un proveedor con el mismo nombre (al editar se ignora el propio).
 */
export function validarProveedorCampos(
  d: ProveedorForm,
  existentes: { id: number; nombre: string }[] = [],
  idActual?: number
): Errores {
  const e: Errores = {};

  validarCampo(e, 'nombre',
    [!validarObligatorio(d.nombre), 'El nombre del proveedor es obligatorio.'],
    [!validarNombreComercial(d.nombre), 'El nombre del proveedor contiene caracteres no permitidos.'],
    [excede(d.nombre, LIMITES.nombreProveedor), `El nombre del proveedor no debe superar los ${LIMITES.nombreProveedor} caracteres.`],
    [existentes.some(x => x.id !== idActual && mismoTexto(x.nombre, d.nombre)), 'Ya existe un proveedor con ese nombre.']);

  // Opcional: solo se valida si se captura.
  validarCampo(e, 'contacto',
    [!validarObligatorio(d.contacto), 'El nombre del contacto es obligatorio.'],
    [!validarNombre(d.contacto), 'El nombre del contacto contiene caracteres no permitidos.'],
    [excede(d.contacto, LIMITES.nombre), `El nombre del contacto no debe superar los ${LIMITES.nombre} caracteres.`]);

  validarCampo(e, 'telefono',
    [!hayTexto(d.telefono), 'El teléfono es obligatorio.'],
    [!validarTelefono(d.telefono), 'El teléfono debe contener exactamente 10 dígitos, sin espacios ni símbolos.']);

  validarCampo(e, 'correo',
    [!validarObligatorio(d.correo), 'El correo es obligatorio.'],
    [tieneEspaciosEnExtremos(d.correo), 'El correo no debe tener espacios al inicio ni al final.'],
    [!validarCorreo(d.correo), 'El formato del correo no es válido.'],
    [excede(d.correo, LIMITES.correo), `El correo no debe superar los ${LIMITES.correo} caracteres.`]);

  validarCampo(e, 'colonia',
    [!validarObligatorio(d.colonia), 'La colonia es obligatoria.'],
    [!validarDireccion(d.colonia), 'La colonia contiene caracteres no permitidos.'],
    [excede(d.colonia, LIMITES.colonia), `La colonia no debe superar los ${LIMITES.colonia} caracteres.`]);

  validarCampo(e, 'calle',
    [!validarObligatorio(d.calle), 'La calle es obligatoria.'],
    [!validarCalle(d.calle), 'La calle contiene caracteres no permitidos o no incluye letras.'],
    [excede(d.calle, LIMITES.calle), `La calle no debe superar los ${LIMITES.calle} caracteres.`]);

  validarCampo(e, 'cp',
    [!hayTexto(d.cp), 'El código postal es obligatorio.'],
    [!validarCodigoPostal(d.cp), 'El código postal debe contener exactamente 5 dígitos, sin espacios ni símbolos.']);

  validarCampo(e, 'numExt',
    [!validarObligatorio(d.numExt), 'El número exterior es obligatorio.'],
    [!validarDireccion(d.numExt), 'El número exterior contiene caracteres no permitidos.'],
    [excede(d.numExt, LIMITES.numero), `El número exterior no debe superar los ${LIMITES.numero} caracteres.`]);

  validarCampo(e, 'numInt',
    [validarObligatorio(d.numInt) && !validarDireccion(d.numInt), 'El número interior contiene caracteres no permitidos.'],
    [excede(d.numInt, LIMITES.numero), `El número interior no debe superar los ${LIMITES.numero} caracteres.`]);

  // `municipio` es la clave del JSON (se envía como `ciudad`); en pantalla se llama Ciudad.
  validarCampo(e, 'municipio',
    [!validarObligatorio(d.municipio), 'La ciudad es obligatoria.'],
    [!validarDireccion(d.municipio), 'La ciudad contiene caracteres no permitidos.'],
    [excede(d.municipio, LIMITES.ciudad), `La ciudad no debe superar los ${LIMITES.ciudad} caracteres.`]);

  validarCampo(e, 'estado',
    [!validarObligatorio(d.estado), 'El estado es obligatorio.'],
    [!validarNombre(d.estado), 'El estado contiene caracteres no permitidos.'],
    [excede(d.estado, LIMITES.estado), `El estado no debe superar los ${LIMITES.estado} caracteres.`]);

  // Opcional: solo se valida si se captura.
  validarCampo(e, 'notas',
    [!validarObligatorio(d.notas), 'Las notas del proveedor son obligatorias.'],
    [!validarTexto(d.notas), 'Las notas contienen caracteres no permitidos.'],
    [excede(d.notas, LIMITES.notas), `Las notas no deben superar los ${LIMITES.notas} caracteres.`]);

  return e;
}

export function validarProveedor(datos: ProveedorForm): string {
  return primerError(validarProveedorCampos(datos));
}

export function validarOrdenCampos(
  proveedorId: string,
  fecha: string,
  lineas: LineaOrden[]
): Errores {
  const e: Errores = {};

  validarCampo(e, 'proveedor',
    [!validarIdentificador(proveedorId), 'El proveedor es obligatorio: selecciona un proveedor válido.']);

  validarCampo(e, 'fecha',
    [!fecha, 'La fecha esperada de entrega es obligatoria.'],
    [!!fecha && (!validarFecha(fecha) || fecha < aISO(new Date())), 'La fecha esperada de entrega no es válida.']);

  const ids = new Set<number>();
  let idInvalido = false;
  let duplicado = false;
  let cantidadInvalida = false;

  for (const linea of lineas) {
    if (!validarIdentificador(linea.ingredienteId)) idInvalido = true;
    if (ids.has(linea.ingredienteId)) duplicado = true;
    ids.add(linea.ingredienteId);
    if (!validarDecimal(linea.cantidad, 0, LIMITES.cantidadInsumoMax) || Number(linea.cantidad) <= 0) cantidadInvalida = true;
  }

  validarCampo(e, 'lineas',
    [!lineas.length, 'Agrega al menos un insumo a la orden.'],
    [lineas.length > LIMITES.lineasMax, `La orden no puede tener más de ${LIMITES.lineasMax} insumos.`],
    [idInvalido, 'Hay un insumo con identificador inválido.'],
    [duplicado, 'Hay insumos duplicados en la orden.'],
    [cantidadInvalida, 'Las cantidades deben ser mayores que cero y razonables.']);

  return e;
}

export function validarOrden(
  proveedorId: string,
  fecha: string,
  lineas: LineaOrden[]
): string {
  return primerError(validarOrdenCampos(proveedorId, fecha, lineas));
}

export function validarRecepcionCampos(
  compra: Compra,
  lineas: RecepcionLinea[]
): Errores {
  const e: Errores = {};

  validarCampo(e, 'compra',
    [!validarIdentificador(compra.id) || compra.estado !== 'Pendiente', 'La compra no se puede recibir.']);

  const ids = new Set<number>();
  let insumoInvalido = false;
  const hoy = aISO(new Date());

  for (const [indice, linea] of lineas.entries()) {
    const insumoValido = validarIdentificador(linea.ingredienteId)
      && !ids.has(linea.ingredienteId)
      && compra.detalles.some((d) => d.ingredienteId === linea.ingredienteId);
    if (!insumoValido) insumoInvalido = true;
    validarCampo(e, `insumo_${indice}`,
      [!insumoValido, 'El insumo no pertenece a esta compra o está repetido.']);
    ids.add(linea.ingredienteId);

    validarCampo(e, `lote_${indice}`,
      [!codigoValido(linea.numeroLote, LIMITES.lote), 'Escribe un número de lote válido (letras, números y guiones).']);

    const caducidadValida = !linea.fechaCaducidad
      || (validarFecha(linea.fechaCaducidad) && linea.fechaCaducidad >= hoy);
    validarCampo(e, `caducidad_${indice}`,
      [!caducidadValida, 'La caducidad debe ser una fecha válida de hoy o posterior.']);
  }

  validarCampo(e, 'lineas',
    [!lineas.length || lineas.length !== compra.detalles.length, 'La recepción debe incluir todos los insumos de la compra.'],
    [insumoInvalido, 'Hay insumos inválidos o duplicados en la recepción.']);

  return e;
}

export function validarRecepcion(
  compra: Compra,
  lineas: RecepcionLinea[]
): string {
  return primerError(validarRecepcionCampos(compra, lineas));
}
