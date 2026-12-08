import { HttpErrorResponse } from '@angular/common/http';
import { Observable, defer, of, throwError } from 'rxjs';
import { limpiarTexto } from '../utils/validaciones';

export type Identificador = string | number;

/** Respuesta simulada de los servicios cuando `environment.usarMock` está activo (no se llama al backend). */
export function simulado<T>(valor: T): Observable<T> {
  return defer(() => of(valor));
}

/** Respuesta de una operación de escritura. El backend puede devolver cuerpo vacío. */
export interface RespuestaOperacion {
  mensaje?: string;
  id?: Identificador;
}

export const OPERACION_SIMULADA: RespuestaOperacion = { mensaje: 'Operación simulada: usarMock está activo.' };

const CLAVES_ENVOLTURA = ['data', 'items', 'resultado', 'results'];

const MENSAJE_HTML =
  'El servidor devolvió HTML en lugar de JSON. Revisa la URL base (environment.apiUrl) o el proxy.';

function rechazarHtml(cuerpo: unknown): void {
  if (typeof cuerpo === 'string' && /^\s*<(!doctype|html)/i.test(cuerpo)) {
    throw new Error(MENSAJE_HTML);
  }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Arreglo directo o envuelto ({ data: [...] }, { items: [...] }, ...). Si no, lanza `mensajeInvalido`. */
export function extraerLista<T>(cuerpo: unknown, mensajeInvalido: string): T[] {
  rechazarHtml(cuerpo);

  if (Array.isArray(cuerpo)) {
    return cuerpo as T[];
  }

  if (esObjeto(cuerpo)) {
    for (const clave of CLAVES_ENVOLTURA) {
      const valor = cuerpo[clave];
      if (Array.isArray(valor)) {
        return valor as T[];
      }
    }
  }

  throw new Error(mensajeInvalido);
}

/** Desenvuelve { data: X } cuando existe; en otro caso devuelve el cuerpo tal cual. */
export function desenvolver<T>(cuerpo: unknown): T {
  rechazarHtml(cuerpo);

  if (esObjeto(cuerpo) && 'data' in cuerpo) {
    return cuerpo['data'] as T;
  }

  return cuerpo as T;
}

/** Respuesta de escritura: tolera cuerpo vacío (204), objeto simple o { data: {...} }. */
export function normalizarOperacion(cuerpo: unknown): RespuestaOperacion {
  rechazarHtml(cuerpo);

  const datos = desenvolver<unknown>(cuerpo);

  if (!esObjeto(datos)) {
    return {};
  }

  const id = datos['id'];

  return {
    mensaje: typeof datos['mensaje'] === 'string' ? datos['mensaje'] : undefined,
    id: typeof id === 'string' || typeof id === 'number' ? id : undefined,
  };
}

export function convertirError(error: unknown): Observable<never> {
  if (error instanceof HttpErrorResponse) {
    const cuerpo = esObjeto(error.error) ? error.error : null;
    const mensajeBackend = cuerpo?.['mensaje'] ?? cuerpo?.['message'];

    return throwError(() => new Error(
      typeof mensajeBackend === 'string'
        ? mensajeBackend
        : `El servidor respondió con el código ${error.status}.`,
    ));
  }

  return throwError(() => error instanceof Error ? error : new Error('Ocurrió un error inesperado.'));
}

/** Copia el FormData con los textos limpios (los archivos se conservan). */
export function limpiarFormData(datos: FormData): FormData {
  const limpio = new FormData();

  datos.forEach((valor, campo) => {
    limpio.append(campo, typeof valor === 'string' ? limpiarTexto(valor) : valor);
  });

  return limpio;
}

/** Copia un cuerpo JSON recortando y normalizando todos sus textos. */
export function limpiarCuerpo<T>(cuerpo: T): T {
  if (typeof cuerpo === 'string') {
    return limpiarTexto(cuerpo) as T;
  }

  if (Array.isArray(cuerpo)) {
    return cuerpo.map((elemento) => limpiarCuerpo(elemento)) as T;
  }

  if (esObjeto(cuerpo)) {
    return Object.fromEntries(
      Object.entries(cuerpo).map(([clave, valor]) => [clave, limpiarCuerpo(valor)]),
    ) as T;
  }

  return cuerpo;
}
