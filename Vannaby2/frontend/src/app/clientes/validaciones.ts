import { ClienteFormulario } from './models/cliente.model';

import {
  Errores,
  LIMITES,
  excede,
  hayTexto,
  primerError,
  tieneEspaciosEnExtremos,
  validarCampo,
  validarObligatorio,
  validarTelefono,
  validarCodigoPostal,
  validarDireccion,
  validarCalle,
  validarCorreo,
} from '../core/utils/validaciones';


function espaciosInvalidos(valor: string): boolean {
  return /^\s|\s$|\s{2,}/u.test(valor);
}

function nombreValido(valor: string): boolean {
  return valor.normalize('NFC').split(' ').every(
    palabra => /^\p{L}[\p{L}\p{M}]*(?:['’-]\p{L}[\p{L}\p{M}]*)*\.?$/u.test(palabra)
  );
}

function lugarValido(valor: string): boolean {
  return /\p{L}/u.test(valor) &&
    valor.normalize('NFC').split(' ').every(
      palabra => /^[\p{L}0-9][\p{L}\p{M}0-9]*(?:[.'’-][\p{L}0-9][\p{L}\p{M}0-9]*)*\.?$/u.test(palabra)
    );
}

function numeroDomicilioValido(valor: string): boolean {
  return /^(?:[0-9]+(?:[ -]?(?:[a-z]|bis))?(?:[-/][0-9]+[a-z]?)?|s\/n|sin n[uú]mero)$/iu.test(valor);
}

/** Errores por campo (vacío = válido). Los opcionales solo se validan si traen contenido. */
export function validarClienteCampos(d: ClienteFormulario): Errores {
  const e: Errores = {};

  validarCampo(e, 'nombre',
    [!validarObligatorio(d.nombre), 'El nombre es obligatorio.'],
    [espaciosInvalidos(d.nombre), 'El nombre contiene espacios innecesarios.'],
    [!nombreValido(d.nombre), 'El nombre contiene caracteres no permitidos.'],
    [excede(d.nombre, LIMITES.nombre), `El nombre no debe superar ${LIMITES.nombre} caracteres.`]);

  validarCampo(e, 'ap_paterno',
    [!validarObligatorio(d.ap_paterno), 'El apellido paterno es obligatorio.'],
    [espaciosInvalidos(d.ap_paterno), 'El apellido paterno contiene espacios innecesarios.'],
    [validarObligatorio(d.ap_paterno) && !nombreValido(d.ap_paterno), 'El apellido paterno contiene caracteres no permitidos.'],
    [excede(d.ap_paterno, LIMITES.apellido), `El apellido paterno no debe superar ${LIMITES.apellido} caracteres.`]);

  validarCampo(e, 'ap_materno',
    [!validarObligatorio(d.ap_materno), 'El apellido materno es obligatorio.'],
    [espaciosInvalidos(d.ap_materno), 'El apellido materno contiene espacios innecesarios.'],
    [validarObligatorio(d.ap_materno) && !nombreValido(d.ap_materno), 'El apellido materno contiene caracteres no permitidos.'],
    [excede(d.ap_materno, LIMITES.apellido), `El apellido materno no debe superar ${LIMITES.apellido} caracteres.`]);

  validarCampo(e, 'telefono',
    [!validarObligatorio(d.telefono), 'El teléfono es obligatorio.'],
    [hayTexto(d.telefono) && !validarTelefono(d.telefono), 'El teléfono debe contener exactamente 10 dígitos, sin espacios ni símbolos.']);

  validarCampo(e, 'correo',
    [!validarObligatorio(d.correo), 'El correo electrónico es obligatorio.'],
    [!!d.correo && tieneEspaciosEnExtremos(d.correo), 'El correo no debe tener espacios al inicio ni al final.'],
    [validarObligatorio(d.correo) && !validarCorreo(d.correo), 'El formato del correo electrónico no es válido.'],
    [excede(d.correo, LIMITES.correo), `El correo no debe superar ${LIMITES.correo} caracteres.`]);

  validarCampo(e, 'alias',
    [!validarObligatorio(d.alias), 'El alias de dirección es obligatorio.'],
    [espaciosInvalidos(d.alias), 'El alias contiene espacios innecesarios.'],
    [validarObligatorio(d.alias) && !validarDireccion(d.alias), 'El alias contiene caracteres no permitidos.'],
    [excede(d.alias, LIMITES.alias), `El alias no debe superar ${LIMITES.alias} caracteres.`]);


  validarCampo(e, 'calle',
    [!validarObligatorio(d.calle), 'La calle es obligatoria.'],
    [espaciosInvalidos(d.calle), 'La calle contiene espacios innecesarios.'],
    [validarObligatorio(d.calle) && !validarCalle(d.calle), 'La calle contiene caracteres no permitidos o no incluye letras.'],
    [excede(d.calle, LIMITES.calle), `La calle no debe superar ${LIMITES.calle} caracteres.`]);

  validarCampo(e, 'numero',
    [!validarObligatorio(d.numero), 'El número de domicilio es obligatorio.'],
    [espaciosInvalidos(d.numero), 'El número de domicilio contiene espacios innecesarios.'],
    [validarObligatorio(d.numero) && !numeroDomicilioValido(d.numero), 'El número de domicilio no es válido.'],
    [excede(d.numero, LIMITES.numero), `El número de domicilio no debe superar ${LIMITES.numero} caracteres.`]);

  validarCampo(e, 'colonia',
    [!validarObligatorio(d.colonia), 'La colonia es obligatoria.'],
    [espaciosInvalidos(d.colonia), 'La colonia contiene espacios innecesarios.'],
    [validarObligatorio(d.colonia) && !lugarValido(d.colonia), 'La colonia contiene caracteres no permitidos.'],
    [excede(d.colonia, LIMITES.colonia), `La colonia no debe superar ${LIMITES.colonia} caracteres.`]);

  validarCampo(e, 'ciudad',
    [!validarObligatorio(d.ciudad), 'La ciudad es obligatoria.'],
    [espaciosInvalidos(d.ciudad), 'La ciudad contiene espacios innecesarios.'],
    [validarObligatorio(d.ciudad) && !lugarValido(d.ciudad), 'La ciudad contiene caracteres no permitidos.'],
    [excede(d.ciudad, LIMITES.ciudad), `La ciudad no debe superar ${LIMITES.ciudad} caracteres.`]);

  validarCampo(e, 'estado_geo',
    [!validarObligatorio(d.estado_geo), 'El estado es obligatorio.'],
    [espaciosInvalidos(d.estado_geo), 'El estado contiene espacios innecesarios.'],
    [validarObligatorio(d.estado_geo) && !nombreValido(d.estado_geo), 'El estado contiene caracteres no permitidos.'],
    [excede(d.estado_geo, LIMITES.estado), `El estado no debe superar ${LIMITES.estado} caracteres.`]);

  validarCampo(e, 'cp',
    [!validarObligatorio(d.cp), 'El código postal es obligatorio.'],
    [hayTexto(d.cp) && !validarCodigoPostal(d.cp), 'El código postal debe contener exactamente 5 dígitos, sin espacios ni símbolos.']);

  validarCampo(e, 'es_principal',
    [!validarObligatorio(d.es_principal), 'Debes indicar si la dirección es principal.'],
    [!['0', '1'].includes(d.es_principal), 'El indicador de dirección principal no es válido.']);

  return e;
}

/** Primer error, o '' si es válido (compatibilidad). */
export function validarCliente(datos: ClienteFormulario): string {
  return primerError(validarClienteCampos(datos));
}
