import { CredencialesLogin } from '../../core/models/auth.models';

import {
  Errores,
  LIMITES,
  limpiarTexto,
  primerError,
  tieneEspaciosEnExtremos,
  validarCampo,
  validarCorreo,
  validarObligatorio,
} from '../../core/utils/validaciones';

const REGLA_USUARIO = /^[\p{L}\p{M}0-9._-]+$/u;
const REGLA_CONTROL = /\p{Cc}/u;

/**
 * Usuario o correo (si contiene @ se valida como correo) y contraseña.
 * La contraseña no se recorta ni se modifica: solo se exige que no sea vacía ni solo espacios.
 */
export function validarCredencialesCampos(usuario: string, clave: string): Errores {
  const e: Errores = {};
  const esCorreo = usuario.includes('@');

  validarCampo(e, 'usuario',
    [!validarObligatorio(usuario), 'El usuario o correo es obligatorio.'],
    [tieneEspaciosEnExtremos(usuario), 'El usuario o correo no debe tener espacios al inicio ni al final.'],
    [esCorreo && !validarCorreo(usuario), 'El formato del correo no es válido.'],
    [esCorreo && usuario.length > LIMITES.correo, `El correo no debe superar los ${LIMITES.correo} caracteres.`],
    [!esCorreo && !REGLA_USUARIO.test(usuario), 'El usuario solo admite letras, números, punto, guion y guion bajo.'],
    [!esCorreo && usuario.length < LIMITES.usuarioMin, `El usuario debe tener al menos ${LIMITES.usuarioMin} caracteres.`],
    [!esCorreo && usuario.length > LIMITES.usuario, `El usuario no debe superar los ${LIMITES.usuario} caracteres.`]);

  validarCampo(e, 'clave',
    [!validarObligatorio(clave), 'La contraseña es obligatoria.'],
    [clave.length < LIMITES.claveMin, `La contraseña debe tener al menos ${LIMITES.claveMin} caracteres.`],
    [clave.length > LIMITES.claveMax, `La contraseña no debe superar los ${LIMITES.claveMax} caracteres.`],
    [REGLA_CONTROL.test(clave), 'La contraseña contiene caracteres no permitidos.']);

  return e;
}

/** Primer error, o '' si es válido. */
export function validarCredenciales(usuario: string, clave: string): string {
  return primerError(validarCredencialesCampos(usuario, clave));
}

/** Cuerpo limpio y tipado de la petición de inicio de sesión. Se asume que ya pasó la validación. */
export function armarCredenciales(usuario: string, clave: string): CredencialesLogin {
  return { nombre_usuario: limpiarTexto(usuario), clave };
}
